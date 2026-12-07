"""Sentinel-1 radar (voit à travers les nuages) via Microsoft Planetary Computer, produit RTC (corrigé du relief)."""
from __future__ import annotations

import datetime as dt
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import numpy as np
import planetary_computer
from pystac_client import Client
from shapely.geometry import mapping
from shapely.geometry.base import BaseGeometry

from ..raster import lire_zone, ouvrir

COLLECTION = "sentinel-1-rtc"
SOURCE = {"nom": "Sentinel-1 RTC (Copernicus, ESA) via Microsoft Planetary Computer", "licence": "Données Copernicus libres et ouvertes",
          "resolution_m": 10, "lien": "https://planetarycomputer.microsoft.com/dataset/sentinel-1-rtc"}


def _db(lineaire: np.ndarray) -> float | None:
    v = lineaire[np.isfinite(lineaire) & (lineaire > 0)]
    if v.size == 0:
        return None
    return round(float(10 * np.log10(np.mean(v))), 2)


def mesurer(scene, geom: BaseGeometry) -> dict[str, Any] | None:
    sortie: dict[str, Any] = {"date": scene.datetime.date().isoformat(), "scene": scene.id,
                              "orbite": scene.properties.get("sat:orbit_state")}
    for pol in ("vv", "vh"):
        if pol not in scene.assets:
            continue
        with ouvrir(scene.assets[pol].href) as ds:
            z = lire_zone(ds, geom, bandes=[1])
            if z is None:
                return None
            sortie[f"{pol}_db"] = _db(z.valeurs[0][z.masque].astype(float))
    if sortie.get("vv_db") is None:
        return None
    if sortie.get("vh_db") is not None:
        sortie["rapport_vh_vv_db"] = round(sortie["vh_db"] - sortie["vv_db"], 2)
    return sortie


def serie(stac: str, geom: BaseGeometry, debut: dt.date, fin: dt.date, max_scenes: int = 30) -> dict[str, Any]:
    client = Client.open(stac, modifier=planetary_computer.sign_inplace)
    scenes = list(client.search(collections=[COLLECTION], intersects=mapping(geom),
                                datetime=f"{debut.isoformat()}/{fin.isoformat()}T23:59:59Z", max_items=200).items())
    scenes = sorted(scenes, key=lambda s: s.datetime, reverse=True)[:max_scenes]

    def une(scene):
        try:
            return mesurer(scene, geom)
        except Exception:  # noqa: BLE001
            return None

    with ThreadPoolExecutor(max_workers=6) as pool:
        points = [p for p in pool.map(une, scenes) if p]
    par_jour: dict[str, dict[str, Any]] = {}
    for p in sorted(points, key=lambda p: p["date"]):
        par_jour.setdefault(p["date"], p)  # deux passages le même jour : on garde le premier
    return {"points": list(par_jour.values()), "scenes_examinees": len(scenes), "source": SOURCE}
