"""Géométries : lecture du GeoJSON, contrôle, surface, passage en mètres."""
from __future__ import annotations

import math
from typing import Any

from pyproj import CRS, Geod, Transformer
from shapely import make_valid
from shapely.geometry import MultiPolygon, Point, Polygon, mapping, shape
from shapely.geometry.base import BaseGeometry
from shapely.ops import transform

GEOD = Geod(ellps="WGS84")
SURFACE_MAX_HA = 2000.0


class GeometrieInvalide(ValueError):
    """Le contour envoyé n'est pas exploitable (message en français simple)."""


def lire_geometrie(geojson: dict[str, Any], surface_max_ha: float = SURFACE_MAX_HA) -> BaseGeometry:
    if not isinstance(geojson, dict) or "type" not in geojson:
        raise GeometrieInvalide("Contour illisible : un objet GeoJSON est attendu.")
    if geojson["type"] == "Feature":
        geojson = geojson.get("geometry") or {}
    try:
        geom = shape(geojson)
    except Exception as erreur:  # noqa: BLE001 - shapely lève plusieurs types
        raise GeometrieInvalide(f"Contour illisible : {erreur}") from erreur
    if not isinstance(geom, (Point, Polygon, MultiPolygon)):
        raise GeometrieInvalide("Un point ou un contour fermé (polygone) est attendu.")
    minx, miny, maxx, maxy = geom.bounds
    if not (-180 <= minx <= 180 and -180 <= maxx <= 180 and -90 <= miny <= 90 and -90 <= maxy <= 90):
        raise GeometrieInvalide("Coordonnées hors de la Terre : longitude puis latitude, en degrés.")
    if geom.is_empty:
        raise GeometrieInvalide("Contour vide.")
    if not geom.is_valid:
        raise GeometrieInvalide("Le contour se recoupe : redessine-le sans croiser les traits.")
    if not isinstance(geom, Point) and surface_ha(geom) > surface_max_ha:
        raise GeometrieInvalide(f"Zone trop grande pour une analyse de parcelle (plus de {surface_max_ha:.0f} ha).")
    return geom


def surface_ha(geom: BaseGeometry) -> float:
    if isinstance(geom, Point):
        return 0.0
    aire, _ = GEOD.geometry_area_perimeter(geom)
    return abs(aire) / 10_000


def crs_metrique(geom: BaseGeometry) -> CRS:
    """Zone UTM du centre : distances et surfaces en mètres."""
    c = geom.centroid
    zone = int(math.floor((c.x + 180) / 6)) + 1
    return CRS.from_epsg((32600 if c.y >= 0 else 32700) + zone)


def vers_metres(geom: BaseGeometry) -> tuple[BaseGeometry, Transformer, Transformer]:
    crs = crs_metrique(geom)
    aller = Transformer.from_crs(4326, crs, always_xy=True)
    retour = Transformer.from_crs(crs, 4326, always_xy=True)
    return transform(aller.transform, geom), aller, retour


def zone_analyse(geom: BaseGeometry, rayon_point_m: float = 50.0) -> BaseGeometry:
    """Un point devient un petit disque (lecture des cartes autour du point) ; un contour reste tel quel."""
    if not isinstance(geom, Point):
        return geom
    metrique, _, retour = vers_metres(geom)
    return transform(retour.transform, metrique.buffer(rayon_point_m, quad_segs=8))


def tampon(geom: BaseGeometry, metres: float) -> BaseGeometry:
    metrique, _, retour = vers_metres(geom)
    return transform(retour.transform, metrique.buffer(metres, quad_segs=4))


def simplifier_metres(geom: BaseGeometry, tolerance_m: float) -> BaseGeometry:
    metrique, _, retour = vers_metres(geom)
    simple = metrique.simplify(tolerance_m, preserve_topology=True)
    if not simple.is_valid:
        simple = make_valid(simple)
    return transform(retour.transform, simple)


def centre(geom: BaseGeometry) -> tuple[float, float]:
    """(longitude, latitude) d'un point situé dans la zone."""
    p = geom if isinstance(geom, Point) else geom.representative_point()
    return round(p.x, 6), round(p.y, 6)


def en_geojson(geom: BaseGeometry, decimales: int = 7) -> dict[str, Any]:
    def arrondir(x: float, y: float, z: float | None = None):  # noqa: ARG001
        return round(x, decimales), round(y, decimales)

    return mapping(transform(arrondir, geom))
