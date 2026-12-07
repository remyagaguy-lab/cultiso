"""Orthophotos de drone (GeoTIFF) : vigueur par pixel, zones faibles, aperçu pour la carte, conversion en COG."""
from __future__ import annotations

import base64
import io
from typing import Any

import numpy as np
import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.features import geometry_mask
from rasterio.shutil import copy as copier
from rasterio.warp import transform_geom
from shapely.geometry import mapping
from shapely.geometry.base import BaseGeometry

from ..raster import coins_wgs84, statistiques
from ..sources.sentinel2 import coloriser, indice


class ImageInvalide(ValueError):
    pass


def _vari(r: np.ndarray, v: np.ndarray, b: np.ndarray) -> np.ndarray:
    """Indice de vigueur visible (caméra couleur ordinaire)."""
    with np.errstate(divide="ignore", invalid="ignore"):
        x = (v - r) / (v + r - b)
    return np.where(np.isfinite(x), np.clip(x, -1, 1), np.nan)


def analyser(chemin: str, geom: BaseGeometry | None = None, bande_pir: int | None = None, taille_max: int = 1024) -> dict[str, Any]:
    with rasterio.open(chemin) as ds:
        if ds.crs is None:
            raise ImageInvalide("Image sans géoréférencement : exporte l'orthophoto en GeoTIFF depuis ton logiciel de drone.")
        if ds.count < 3:
            raise ImageInvalide("Il faut au moins trois bandes (rouge, vert, bleu).")
        if bande_pir is not None and not 1 <= bande_pir <= ds.count:
            raise ImageInvalide(f"Bande proche infrarouge {bande_pir} absente (l'image a {ds.count} bandes).")
        facteur = max(1.0, max(ds.width, ds.height) / taille_max)
        h, w = max(1, int(ds.height / facteur)), max(1, int(ds.width / facteur))
        bandes = ds.read(out_shape=(ds.count, h, w), resampling=Resampling.average).astype(float)
        valide = ds.dataset_mask(out_shape=(h, w), resampling=Resampling.nearest) > 0
        t = ds.transform * rasterio.Affine.scale(ds.width / w, ds.height / h)
        if geom is not None:
            dans = geometry_mask([transform_geom("EPSG:4326", ds.crs, mapping(geom))], out_shape=(h, w), transform=t, invert=True,
                                 all_touched=True)
            valide &= dans
        if bande_pir:
            vigueur, genre = indice(bandes[bande_pir - 1], bandes[0]), "ndvi"
        else:
            vigueur, genre = _vari(bandes[0], bandes[1], bandes[2]), "vari"
        vigueur = np.where(valide, vigueur, np.nan)
        st = statistiques(vigueur[valide])
        if not st:
            raise ImageInvalide("Aucun pixel exploitable dans la zone (image hors de la parcelle ?).")
        seuil = st["mediane"] - max(0.05 if genre == "vari" else 0.1, st["ecart_type"])
        faibles = float(np.nansum(vigueur < seuil) / max(np.isfinite(vigueur).sum(), 1))
        # Aperçu : vigueur ramenée sur l'échelle de la palette (2e au 98e centile).
        bas, haut = np.nanpercentile(vigueur, 2), np.nanpercentile(vigueur, 98)
        echelle = 0.1 + (vigueur - bas) / max(haut - bas, 1e-6) * 0.75
        rgba = coloriser(echelle, valide)
        tampon_png = io.BytesIO()
        Image.fromarray(rgba, mode="RGBA").save(tampon_png, format="PNG", optimize=True)
        resolution = float(abs(ds.res[0])) if ds.crs.is_projected else float(abs(ds.res[0]) * 111_320)
        return {
            "indice": genre,
            "statistiques": {k: round(v, 4) if isinstance(v, float) else v for k, v in st.items()},
            "zones_faibles_pct": round(faibles * 100, 1),
            "seuil_faible": round(seuil, 4),
            "resolution_m": round(resolution, 3),
            "taille_px": [ds.width, ds.height],
            "bandes": ds.count,
            "date_prise": ds.tags().get("TIFFTAG_DATETIME"),
            "apercu_png_base64": base64.b64encode(tampon_png.getvalue()).decode("ascii"),
            "coins": coins_wgs84(t, w, h, ds.crs),
        }


def vers_cog(source: str, destination: str) -> str:
    copier(source, destination, driver="COG", compress="DEFLATE")
    return destination
