"""API HTTP du service de perception. Appelée par le serveur Next.js (jamais par le navigateur), avec une clé partagée."""
from __future__ import annotations

import asyncio
import datetime as dt
import hmac
import os
import tempfile
from typing import Any, Literal

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field, field_validator
from shapely.geometry import Point

from . import VERSION
from .cache import Cache
from .config import lire_reglages
from .geo import GeometrieInvalide, centre, en_geojson, lire_geometrie, surface_ha, zone_analyse
from .modeles import contours, drone, embedding, rendement
from .sources import climat, meteo, sentinel1, sentinel2, sol

REGLAGES = lire_reglages()
CACHE = Cache(REGLAGES.dossier_cache)
JOUR = 86_400
TAILLE_MAX_DRONE = 200 * 1024 * 1024

app = FastAPI(title="Cultiso perception", version=VERSION, docs_url="/docs" if REGLAGES.mode_dev else None, redoc_url=None)


def verifier_cle(x_cle_perception: str | None = Header(default=None)) -> None:
    attendue = REGLAGES.cle_service
    if attendue is None:
        if REGLAGES.mode_dev:
            return
        raise HTTPException(503, "Service non configuré : PERCEPTION_CLE manquante.")
    if not x_cle_perception or not hmac.compare_digest(x_cle_perception, attendue):
        raise HTTPException(401, "Clé de service invalide.")


class Zone(BaseModel):
    geometrie: dict[str, Any]

    def geom(self):
        try:
            return lire_geometrie(self.geometrie)
        except GeometrieInvalide as e:
            raise HTTPException(422, str(e)) from e


class DemandeSerie(Zone):
    debut: dt.date | None = None
    fin: dt.date | None = None
    nuages_max: float = Field(default=60, ge=0, le=100)
    max_scenes: int = Field(default=36, ge=1, le=120)

    def periode(self, jours: int) -> tuple[dt.date, dt.date]:
        fin = self.fin or dt.date.today()
        debut = self.debut or fin - dt.timedelta(days=jours)
        if debut >= fin:
            raise HTTPException(422, "La date de début doit précéder la date de fin.")
        if (fin - debut).days > 3 * 366:
            raise HTTPException(422, "Période trop longue (trois ans au plus).")
        return debut, fin


class DemandeImage(Zone):
    genre: Literal["ndvi", "couleur"] = "ndvi"
    fin: dt.date | None = None


class DemandeMeteo(Zone):
    fournisseur: Literal["auto", "open_meteo", "ecmwf", "metno"] = "auto"


class DemandeContour(BaseModel):
    longitude: float = Field(ge=-180, le=180)
    latitude: float = Field(ge=-90, le=90)


class DemandeRendement(Zone):
    culture: str
    mois_semis: int = Field(ge=1, le=12)
    irrigue: bool = False
    sable_pct: float | None = Field(default=None, ge=0, le=100)
    argile_pct: float | None = Field(default=None, ge=0, le=100)
    annees: int = Field(default=15, ge=3, le=30)

    @field_validator("culture")
    @classmethod
    def culture_connue(cls, v: str) -> str:
        if v not in rendement.CULTURES:
            raise ValueError(f"Culture non modélisée. Possibles : {', '.join(sorted(rendement.CULTURES))}")
        return v


def _cle_geom(geom) -> str:
    return en_geojson(geom, 6).__repr__()


async def _en_fond(fonction, *args, **kwargs):
    return await asyncio.to_thread(fonction, *args, **kwargs)


def _echec_source(nom: str, erreur: Exception) -> HTTPException:
    return HTTPException(502, f"{nom} momentanément indisponible ({type(erreur).__name__}). Réessaie plus tard.")


@app.get("/sante")
def sante() -> dict[str, Any]:
    return {"ok": True, "version": VERSION, "cle_configuree": REGLAGES.cle_service is not None,
            "meteo_commerciale": REGLAGES.open_meteo_cle is not None}


class DemandeEmbedding(BaseModel):
    texte: str = Field(min_length=1, max_length=8000)


@app.post("/embedding", dependencies=[Depends(verifier_cle)])
async def route_embedding(d: DemandeEmbedding) -> dict[str, Any]:
    try:
        return {"vecteur": await _en_fond(embedding.vecteur_question, d.texte)}
    except embedding.ModeleAbsent as e:
        raise HTTPException(503, str(e)) from e


@app.post("/sol", dependencies=[Depends(verifier_cle)])
async def route_sol(d: Zone) -> dict[str, Any]:
    geom = zone_analyse(d.geom())
    return await _en_fond(CACHE.obtenir, "sol", _cle_geom(geom), 180 * JOUR, lambda: sol.lire_sol(geom, REGLAGES.delai_http_s))


@app.post("/climat", dependencies=[Depends(verifier_cle)])
async def route_climat(d: Zone) -> dict[str, Any]:
    lon, lat = centre(d.geom())
    cle = (round(lon, 2), round(lat, 2))
    try:
        normales = await _en_fond(CACHE.obtenir, "normales", cle, 365 * JOUR, lambda: climat.normales(lon, lat, REGLAGES.delai_http_s))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("NASA POWER", e) from e
    try:
        recent = await _en_fond(CACHE.obtenir, "chirps", (*cle, dt.date.today().isoformat()[:7]), 7 * JOUR,
                                lambda: climat.pluie_chirps(lon, lat, 12, REGLAGES.delai_http_s))
    except Exception as e:  # noqa: BLE001
        recent = {"mois": [], "source": climat.CHIRPS_SOURCE, "erreur": type(e).__name__}
    return {"normales": normales, "pluie_12_mois": recent}


@app.post("/meteo", dependencies=[Depends(verifier_cle)])
async def route_meteo(d: DemandeMeteo) -> dict[str, Any]:
    lon, lat = centre(d.geom())
    fournisseur = d.fournisseur
    if fournisseur == "auto":
        fournisseur = "open_meteo" if REGLAGES.open_meteo_cle else "metno"
    cle = (round(lon, 2), round(lat, 2), fournisseur, dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H"))
    try:
        return await _en_fond(CACHE.obtenir, "meteo", cle, 3 * 3600, lambda: meteo.previsions(
            lon, lat, fournisseur, REGLAGES.metno_user_agent, REGLAGES.open_meteo_cle, REGLAGES.delai_http_s))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("La météo", e) from e


@app.post("/satellite/serie", dependencies=[Depends(verifier_cle)])
async def route_serie(d: DemandeSerie) -> dict[str, Any]:
    geom = zone_analyse(d.geom(), 20)
    debut, fin = d.periode(365)
    cle_geom = _cle_geom(geom)

    def cache_scene(scene_id: str, calcul):
        return CACHE.obtenir("s2_scene", (scene_id, cle_geom), 3650 * JOUR, calcul)

    try:
        return await _en_fond(sentinel2.serie, REGLAGES.stac_sentinel2, geom, debut, fin, d.nuages_max, d.max_scenes, cache_scene)
    except Exception as e:  # noqa: BLE001
        raise _echec_source("Le catalogue Sentinel-2", e) from e


@app.post("/satellite/image", dependencies=[Depends(verifier_cle)])
async def route_image(d: DemandeImage) -> dict[str, Any]:
    geom = zone_analyse(d.geom(), 30)
    fin = d.fin or dt.date.today()
    try:
        r = await _en_fond(CACHE.obtenir, "s2_image", (_cle_geom(geom), d.genre, fin.isoformat()), JOUR,
                           lambda: sentinel2.image(REGLAGES.stac_sentinel2, geom, d.genre, fin))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("Le catalogue Sentinel-2", e) from e
    if r is None:
        raise HTTPException(404, "Pas d'image sans nuages ces trois derniers mois sur cette parcelle.")
    return r


@app.post("/radar/serie", dependencies=[Depends(verifier_cle)])
async def route_radar(d: DemandeSerie) -> dict[str, Any]:
    geom = zone_analyse(d.geom(), 20)
    debut, fin = d.periode(180)
    try:
        return await _en_fond(CACHE.obtenir, "s1", (_cle_geom(geom), debut.isoformat(), fin.isoformat()), JOUR,
                              lambda: sentinel1.serie(REGLAGES.stac_planetary, geom, debut, fin, min(d.max_scenes, 40)))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("Le catalogue Sentinel-1", e) from e


@app.post("/contour/proposer", dependencies=[Depends(verifier_cle)])
async def route_contour(d: DemandeContour) -> dict[str, Any]:
    try:
        r = await _en_fond(CACHE.obtenir, "contour", (round(d.longitude, 5), round(d.latitude, 5), dt.date.today().isoformat()), 7 * JOUR,
                           lambda: contours.proposer(REGLAGES.stac_sentinel2, d.longitude, d.latitude))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("Le catalogue Sentinel-2", e) from e
    if r is None:
        raise HTTPException(404, "Aucun contour net trouvé autour de ce point : dessine la parcelle à la main.")
    return r


@app.post("/rendement", dependencies=[Depends(verifier_cle)])
async def route_rendement(d: DemandeRendement) -> dict[str, Any]:
    geom = d.geom()
    lon, lat = centre(geom)
    sable, argile = d.sable_pct, d.argile_pct
    if sable is None or argile is None:
        s = await route_sol(Zone(geometrie=d.geometrie))
        sable, argile = sol.valeur(s, "sable_pct"), sol.valeur(s, "argile_pct")
        if sable is None or argile is None:
            raise HTTPException(422, "Texture du sol inconnue sur cette zone : précise le sable et l'argile.")
    annee_fin = dt.date.today().year - 1
    debut, fin = dt.date(annee_fin - d.annees + 1, 1, 1), dt.date(annee_fin, 12, 31)
    try:
        series = await _en_fond(CACHE.obtenir, "power_jour", (round(lon, 2), round(lat, 2), debut.isoformat(), fin.isoformat()), 365 * JOUR,
                                lambda: climat.series_journalieres(lon, lat, debut, fin, REGLAGES.delai_http_s * 2))
    except Exception as e:  # noqa: BLE001
        raise _echec_source("NASA POWER", e) from e
    cle = (round(lon, 2), round(lat, 2), d.culture, d.mois_semis, d.irrigue, round(sable), round(argile), debut.isoformat())
    try:
        r = await _en_fond(CACHE.obtenir, "rendement", cle, 365 * JOUR,
                           lambda: rendement.rendement_attendu(series, lat, d.culture, d.mois_semis, sable, argile, d.irrigue))
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return {**r, "sable_pct": round(sable, 1), "argile_pct": round(argile, 1), "cellule": f"{lat:.1f}_{lon:.1f}",
            "periode": [debut.isoformat(), fin.isoformat()], "meteo_source": climat.POWER_SOURCE}


@app.post("/fiche", dependencies=[Depends(verifier_cle)])
async def route_fiche(d: Zone) -> dict[str, Any]:
    """Fiche d'un lieu en un appel : sol, climat et vigueur des 120 derniers jours (chaque partie peut manquer)."""
    geom = d.geom()
    erreurs: list[str] = []
    fin = dt.date.today()

    async def partie(nom: str, coro):
        try:
            return await coro
        except HTTPException as e:
            erreurs.append(f"{nom} : {e.detail}")
        except Exception as e:  # noqa: BLE001
            erreurs.append(f"{nom} : {type(e).__name__}")
        return None

    r_sol, r_climat, r_veg = await asyncio.gather(
        partie("sol", route_sol(d)),
        partie("climat", route_climat(d)),
        partie("satellite", route_serie(DemandeSerie(geometrie=d.geometrie, debut=fin - dt.timedelta(days=120), fin=fin, max_scenes=16))),
    )
    lon, lat = centre(geom)
    return {
        "centre": {"longitude": lon, "latitude": lat},
        "surface_ha": round(surface_ha(geom), 4) if not isinstance(geom, Point) else None,
        "sol": r_sol,
        "climat": r_climat,
        "vegetation": r_veg,
        "erreurs": erreurs + (r_sol or {}).get("erreurs", []),
        "version_calcul": VERSION,
        "calculee_le": dt.datetime.now(dt.timezone.utc).isoformat(),
    }


@app.post("/drone/analyser", dependencies=[Depends(verifier_cle)])
async def route_drone(fichier: UploadFile = File(...), geometrie: str | None = Form(default=None),
                      bande_pir: int | None = Form(default=None)) -> dict[str, Any]:
    import json

    geom = None
    if geometrie:
        try:
            geom = lire_geometrie(json.loads(geometrie))
        except (GeometrieInvalide, ValueError) as e:
            raise HTTPException(422, str(e)) from e
    with tempfile.TemporaryDirectory() as dossier:
        chemin = os.path.join(dossier, "ortho.tif")
        taille = 0
        with open(chemin, "wb") as f:
            while bloc := await fichier.read(1024 * 1024):
                taille += len(bloc)
                if taille > TAILLE_MAX_DRONE:
                    raise HTTPException(413, "Image trop lourde (200 Mo au plus) : exporte-la à une résolution plus basse.")
                f.write(bloc)
        try:
            return await _en_fond(drone.analyser, chemin, geom, bande_pir)
        except drone.ImageInvalide as e:
            raise HTTPException(422, str(e)) from e
        except Exception as e:  # noqa: BLE001 - fichier qui n'est pas un raster
            raise HTTPException(422, f"Fichier illisible : exporte une orthophoto GeoTIFF ({type(e).__name__}).") from e
