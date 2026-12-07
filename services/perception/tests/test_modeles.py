"""Tests hors ligne des calculs purs du service de perception."""
import datetime as dt
import math

import numpy as np
import pytest
import rasterio
from rasterio.transform import from_origin
from shapely.geometry import Point, box

from perception.cache import Cache
from perception.geo import GeometrieInvalide, lire_geometrie, surface_ha, zone_analyse
from perception.modeles import contours, drone, eto, rendement, texture
from perception.sources import sentinel2


def test_eto_exemple_fao56_bruxelles():
    # FAO-56, exemple 18 : Bruxelles, 6 juillet, ET0 = 3,9 mm/j.
    v = eto.eto_penman_monteith(21.5, 12.3, 22.07, 2.078, 50.8, 187, 100, ea_kpa=1.409)
    assert v == pytest.approx(3.9, abs=0.1)


def test_rayonnement_extraterrestre_fao56():
    # FAO-56, exemple 8 : 3 septembre, latitude 20° S, Ra = 32,2 MJ/m²/j.
    assert eto.rayonnement_extraterrestre(-20, 246) == pytest.approx(32.2, abs=0.2)


def test_hargreaves_positif_et_plausible():
    assert 3 < eto.eto_hargreaves(33, 22, 6.9, 100) < 7


@pytest.mark.parametrize("sable,argile,classe", [
    (92, 3, "Sand"), (82, 6, "LoamySand"), (65, 15, "SandyLoam"), (40, 20, "Loam"), (20, 15, "SiltLoam"), (5, 5, "Silt"),
    (60, 25, "SandyClayLoam"), (30, 33, "ClayLoam"), (10, 33, "SiltClayLoam"), (50, 42, "SandyClay"), (5, 50, "SiltClay"),
    (25, 55, "Clay"),
])
def test_classes_de_texture(sable, argile, classe):
    assert texture.classe_texture(sable, argile) == classe
    assert classe in texture.LIBELLES


def test_geometrie_controles():
    carre = box(0.63, 6.9, 0.631, 6.901)
    g = lire_geometrie(carre.__geo_interface__)
    assert surface_ha(g) == pytest.approx(1.22, abs=0.02)
    with pytest.raises(GeometrieInvalide):
        lire_geometrie({"type": "LineString", "coordinates": [[0, 0], [1, 1]]})
    with pytest.raises(GeometrieInvalide):
        lire_geometrie({"type": "Polygon", "coordinates": [[[0.63, 6.9], [0.631, 6.901], [0.631, 6.9], [0.63, 6.901], [0.63, 6.9]]]})
    with pytest.raises(GeometrieInvalide):
        lire_geometrie(box(0, 0, 1, 1).__geo_interface__)  # plus de 2000 ha
    with pytest.raises(GeometrieInvalide):
        lire_geometrie({"type": "Point", "coordinates": [200, 6.9]})
    disque = zone_analyse(Point(0.63, 6.9), 50)
    assert surface_ha(disque) == pytest.approx(math.pi * 50 ** 2 / 10_000, rel=0.02)


def test_segmentation_trouve_le_champ_et_bouche_les_trous():
    v = np.full((40, 40), 0.2)
    v[10:30, 8:28] = 0.65  # le champ
    v[18, 18] = 0.2  # un arbre mort au milieu
    v[5, 5] = np.nan  # un nuage
    region = contours.segmenter(v, (15, 15), 0.08)
    assert region[10:30, 8:28].all()
    assert region.sum() == 400
    assert contours.confiance(v, region) > 0.8


def test_segmentation_graine_hors_image_ou_nuage():
    v = np.full((10, 10), np.nan)
    assert contours.segmenter(v, (2, 2)).sum() == 0
    assert contours.segmenter(np.zeros((5, 5)), (9, 9)).sum() == 0


def test_indice_ndvi():
    ndvi = sentinel2.indice(np.array([0.4, 0.0, 0.1]), np.array([0.1, 0.0, 0.4]))
    assert ndvi[0] == pytest.approx(0.6)
    assert np.isnan(ndvi[1])
    assert ndvi[2] == pytest.approx(-0.6)


def test_repartition_des_scenes():
    class S:
        def __init__(self, jour, nuages):
            self.datetime = dt.datetime(2026, 1, 1) + dt.timedelta(days=jour)
            self.properties = {"eo:cloud_cover": nuages}

    scenes = [S(j, n) for j, n in [(0, 50), (2, 10), (11, 5), (25, 30), (26, 20), (40, 1)]]
    choisies = sentinel2.repartir(scenes, 10)
    assert [s.properties["eo:cloud_cover"] for s in choisies] == [1, 20, 5, 10]
    assert len(sentinel2.repartir(scenes, 2)) == 2


def test_drone_vari_et_zones_faibles(tmp_path):
    chemin = tmp_path / "ortho.tif"
    h = w = 100
    r = np.full((h, w), 90, dtype=np.uint8)
    v = np.full((h, w), 160, dtype=np.uint8)
    b = np.full((h, w), 70, dtype=np.uint8)
    v[:, :20] = 95  # bande jaunie
    profil = dict(driver="GTiff", width=w, height=h, count=3, dtype="uint8", crs="EPSG:32631",
                  transform=from_origin(500000, 760000, 0.05, 0.05))
    with rasterio.open(chemin, "w", **profil) as ds:
        ds.write(np.stack([r, v, b]))
    res = drone.analyser(str(chemin))
    assert res["indice"] == "vari"
    assert res["zones_faibles_pct"] == pytest.approx(20, abs=1)
    assert res["resolution_m"] == pytest.approx(0.05)
    assert len(res["coins"]) == 4 and res["apercu_png_base64"]
    cog = drone.vers_cog(str(chemin), str(tmp_path / "ortho_cog.tif"))
    with rasterio.open(cog) as ds:
        assert ds.count == 3


def test_drone_refuse_image_sans_georeferencement(tmp_path):
    chemin = tmp_path / "photo.tif"
    with rasterio.open(chemin, "w", driver="GTiff", width=4, height=4, count=3, dtype="uint8") as ds:
        ds.write(np.zeros((3, 4, 4), dtype=np.uint8))
    with pytest.raises(drone.ImageInvalide):
        drone.analyser(str(chemin))


def test_cache_disque(tmp_path):
    c = Cache(tmp_path)
    appels = []
    assert c.obtenir("x", {"a": 1}, 60, lambda: appels.append(1) or 42) == 42
    assert c.obtenir("x", {"a": 1}, 60, lambda: appels.append(1) or 43) == 42
    assert len(appels) == 1
    assert c.lire("x", {"a": 1}, -1) is None  # expiré


def _meteo_synthetique(annees=(2020, 2021, 2022), pluie_forte=True):
    dates, tmax, tmin, pluie, hr, vent, ray = [], [], [], [], [], [], []
    for a in annees:
        d = dt.date(a, 1, 1)
        while d.year == a:
            dates.append(d.isoformat())
            tmax.append(32.0)
            tmin.append(22.0)
            humide = 4 <= d.month <= 10
            pluie.append((8.0 if humide else 0.0) if pluie_forte else 0.0)
            hr.append(80.0 if humide else 60.0)
            vent.append(1.8)
            ray.append(17.0)
            d += dt.timedelta(days=1)
    return {"dates": dates, "tmax": tmax, "tmin": tmin, "pluie": pluie, "hr": hr, "vent": vent, "rayonnement": ray, "altitude_m": 250}


def test_table_meteo_comble_les_trous():
    s = _meteo_synthetique((2020,))
    s["tmax"][10] = None  # jour manquant
    t = rendement.table_meteo(s, 6.9)
    assert len(t) == 366  # 2020 est bissextile ; le jour sans température est recréé par interpolation
    assert (t["ReferenceET"] >= 0.1).all()


def test_indice_eau_saison_humide_et_seche():
    humide = rendement.rendement_attendu(_meteo_synthetique(), 6.9, "mais", 4, 60, 20)
    sec = rendement.rendement_attendu(_meteo_synthetique(pluie_forte=False), 6.9, "mais", 4, 60, 20)
    assert humide["indice_eau"]["p50"] > 0.9
    assert sec["indice_eau"]["p50"] < 0.5
    assert sec["irrigation_mm"]["p50"] > humide["irrigation_mm"]["p50"]
    with pytest.raises(ValueError):
        rendement.rendement_attendu(_meteo_synthetique(), 6.9, "manioc", 4, 60, 20)
