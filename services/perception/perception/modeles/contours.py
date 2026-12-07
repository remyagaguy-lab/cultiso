"""Proposition de contour de parcelle à partir d'un point : croissance de région sur la vigueur Sentinel-2 (10 m).

Le contour proposé est un brouillon : l'utilisateur le corrige avant de l'enregistrer (source « contour_propose »).
"""
from __future__ import annotations

import datetime as dt
from collections import deque
from typing import Any

import numpy as np
from rasterio.features import shapes
from rasterio.warp import transform as reprojeter, transform_geom
from shapely.geometry import Point, shape

from ..geo import en_geojson, simplifier_metres, surface_ha, tampon
from ..sources.sentinel2 import SOURCE, chercher_scenes, indice, lire_reflectances

VOISINS = ((-1, 0), (1, 0), (0, -1), (0, 1))


def _decaler(m: np.ndarray, dy: int, dx: int) -> np.ndarray:
    sortie = np.zeros_like(m)
    h, w = m.shape
    sortie[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = m[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return sortie


def dilater(m: np.ndarray) -> np.ndarray:
    sortie = m.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            sortie |= _decaler(m, dy, dx)
    return sortie


def eroder(m: np.ndarray) -> np.ndarray:
    return ~dilater(~m)


def boucher_trous(m: np.ndarray) -> np.ndarray:
    """Remplit les trous intérieurs (arbres isolés, pixels nuageux) : tout fond non relié au bord."""
    h, w = m.shape
    exterieur = np.zeros_like(m)
    file = deque([(y, x) for y in range(h) for x in (0, w - 1) if not m[y, x]] + [(y, x) for x in range(w) for y in (0, h - 1) if not m[y, x]])
    for y, x in file:
        exterieur[y, x] = True
    while file:
        y, x = file.popleft()
        for dy, dx in VOISINS:
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not m[ny, nx] and not exterieur[ny, nx]:
                exterieur[ny, nx] = True
                file.append((ny, nx))
    return ~exterieur


def segmenter(valeurs: np.ndarray, graine: tuple[int, int], tolerance: float = 0.08, max_pixels: int = 5000) -> np.ndarray:
    """Pixels reliés à la graine dont la valeur reste proche de la moyenne de la région et de leur voisin."""
    h, w = valeurs.shape
    gy, gx = graine
    region = np.zeros((h, w), dtype=bool)
    if not (0 <= gy < h and 0 <= gx < w) or not np.isfinite(valeurs[gy, gx]):
        return region
    region[gy, gx] = True
    somme, n = float(valeurs[gy, gx]), 1
    file = deque([(gy, gx)])
    while file and n < max_pixels:
        y, x = file.popleft()
        for dy, dx in VOISINS:
            ny, nx = y + dy, x + dx
            if not (0 <= ny < h and 0 <= nx < w) or region[ny, nx]:
                continue
            v = valeurs[ny, nx]
            if not np.isfinite(v):
                continue
            if abs(v - somme / n) <= tolerance and abs(v - valeurs[y, x]) <= tolerance * 0.75:
                region[ny, nx] = True
                somme += float(v)
                n += 1
                file.append((ny, nx))
    # Lissage : fermeture puis ouverture, trous bouchés ; on garde la partie reliée à la graine.
    lisse = boucher_trous(eroder(dilater(region)))
    lisse = dilater(eroder(lisse)) | region
    return _composante(lisse, graine)


def _composante(m: np.ndarray, graine: tuple[int, int]) -> np.ndarray:
    h, w = m.shape
    sortie = np.zeros_like(m)
    if not m[graine]:
        return m
    file = deque([graine])
    sortie[graine] = True
    while file:
        y, x = file.popleft()
        for dy, dx in VOISINS:
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not sortie[ny, nx]:
                sortie[ny, nx] = True
                file.append((ny, nx))
    return sortie


def confiance(valeurs: np.ndarray, region: np.ndarray) -> float:
    """Contraste entre la parcelle et sa bordure immédiate, ramené entre 0 et 1."""
    anneau = dilater(dilater(region)) & ~region & np.isfinite(valeurs)
    dedans = valeurs[region & np.isfinite(valeurs)]
    if dedans.size < 4 or anneau.sum() < 4:
        return 0.0
    contraste = abs(float(np.mean(dedans)) - float(np.mean(valeurs[anneau]))) / (float(np.std(dedans)) + 0.02)
    return round(float(min(1.0, contraste / 4)), 2)


def proposer(stac: str, lon: float, lat: float, aujourd_hui: dt.date | None = None) -> dict[str, Any] | None:
    point = Point(lon, lat)
    cadre = tampon(point, 600)
    fin = aujourd_hui or dt.date.today()
    for scene in chercher_scenes(stac, cadre, fin - dt.timedelta(days=150), fin, 30)[:10]:
        r = lire_reflectances(scene, cadre, ("red", "nir"))
        if r is None:
            continue
        if float((r["masque"] & r["clair"]).sum() / max(r["masque"].sum(), 1)) < 0.85:
            continue
        ndvi = np.where(r["clair"], indice(r["nir"], r["red"]), np.nan)
        xs, ys = reprojeter("EPSG:4326", r["crs"], [lon], [lat])
        col, lig = ~r["transform"] * (xs[0], ys[0])
        graine = (int(lig), int(col))
        for tolerance in (0.06, 0.09, 0.12):
            region = segmenter(ndvi, graine, tolerance)
            if region.sum() >= 6:
                break
        if region.sum() < 6 or region.sum() >= 5000:
            continue
        formes = [shape(g) for g, v in shapes(region.astype(np.uint8), mask=region, transform=r["transform"]) if v == 1]
        if not formes:
            continue
        poly_local = max(formes, key=lambda f: f.area)
        poly = shape(transform_geom(r["crs"], "EPSG:4326", poly_local.__geo_interface__))
        poly = simplifier_metres(poly, 6)
        return {
            "geometrie": en_geojson(poly),
            "surface_ha": round(surface_ha(poly), 3),
            "date_image": scene.datetime.date().isoformat(),
            "scene": scene.id,
            "confiance": confiance(ndvi, region),
            "methode": "croissance de région sur la vigueur Sentinel-2 à 10 m",
            "source": SOURCE,
        }
    return None
