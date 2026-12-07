"""Sentinel-2 (Copernicus, 10 m, tous les 5 jours) via le catalogue STAC Earth Search : vigueur (NDVI), eau (NDMI), images."""
from __future__ import annotations

import base64
import datetime as dt
import io
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable

import numpy as np
from PIL import Image
from pystac_client import Client
from rasterio.enums import Resampling
from shapely.geometry import mapping
from shapely.geometry.base import BaseGeometry

from ..geo import tampon
from ..raster import coins_wgs84, lire_zone, ouvrir, statistiques

COLLECTION = "sentinel-2-l2a"
SOURCE = {"nom": "Sentinel-2 L2A (Copernicus, ESA) via Earth Search (Element 84)", "licence": "Données Copernicus libres et ouvertes",
          "resolution_m": 10, "lien": "https://earth-search.aws.element84.com/v1"}
# Classes de scène gardées : végétation (4), sol nu (5), eau (6), non classé (7).
SCL_VALIDES = (4, 5, 6, 7)


def chercher_scenes(stac: str, geom: BaseGeometry, debut: dt.date, fin: dt.date, nuages_max: float, limite: int = 200) -> list[Any]:
    client = Client.open(stac)
    recherche = client.search(
        collections=[COLLECTION], intersects=mapping(geom), datetime=f"{debut.isoformat()}/{fin.isoformat()}T23:59:59Z",
        query={"eo:cloud_cover": {"lt": nuages_max}}, max_items=limite,
    )
    scenes = list(recherche.items())
    # Une seule scène par jour (deux tuiles peuvent couvrir la parcelle) : la moins nuageuse.
    par_jour: dict[str, Any] = {}
    for s in scenes:
        jour = s.datetime.date().isoformat()
        if jour not in par_jour or s.properties.get("eo:cloud_cover", 100) < par_jour[jour].properties.get("eo:cloud_cover", 100):
            par_jour[jour] = s
    return sorted(par_jour.values(), key=lambda s: s.datetime, reverse=True)


def _echelle(scene, cle: str) -> tuple[float, float]:
    """Échelle et décalage vers la réflectance. Earth Search a déjà retiré le décalage de 1000 des scènes
    récentes (`earthsearch:boa_offset_applied`) tout en le laissant dans les métadonnées : ne pas l'appliquer deux fois."""
    bandes = scene.assets[cle].extra_fields.get("raster:bands") or [{}]
    echelle = float(bandes[0].get("scale", 0.0001))
    decalage = float(bandes[0].get("offset", 0.0))
    if scene.properties.get("earthsearch:boa_offset_applied") is True:
        decalage = 0.0
    return echelle, decalage


def lire_reflectances(scene, geom: BaseGeometry, cles: tuple[str, ...]) -> dict[str, Any] | None:
    """Réflectances à 10 m sur la zone, masque de la zone et masque des pixels clairs (sans nuage ni ombre).

    La première bande fixe la grille ; les autres sont lues ensuite en parallèle, chacune ouverte et lue dans son fil
    (l'ouvreur HTTP de rasterio est propre à chaque fil).
    """
    ref = cles[0]
    with ouvrir(scene.assets[ref].href) as ds:
        z = lire_zone(ds, geom, bandes=[1])
    if z is None:
        return None
    forme = z.valeurs.shape[-2:]
    t = z.transform
    bornes = (t.c, t.f + t.e * forme[0], t.c + t.a * forme[1], t.f)
    s, o = _echelle(scene, ref)
    sortie: dict[str, Any] = {ref: np.where(z.valeurs[0] == 0, np.nan, z.valeurs[0] * s + o), "masque": z.masque,
                              "transform": t, "crs": z.crs}

    def lire_autre(cle: str):
        with ouvrir(scene.assets[cle].href) as d:
            return cle, lire_zone(d, geom, bandes=[1], marge_px=0, forme=forme, bornes=bornes,
                                  resampling=Resampling.nearest if cle == "scl" else Resampling.bilinear)

    autres = cles[1:] + ("scl",)
    with ThreadPoolExecutor(max_workers=len(autres)) as pool:
        lus = list(pool.map(lire_autre, autres))
    for cle, zc in lus:
        if zc is None:
            return None
        if cle == "scl":
            sortie["clair"] = np.isin(zc.valeurs[0], SCL_VALIDES)
        else:
            s, o = _echelle(scene, cle)
            sortie[cle] = np.where(zc.valeurs[0] == 0, np.nan, zc.valeurs[0] * s + o)
    return sortie


def indice(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    with np.errstate(divide="ignore", invalid="ignore"):
        v = (a - b) / (a + b)
    return np.where(np.isfinite(v), np.clip(v, -1, 1), np.nan)


def mesurer_scene(scene, geom: BaseGeometry, part_min: float = 0.5) -> dict[str, Any] | None:
    r = lire_reflectances(scene, geom, ("red", "nir", "swir16"))
    if r is None:
        return None
    zone = r["masque"]
    clair = zone & r["clair"]
    part = float(clair.sum() / max(zone.sum(), 1))
    if part < part_min:
        return {"date": scene.datetime.date().isoformat(), "scene": scene.id, "part_claire": round(part, 2), "retenue": False}
    ndvi = indice(r["nir"], r["red"])[clair]
    ndmi = indice(r["nir"], r["swir16"])[clair]
    st_ndvi, st_ndmi = statistiques(ndvi), statistiques(ndmi)
    if not st_ndvi:
        return None
    return {
        "date": scene.datetime.date().isoformat(),
        "heure": scene.datetime.isoformat(),
        "scene": scene.id,
        "nuages_scene_pct": round(float(scene.properties.get("eo:cloud_cover", 0)), 1),
        "part_claire": round(part, 2),
        "retenue": True,
        "ndvi": {k: round(v, 4) if isinstance(v, float) else v for k, v in st_ndvi.items()},
        "ndmi": {k: round(v, 4) if isinstance(v, float) else v for k, v in (st_ndmi or {}).items()},
    }


def repartir(scenes: list[Any], max_scenes: int, pas_jours: int = 10) -> list[Any]:
    """Garde la scène la moins nuageuse de chaque période de `pas_jours`, pour couvrir toute la saison."""
    par_periode: dict[int, Any] = {}
    for s in scenes:
        cle = s.datetime.toordinal() // pas_jours
        if cle not in par_periode or s.properties.get("eo:cloud_cover", 100) < par_periode[cle].properties.get("eo:cloud_cover", 100):
            par_periode[cle] = s
    choisies = sorted(par_periode.values(), key=lambda s: s.datetime, reverse=True)
    if len(choisies) > max_scenes:
        pas = len(choisies) / max_scenes
        choisies = [choisies[int(i * pas)] for i in range(max_scenes)]
    return choisies


def serie(stac: str, geom: BaseGeometry, debut: dt.date, fin: dt.date, nuages_max: float = 60, max_scenes: int = 36,
          cache_scene: Callable[[str, Callable[[], Any]], Any] | None = None) -> dict[str, Any]:
    scenes = repartir(chercher_scenes(stac, geom, debut, fin, nuages_max), max_scenes)

    def une(scene):
        calcul = lambda: mesurer_scene(scene, geom) or {"scene": scene.id, "retenue": False}  # noqa: E731
        try:
            return cache_scene(scene.id, calcul) if cache_scene else calcul()
        except Exception as e:  # noqa: BLE001 - une scène illisible ne bloque pas la série
            return {"scene": scene.id, "retenue": False, "erreur": type(e).__name__}

    with ThreadPoolExecutor(max_workers=8) as pool:
        mesures = list(pool.map(une, scenes))
    retenues = sorted((m for m in mesures if m.get("retenue")), key=lambda m: m["date"])
    return {
        "points": retenues,
        "scenes_examinees": len(scenes),
        "scenes_ecartees": len(scenes) - len(retenues),
        "source": SOURCE,
    }


# Palette de la vigueur : sol nu (brun) -> végétation dense (vert foncé).
_PALETTE = np.array([
    [-0.2, 120, 90, 60], [0.1, 166, 124, 82], [0.2, 214, 180, 110], [0.35, 236, 220, 120],
    [0.5, 166, 205, 90], [0.65, 90, 170, 70], [0.8, 30, 120, 50], [1.0, 10, 80, 35],
])


def coloriser(ndvi: np.ndarray, masque: np.ndarray) -> np.ndarray:
    v = np.nan_to_num(ndvi, nan=-0.2)
    rgb = np.stack([np.interp(v, _PALETTE[:, 0], _PALETTE[:, i]) for i in (1, 2, 3)], axis=-1)
    alpha = np.where(masque & np.isfinite(ndvi), 230, 0)
    return np.dstack([rgb, alpha]).astype(np.uint8)


def _png(rgba: np.ndarray, agrandir: int) -> str:
    img = Image.fromarray(rgba, mode="RGBA")
    if agrandir > 1:
        img = img.resize((img.width * agrandir, img.height * agrandir), Image.NEAREST)
    tampon_png = io.BytesIO()
    img.save(tampon_png, format="PNG", optimize=True)
    return base64.b64encode(tampon_png.getvalue()).decode("ascii")


def image(stac: str, geom: BaseGeometry, genre: str = "ndvi", fin: dt.date | None = None, jours: int = 90) -> dict[str, Any] | None:
    """Image de la dernière scène claire : vigueur colorée (dans le contour) ou couleurs naturelles (autour)."""
    fin = fin or dt.date.today()
    scenes = chercher_scenes(stac, tampon(geom, 60), fin - dt.timedelta(days=jours), fin, 40)[:12]
    cadre = tampon(geom, 60)
    for scene in scenes:
        r = lire_reflectances(scene, cadre, ("red", "nir", "green", "blue"))
        if r is None:
            continue
        from rasterio.features import geometry_mask
        from rasterio.warp import transform_geom

        forme = r["red"].shape
        dans = geometry_mask([transform_geom("EPSG:4326", r["crs"], mapping(geom))], out_shape=forme, transform=r["transform"], invert=True,
                             all_touched=True)
        part = float((dans & r["clair"]).sum() / max(dans.sum(), 1))
        if part < 0.8:
            continue
        if genre == "couleur":
            rgb = np.stack([r["red"], r["green"], r["blue"]], axis=-1)
            rgb = np.clip(np.nan_to_num(rgb) / 0.25 * 255, 0, 255) ** 1.0
            rgba = np.dstack([rgb, np.full(forme, 255)]).astype(np.uint8)
        else:
            rgba = coloriser(indice(r["nir"], r["red"]), dans & r["clair"])
        agrandir = max(1, min(8, 512 // max(forme)))
        return {
            "date": scene.datetime.date().isoformat(),
            "scene": scene.id,
            "genre": genre,
            "png_base64": _png(rgba, agrandir),
            "coins": coins_wgs84(r["transform"], forme[1], forme[0], r["crs"]),
            "source": SOURCE,
        }
    return None
