"""Sol : iSDAsoil (Afrique, 30 m, CC-BY 4.0) puis SoilGrids (monde, 250 m, CC-BY 4.0) si besoin."""
from __future__ import annotations

import math
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable

import httpx
import numpy as np
import rasterio
from rasterio.io import MemoryFile
from shapely.geometry.base import BaseGeometry

from ..geo import tampon
from ..raster import lire_zone, ouvrir, statistiques

ISDA_URL = "https://isdasoil.s3.amazonaws.com/soil_data/{c}/{c}.tif"
ISDA_SOURCE = {
    "nom": "iSDAsoil (Innovative Solutions for Decision Agriculture)",
    "licence": "CC-BY 4.0",
    "resolution_m": 30,
    "lien": "https://www.isda-africa.com/isdasoil/",
}
SOILGRIDS_SOURCE = {
    "nom": "SoilGrids 2.0 (ISRIC)",
    "licence": "CC-BY 4.0",
    "resolution_m": 250,
    "lien": "https://soilgrids.org",
}


def _expm1(div: float) -> Callable[[np.ndarray], np.ndarray]:
    return lambda x: np.expm1(x / div)


# Grandeur Cultiso -> (couche iSDAsoil, conversion des valeurs stockées, unité). Bande 1 : 0-20 cm ; bande 2 : 20-50 cm.
ISDA_COUCHES: dict[str, tuple[str, Callable[[np.ndarray], np.ndarray], str]] = {
    "ph_eau": ("ph", lambda x: x / 10, ""),
    "carbone_organique_gkg": ("carbon_organic", _expm1(10), "g/kg"),
    "azote_total_gkg": ("nitrogen_total", _expm1(100), "g/kg"),
    "phosphore_mgkg": ("phosphorous_extractable", _expm1(10), "mg/kg"),
    "potassium_mgkg": ("potassium_extractable", _expm1(10), "mg/kg"),
    "argile_pct": ("clay_content", lambda x: x.astype(float), "%"),
    "sable_pct": ("sand_content", lambda x: x.astype(float), "%"),
    "limon_pct": ("silt_content", lambda x: x.astype(float), "%"),
    "densite_apparente": ("bulk_density", lambda x: x / 100, "g/cm³"),
    "cec_cmolkg": ("cation_exchange_capacity", _expm1(10), "cmol/kg"),
    "cailloux_pct": ("stone_content", _expm1(10), "%"),
}

# SoilGrids : propriété -> (grandeur Cultiso, diviseur vers l'unité Cultiso).
SOILGRIDS_PROPRIETES: dict[str, tuple[str, float]] = {
    "phh2o": ("ph_eau", 10),
    "soc": ("carbone_organique_gkg", 10),
    "nitrogen": ("azote_total_gkg", 100),
    "clay": ("argile_pct", 10),
    "sand": ("sable_pct", 10),
    "silt": ("limon_pct", 10),
    "bdod": ("densite_apparente", 100),
    "cec": ("cec_cmolkg", 10),
}
SOILGRIDS_PROFONDEURS = (("0-5cm", 5), ("5-15cm", 10), ("15-30cm", 5))  # pondération pour 0-20 cm


def _isda_couche(code: str, nom: str, conversion, unite: str, geom: BaseGeometry) -> tuple[str, dict[str, Any] | None]:
    with ouvrir(ISDA_URL.format(c=nom)) as ds:
        zone = lire_zone(ds, geom, bandes=[1, 2])
        if zone is None:
            return code, None
        resultat: dict[str, Any] = {"unite": unite}
        for i, profondeur in enumerate(("0_20", "20_50")):
            brut = zone.valeurs[i].astype(float)
            valide = zone.masque & (zone.valeurs[i] != (ds.nodata if ds.nodata is not None else 255))
            if not valide.any():
                continue
            st = statistiques(conversion(brut[valide]))
            if st:
                resultat[profondeur] = {k: (round(v, 3) if isinstance(v, float) else v) for k, v in st.items()}
        return code, (resultat if "0_20" in resultat else None)


def sol_isda(geom: BaseGeometry) -> dict[str, Any] | None:
    zone = geom if geom.area > 0 else tampon(geom, 30)
    with ThreadPoolExecutor(max_workers=6) as pool:
        resultats = list(pool.map(lambda kv: _isda_couche(kv[0], *kv[1], zone), ISDA_COUCHES.items()))
    proprietes = {code: r for code, r in resultats if r}
    if len(proprietes) < 3:
        return None
    return {"proprietes": proprietes, "source": ISDA_SOURCE}


def _soilgrids_wcs(propriete: str, profondeur: str, geom: BaseGeometry, delai: float) -> np.ndarray | None:
    minx, miny, maxx, maxy = tampon(geom, 300).bounds
    params = {
        "map": f"/map/{propriete}.map",
        "SERVICE": "WCS",
        "VERSION": "2.0.1",
        "REQUEST": "GetCoverage",
        "COVERAGEID": f"{propriete}_{profondeur}_mean",
        "FORMAT": "image/tiff",
        "SUBSETTINGCRS": "http://www.opengis.net/def/crs/EPSG/0/4326",
        "OUTPUTCRS": "http://www.opengis.net/def/crs/EPSG/0/4326",
    }
    url = "https://maps.isric.org/mapserv?" + "&".join(f"{k}={v}" for k, v in params.items())
    url += f"&SUBSET=long({minx:.5f},{maxx:.5f})&SUBSET=lat({miny:.5f},{maxy:.5f})"
    r = httpx.get(url, timeout=delai)
    if r.status_code != 200 or not r.headers.get("content-type", "").startswith("image/tiff"):
        return None
    with MemoryFile(r.content) as mf, mf.open() as ds:
        zone = lire_zone(ds, geom if geom.area > 0 else tampon(geom, 150), marge_px=0)
        if zone is None:
            return None
        v = zone.valeurs[0].astype(float)
        ok = zone.masque & (v != (ds.nodata if ds.nodata is not None else -32768)) & (v > -32000)
        if not ok.any():
            ok = v > -32000  # zone plus petite qu'un pixel de 250 m : pixel le plus proche
        return v[ok] if ok.any() else None


def sol_soilgrids(geom: BaseGeometry, delai: float = 60) -> dict[str, Any] | None:
    taches = [(p, prof, poids) for p in SOILGRIDS_PROPRIETES for prof, poids in SOILGRIDS_PROFONDEURS]
    with ThreadPoolExecutor(max_workers=6) as pool:
        valeurs = list(pool.map(lambda t: _soilgrids_wcs(t[0], t[1], geom, delai), taches))
    proprietes: dict[str, Any] = {}
    for propriete, (code, diviseur) in SOILGRIDS_PROPRIETES.items():
        somme, poids_total = 0.0, 0
        for (p, _prof, poids), v in zip(taches, valeurs):
            if p == propriete and v is not None and v.size:
                somme += float(np.mean(v)) * poids
                poids_total += poids
        if poids_total:
            moyenne = somme / poids_total / diviseur
            proprietes[code] = {"unite": ISDA_COUCHES[code][2], "0_20": {"moyenne": round(moyenne, 3), "pixels": 1}}
    if len(proprietes) < 3:
        return None
    return {"proprietes": proprietes, "source": SOILGRIDS_SOURCE}


def dans_afrique(geom: BaseGeometry) -> bool:
    c = geom.centroid
    return -26.0 <= c.x <= 58.0 and -35.5 <= c.y <= 38.0


def lire_sol(geom: BaseGeometry, delai: float = 60) -> dict[str, Any]:
    erreurs: list[str] = []
    if dans_afrique(geom):
        try:
            r = sol_isda(geom)
            if r:
                return {**r, "erreurs": erreurs}
            erreurs.append("iSDAsoil : aucune valeur sur cette zone")
        except Exception as e:  # noqa: BLE001
            erreurs.append(f"iSDAsoil indisponible : {type(e).__name__}")
    try:
        r = sol_soilgrids(geom, delai)
        if r:
            return {**r, "erreurs": erreurs}
        erreurs.append("SoilGrids : aucune valeur sur cette zone")
    except Exception as e:  # noqa: BLE001
        erreurs.append(f"SoilGrids indisponible : {type(e).__name__}")
    return {"proprietes": {}, "source": None, "erreurs": erreurs}


def valeur(sol: dict[str, Any], code: str) -> float | None:
    p = sol.get("proprietes", {}).get(code)
    if not p or "0_20" not in p:
        return None
    v = p["0_20"].get("moyenne")
    return None if v is None or (isinstance(v, float) and math.isnan(v)) else float(v)


__all__ = ["lire_sol", "valeur", "sol_isda", "sol_soilgrids", "dans_afrique", "rasterio"]
