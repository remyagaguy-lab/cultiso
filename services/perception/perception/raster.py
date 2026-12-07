"""Lecture de rasters distants (COG) par plages HTTP, sans télécharger les fichiers entiers.

GDAL lit les URL via un ouvreur Python (fsspec) : sur certains postes Windows, le client HTTP interne de GDAL
s'arrête net quand un chemin contient un accent.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Sequence

import fsspec
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.features import geometry_mask
from rasterio.warp import transform_bounds, transform_geom
from rasterio.windows import Window, from_bounds
from shapely.geometry import mapping
from shapely.geometry.base import BaseGeometry

_HTTP = fsspec.filesystem("https", block_size=2**19)


def ouvrir(url: str):
    if url.startswith(("http://", "https://")):
        return rasterio.open(url, opener=_HTTP)
    return rasterio.open(url)


@dataclass
class Zone:
    valeurs: np.ndarray  # (bandes, lignes, colonnes)
    masque: np.ndarray  # True dans la zone
    transform: Any
    crs: Any


def lire_zone(ds, geom: BaseGeometry, bandes: Sequence[int] | None = None, marge_px: int = 1,
              forme: tuple[int, int] | None = None, bornes: tuple[float, float, float, float] | None = None,
              resampling: Resampling = Resampling.nearest) -> Zone | None:
    """Lit la fenêtre qui couvre la zone (dans le système du raster) et le masque de la zone."""
    g = transform_geom("EPSG:4326", ds.crs, mapping(geom))
    if bornes is None:
        gx = np.array([c for c in _coordonnees(g)])
        bornes = (gx[:, 0].min(), gx[:, 1].min(), gx[:, 0].max(), gx[:, 1].max())
    fen = from_bounds(*bornes, transform=ds.transform)
    fen = Window(int(np.floor(fen.col_off)) - marge_px, int(np.floor(fen.row_off)) - marge_px,
                 int(np.ceil(fen.width)) + 2 * marge_px, int(np.ceil(fen.height)) + 2 * marge_px)
    entiere = Window(0, 0, ds.width, ds.height)
    try:
        fen = fen.intersection(entiere)
    except Exception:  # noqa: BLE001 - rasterio.errors.WindowError selon les versions
        return None
    if fen.width <= 0 or fen.height <= 0:
        return None
    lire_bandes = list(bandes) if bandes else list(range(1, ds.count + 1))
    if forme is None:
        valeurs = ds.read(lire_bandes, window=fen)
        t = ds.window_transform(fen)
    else:
        valeurs = ds.read(lire_bandes, window=fen, out_shape=(len(lire_bandes), *forme), resampling=resampling)
        t = ds.window_transform(fen) * rasterio.Affine.scale(fen.width / forme[1], fen.height / forme[0])
    masque = geometry_mask([g], out_shape=valeurs.shape[-2:], transform=t, invert=True, all_touched=True)
    return Zone(valeurs=valeurs, masque=masque, transform=t, crs=ds.crs)


def _coordonnees(g: dict[str, Any]):
    def parcourir(c):
        if isinstance(c[0], (int, float)):
            yield c
        else:
            for sous in c:
                yield from parcourir(sous)

    yield from parcourir(g["coordinates"])


def statistiques(valeurs: np.ndarray) -> dict[str, float] | None:
    v = valeurs[np.isfinite(valeurs)]
    if v.size == 0:
        return None
    return {
        "moyenne": float(np.mean(v)),
        "mediane": float(np.median(v)),
        "p10": float(np.percentile(v, 10)),
        "p90": float(np.percentile(v, 90)),
        "ecart_type": float(np.std(v)),
        "pixels": int(v.size),
    }


def coins_wgs84(transform, largeur: int, hauteur: int, crs) -> list[list[float]]:
    """Quatre coins (haut-gauche, haut-droit, bas-droit, bas-gauche) en longitude, latitude, pour une image de carte."""
    from rasterio.warp import transform as reprojeter

    xs, ys = [], []
    for col, lig in ((0, 0), (largeur, 0), (largeur, hauteur), (0, hauteur)):
        x, y = transform * (col, lig)
        xs.append(x)
        ys.append(y)
    lon, lat = reprojeter(crs, "EPSG:4326", xs, ys)
    return [[round(a, 7), round(b, 7)] for a, b in zip(lon, lat)]


def bornes_wgs84(ds) -> tuple[float, float, float, float]:
    return transform_bounds(ds.crs, "EPSG:4326", *ds.bounds)
