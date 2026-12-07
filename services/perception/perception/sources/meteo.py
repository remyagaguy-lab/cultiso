"""Prévisions météo à 7 jours : Open-Meteo (modèle ECMWF au choix) ou MET Norway (libre, usage commercial permis)."""
from __future__ import annotations

import datetime as dt
from collections import defaultdict
from typing import Any

import httpx

from ..modeles.eto import eto_hargreaves

OPEN_METEO_SOURCE = {"nom": "Open-Meteo", "licence": "CC-BY 4.0 ; usage commercial sur offre payante", "lien": "https://open-meteo.com"}
METNO_SOURCE = {"nom": "MET Norway (Institut météorologique norvégien)", "licence": "CC-BY 4.0 (usage commercial permis)",
                "lien": "https://api.met.no"}


def open_meteo(lon: float, lat: float, cle: str | None = None, modele: str | None = None, delai: float = 30) -> dict[str, Any]:
    hote = "https://customer-api.open-meteo.com" if cle else "https://api.open-meteo.com"
    params: dict[str, Any] = {
        "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": 7,
        "daily": ",".join([
            "precipitation_sum", "precipitation_probability_max", "temperature_2m_max", "temperature_2m_min",
            "et0_fao_evapotranspiration", "wind_speed_10m_max", "relative_humidity_2m_mean",
        ]),
        "wind_speed_unit": "ms",
    }
    if modele:
        params["models"] = modele
    if cle:
        params["apikey"] = cle
    r = httpx.get(f"{hote}/v1/forecast", params=params, timeout=delai)
    r.raise_for_status()
    d = r.json()["daily"]
    jours = []
    for i, date in enumerate(d["time"]):
        jours.append({
            "date": date,
            "pluie_mm": d["precipitation_sum"][i],
            "probabilite_pluie_pct": (d.get("precipitation_probability_max") or [None] * len(d["time"]))[i],
            "temperature_max_c": d["temperature_2m_max"][i],
            "temperature_min_c": d["temperature_2m_min"][i],
            "eto_mm": d["et0_fao_evapotranspiration"][i],
            "vent_max_ms": d["wind_speed_10m_max"][i],
            "humidite_relative_pct": (d.get("relative_humidity_2m_mean") or [None] * len(d["time"]))[i],
        })
    source = dict(OPEN_METEO_SOURCE)
    if modele:
        source["modele"] = modele
    return {"jours": jours, "source": source}


def metno(lon: float, lat: float, user_agent: str, delai: float = 30) -> dict[str, Any]:
    r = httpx.get("https://api.met.no/weatherapi/locationforecast/2.0/compact",
                  params={"lat": round(lat, 4), "lon": round(lon, 4)}, headers={"User-Agent": user_agent}, timeout=delai)
    r.raise_for_status()
    series = r.json()["properties"]["timeseries"]
    par_jour: dict[str, dict[str, Any]] = defaultdict(lambda: {"pluie": 0.0, "tmax": None, "tmin": None, "vent": None, "hr": []})
    for pas in series:
        date = pas["time"][:10]
        inst = pas["data"]["instant"]["details"]
        j = par_jour[date]
        t = inst.get("air_temperature")
        if t is not None:
            j["tmax"] = t if j["tmax"] is None else max(j["tmax"], t)
            j["tmin"] = t if j["tmin"] is None else min(j["tmin"], t)
        v = inst.get("wind_speed")
        if v is not None:
            j["vent"] = v if j["vent"] is None else max(j["vent"], v)
        if inst.get("relative_humidity") is not None:
            j["hr"].append(inst["relative_humidity"])
        # Pluie : prévision horaire quand elle existe, sinon sur 6 h (sans doubler les heures).
        h1 = pas["data"].get("next_1_hours", {}).get("details", {}).get("precipitation_amount")
        if h1 is not None:
            j["pluie"] += h1
        elif pas["time"][11:13] in ("00", "06", "12", "18"):
            h6 = pas["data"].get("next_6_hours", {}).get("details", {}).get("precipitation_amount")
            if h6 is not None:
                j["pluie"] += h6
    aujourdhui = dt.date.today().isoformat()
    jours = [{
        "date": date, "pluie_mm": round(j["pluie"], 1), "probabilite_pluie_pct": None,
        "temperature_max_c": j["tmax"], "temperature_min_c": j["tmin"],
        "eto_mm": (round(eto_hargreaves(j["tmax"], j["tmin"], lat, dt.date.fromisoformat(date).timetuple().tm_yday), 1)
                   if j["tmax"] is not None and j["tmin"] is not None else None),
        "vent_max_ms": j["vent"], "humidite_relative_pct": round(sum(j["hr"]) / len(j["hr"])) if j["hr"] else None,
    } for date, j in sorted(par_jour.items()) if date >= aujourdhui][:7]
    return {"jours": jours, "source": METNO_SOURCE}


def previsions(lon: float, lat: float, fournisseur: str, user_agent: str, cle_open_meteo: str | None, delai: float = 30) -> dict[str, Any]:
    if fournisseur == "metno":
        return metno(lon, lat, user_agent, delai)
    if fournisseur == "ecmwf":
        return open_meteo(lon, lat, cle_open_meteo, "ecmwf_ifs025", delai)
    return open_meteo(lon, lat, cle_open_meteo, None, delai)
