"""Tests de l'API : clé de service, contrôles d'entrée, assemblage de la fiche (sources simulées)."""
import importlib

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("PERCEPTION_CLE", "cle-de-test")
    monkeypatch.setenv("PERCEPTION_CACHE", str(tmp_path))
    import perception.app as module

    module = importlib.reload(module)
    monkeypatch.setattr(module.sol, "lire_sol", lambda geom, delai=60: {
        "proprietes": {"sable_pct": {"unite": "%", "0_20": {"moyenne": 64}}, "argile_pct": {"unite": "%", "0_20": {"moyenne": 18}}},
        "source": {"nom": "test"}, "erreurs": []})
    monkeypatch.setattr(module.climat, "normales", lambda lon, lat, delai=60: {"pluie_annuelle_mm": 1240})
    monkeypatch.setattr(module.climat, "pluie_chirps", lambda lon, lat, n=12, delai=30: {"mois": []})

    def serie_en_panne(*a, **k):
        raise RuntimeError("catalogue en panne")

    monkeypatch.setattr(module.sentinel2, "serie", serie_en_panne)
    return TestClient(module.app), module


CARRE = {"type": "Polygon", "coordinates": [[[0.63, 6.9], [0.631, 6.9], [0.631, 6.901], [0.63, 6.901], [0.63, 6.9]]]}


def test_sante_sans_cle(client):
    c, _ = client
    assert c.get("/sante").json()["ok"] is True


def test_cle_obligatoire(client):
    c, _ = client
    assert c.post("/sol", json={"geometrie": CARRE}).status_code == 401
    assert c.post("/sol", json={"geometrie": CARRE}, headers={"x-cle-perception": "mauvaise"}).status_code == 401
    assert c.post("/sol", json={"geometrie": CARRE}, headers={"x-cle-perception": "cle-de-test"}).status_code == 200


def test_contour_invalide_refuse_en_francais(client):
    c, _ = client
    r = c.post("/sol", json={"geometrie": {"type": "LineString", "coordinates": [[0, 0], [1, 1]]}},
               headers={"x-cle-perception": "cle-de-test"})
    assert r.status_code == 422
    assert "polygone" in r.json()["detail"]


def test_fiche_partielle_quand_une_source_tombe(client):
    c, _ = client
    r = c.post("/fiche", json={"geometrie": CARRE}, headers={"x-cle-perception": "cle-de-test"})
    assert r.status_code == 200
    f = r.json()
    assert f["sol"]["proprietes"]["sable_pct"]["0_20"]["moyenne"] == 64
    assert f["climat"]["normales"]["pluie_annuelle_mm"] == 1240
    assert f["vegetation"] is None
    assert any("satellite" in e for e in f["erreurs"])
    assert f["surface_ha"] == pytest.approx(1.22, abs=0.02)


def test_rendement_culture_inconnue(client):
    c, _ = client
    r = c.post("/rendement", json={"geometrie": CARRE, "culture": "licorne", "mois_semis": 4}, headers={"x-cle-perception": "cle-de-test"})
    assert r.status_code == 422


def test_service_sans_cle_refuse_hors_dev(monkeypatch, tmp_path):
    monkeypatch.delenv("PERCEPTION_CLE", raising=False)
    monkeypatch.delenv("PERCEPTION_MODE", raising=False)
    monkeypatch.setenv("PERCEPTION_CACHE", str(tmp_path))
    import perception.app as module

    module = importlib.reload(module)
    r = TestClient(module.app).post("/sol", json={"geometrie": CARRE})
    assert r.status_code == 503
