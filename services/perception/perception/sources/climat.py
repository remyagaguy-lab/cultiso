"""Climat : normales et séries journalières NASA POWER (libre), pluie mensuelle CHIRPS v3 (libre)."""
from __future__ import annotations

import calendar
import datetime as dt
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import httpx
import numpy as np

from ..raster import ouvrir

POWER = "https://power.larc.nasa.gov/api/temporal"
POWER_SOURCE = {"nom": "NASA POWER (Prediction Of Worldwide Energy Resources)", "licence": "Données libres NASA", "resolution_m": 55000,
                "lien": "https://power.larc.nasa.gov"}
DEAFRICA_STAC = "https://explorer.digitalearth.africa/stac"
CHIRPS_SOURCE = {"nom": "CHIRPS (Climate Hazards Center, UC Santa Barbara) via Digital Earth Africa", "licence": "Domaine public (CC0)",
                 "resolution_m": 5500, "lien": "https://www.chc.ucsb.edu/data/chirps"}
MOIS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
PARAMETRES_NORMALES = "PRECTOTCORR,T2M,T2M_MAX,T2M_MIN,RH2M,ALLSKY_SFC_SW_DWN,WS2M"
PARAMETRES_JOUR = "T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,WS2M,ALLSKY_SFC_SW_DWN"


def normales(lon: float, lat: float, delai: float = 60) -> dict[str, Any]:
    r = httpx.get(f"{POWER}/climatology/point", params={
        "parameters": PARAMETRES_NORMALES, "community": "AG", "longitude": lon, "latitude": lat, "format": "JSON",
    }, timeout=delai)
    r.raise_for_status()
    donnees = r.json()
    p = donnees["properties"]["parameter"]
    annee_non_bissextile = 2025
    jours = [calendar.monthrange(annee_non_bissextile, m)[1] for m in range(1, 13)]

    def serie(code: str) -> list[float | None]:
        return [None if p[code][m] in (-999, None) else round(float(p[code][m]), 2) for m in MOIS]

    pluie_jour = serie("PRECTOTCORR")
    pluie_mois = [None if v is None else round(v * j, 1) for v, j in zip(pluie_jour, jours)]
    altitude = donnees.get("geometry", {}).get("coordinates", [None, None, None])[2]
    return {
        "pluie_mm_par_mois": pluie_mois,
        "pluie_annuelle_mm": round(sum(v for v in pluie_mois if v is not None), 0),
        "temperature_moyenne_c": serie("T2M"),
        "temperature_max_c": serie("T2M_MAX"),
        "temperature_min_c": serie("T2M_MIN"),
        "humidite_relative_pct": serie("RH2M"),
        "ensoleillement_mj": serie("ALLSKY_SFC_SW_DWN"),
        "vent_ms": serie("WS2M"),
        "altitude_m": altitude,
        "periode": donnees.get("header", {}).get("range") or "moyenne de long terme",
        "source": POWER_SOURCE,
    }


def series_journalieres(lon: float, lat: float, debut: dt.date, fin: dt.date, delai: float = 120) -> dict[str, Any]:
    r = httpx.get(f"{POWER}/daily/point", params={
        "parameters": PARAMETRES_JOUR, "community": "AG", "longitude": lon, "latitude": lat,
        "start": debut.strftime("%Y%m%d"), "end": fin.strftime("%Y%m%d"), "format": "JSON",
    }, timeout=delai)
    r.raise_for_status()
    donnees = r.json()
    p = donnees["properties"]["parameter"]
    dates = sorted(p["T2M_MAX"].keys())
    def col(code: str) -> list[float | None]:
        return [None if p[code][d] in (-999, None) else float(p[code][d]) for d in dates]
    return {
        "dates": [f"{d[:4]}-{d[4:6]}-{d[6:]}" for d in dates],
        "tmax": col("T2M_MAX"), "tmin": col("T2M_MIN"), "pluie": col("PRECTOTCORR"),
        "hr": col("RH2M"), "vent": col("WS2M"), "rayonnement": col("ALLSKY_SFC_SW_DWN"),
        "altitude_m": donnees.get("geometry", {}).get("coordinates", [None, None, 0])[2] or 0,
        "source": POWER_SOURCE,
    }


def _https(href: str) -> str:
    if href.startswith("s3://deafrica-input-datasets/"):
        return href.replace("s3://deafrica-input-datasets/", "https://deafrica-input-datasets.s3.af-south-1.amazonaws.com/")
    return href


def pluie_chirps(lon: float, lat: float, nb_mois: int = 12, delai: float = 30) -> dict[str, Any]:
    """Pluie des derniers mois au point (CHIRPS mensuel, copie Digital Earth Africa en COG sur AWS)."""
    if not (-20.0 <= lon <= 55.0 and -40.0 <= lat <= 40.0):
        return {"mois": [], "source": CHIRPS_SOURCE, "erreur": "hors de l'Afrique"}
    fin = dt.date.today()
    debut = (fin - dt.timedelta(days=31 * (nb_mois + 2))).replace(day=1)
    r = httpx.get(f"{DEAFRICA_STAC}/search", params={
        "collections": "rainfall_chirps_monthly", "datetime": f"{debut.isoformat()}/{fin.isoformat()}", "limit": 100,
    }, timeout=delai)
    r.raise_for_status()
    elements = sorted(r.json().get("features", []), key=lambda f: f["properties"]["datetime"])[-nb_mois:]

    def lire(f: dict[str, Any]) -> dict[str, Any]:
        mois = f["properties"]["datetime"][:7]
        for essai in range(3):
            try:
                with ouvrir(_https(f["assets"]["rainfall"]["href"])) as ds:
                    v = float(next(ds.sample([(lon, lat)]))[0])
                    return {"mois": mois, "pluie_mm": None if not np.isfinite(v) or v < 0 else round(v, 1)}
            except Exception:  # noqa: BLE001
                time.sleep(1 + essai)
        return {"mois": mois, "pluie_mm": None}

    with ThreadPoolExecutor(max_workers=4) as pool:
        valeurs = list(pool.map(lire, elements))
    return {"mois": valeurs, "source": CHIRPS_SOURCE}
