"""Effet de l'eau sur le rendement, par le modèle de culture AquaCrop (FAO), sur les années passées du lieu.

Les variétés de référence d'AquaCrop sont calibrées hors d'Afrique de l'Ouest : leurs rendements absolus ne valent pas
pour un champ togolais. On garde ce que le modèle mesure bien : pour chaque année, le rapport entre le rendement sous
pluie et le rendement sans manque d'eau (même lieu, même sol, même semis). Cet « indice eau » (0 à 1) multiplie
ensuite le rendement de référence local du référentiel Cultiso (côté serveur Next.js).
"""
from __future__ import annotations

import datetime as dt
import math
from typing import Any

import numpy as np
import pandas as pd

from .eto import eto_hargreaves, eto_penman_monteith
from .texture import classe_texture

# Spéculation Cultiso -> (culture AquaCrop, rendement rapporté : sec ou frais, durée de simulation en jours).
# Le manioc manque : ses paramètres AquaCrop-OSPy sont incomplets (version 3.1), il sera ajouté une fois calibré.
CULTURES: dict[str, tuple[str, str, int]] = {
    "mais": ("Maize", "sec", 200),
    "riz": ("PaddyRice", "sec", 200),
    "sorgho": ("Sorghum", "sec", 200),
    "soja": ("Soybean", "sec", 200),
    "haricot": ("DryBean", "sec", 180),
    "niebe": ("DryBean", "sec", 180),
    "coton": ("Cotton", "sec", 240),
    "tomate": ("Tomato", "frais", 200),
    "pomme_de_terre": ("Potato", "frais", 200),
    "tournesol": ("Sunflower", "sec", 200),
    "ble": ("Wheat", "sec", 240),
    "teff": ("Tef", "sec", 200),
    "quinoa": ("Quinoa", "sec", 220),
    "canne_a_sucre": ("SugarCane", "frais", 365),
}
SOURCE = {"nom": "AquaCrop-OSPy (modèle de culture de la FAO)", "licence": "Apache 2.0", "lien": "https://github.com/aquacropos/aquacrop"}


def table_meteo(series: dict[str, Any], latitude: float) -> pd.DataFrame:
    lignes = []
    for i, date in enumerate(series["dates"]):
        tmax, tmin, pluie = series["tmax"][i], series["tmin"][i], series["pluie"][i]
        if tmax is None or tmin is None:
            continue
        jour = dt.date.fromisoformat(date)
        doy = jour.timetuple().tm_yday
        rs, vent, hr = series["rayonnement"][i], series["vent"][i], series["hr"][i]
        if rs is not None and vent is not None:
            et0 = eto_penman_monteith(tmax, tmin, rs, vent, latitude, doy, series.get("altitude_m") or 0, hr)
        else:
            et0 = eto_hargreaves(tmax, tmin, latitude, doy)
        lignes.append({"MinTemp": min(tmin, tmax), "MaxTemp": max(tmin, tmax), "Precipitation": max(pluie or 0.0, 0.0),
                       "ReferenceET": max(et0, 0.1), "Date": pd.Timestamp(jour)})
    table = pd.DataFrame(lignes, columns=["MinTemp", "MaxTemp", "Precipitation", "ReferenceET", "Date"])
    if table.empty:
        return table
    # Les jours manquants sont comblés par interpolation (AquaCrop exige une série continue).
    complete = pd.DataFrame({"Date": pd.date_range(table["Date"].min(), table["Date"].max(), freq="D")})
    table = complete.merge(table, on="Date", how="left")
    for col in ("MinTemp", "MaxTemp", "ReferenceET"):
        table[col] = table[col].interpolate(limit_direction="both")
    table["Precipitation"] = table["Precipitation"].fillna(0.0)
    return table[["MinTemp", "MaxTemp", "Precipitation", "ReferenceET", "Date"]]


def simuler_annee(table: pd.DataFrame, culture: str, annee: int, mois_semis: int, classe_sol: str, irrigue: bool) -> dict[str, Any] | None:
    from aquacrop import AquaCropModel, Crop, InitialWaterContent, IrrigationManagement, Soil

    nom, genre, duree = CULTURES[culture]
    debut = dt.date(annee, mois_semis, 1)
    fin = debut + dt.timedelta(days=duree)
    if pd.Timestamp(debut) < table["Date"].min() or pd.Timestamp(fin) > table["Date"].max():
        return None
    irrigation = IrrigationManagement(irrigation_method=1, SMT=[70, 70, 70, 70]) if irrigue else IrrigationManagement(irrigation_method=0)
    modele = AquaCropModel(
        sim_start_time=debut.strftime("%Y/%m/%d"), sim_end_time=fin.strftime("%Y/%m/%d"), weather_df=table,
        soil=Soil(classe_sol), crop=Crop(nom, planting_date=f"{mois_semis:02d}/15"),
        initial_water_content=InitialWaterContent(value=["FC"]), irrigation_management=irrigation,
    )
    modele.run_model(till_termination=True)
    res = modele.get_simulation_results()
    if res is False or res is None or len(res) == 0:
        return None
    ligne = res.iloc[0]
    t_ha = float(ligne["Fresh yield (tonne/ha)"] if genre == "frais" else ligne["Dry yield (tonne/ha)"])
    if not math.isfinite(t_ha):
        return None
    return {"kg_ha": round(t_ha * 1000), "irrigation_mm": round(float(ligne["Seasonal irrigation (mm)"])),
            "recolte": str(ligne["Harvest Date (YYYY/MM/DD)"])[:10]}


def rendement_attendu(series: dict[str, Any], latitude: float, culture: str, mois_semis: int, sable_pct: float, argile_pct: float,
                      irrigue: bool = False) -> dict[str, Any]:
    if culture not in CULTURES:
        raise ValueError(f"Culture non modélisée : {culture}. Cultures possibles : {', '.join(sorted(CULTURES))}.")
    if not 1 <= mois_semis <= 12:
        raise ValueError("Mois de semis entre 1 et 12.")
    table = table_meteo(series, latitude)
    if table.empty:
        raise ValueError("Pas de données météo pour ce lieu.")
    classe = classe_texture(sable_pct, argile_pct)
    annees: list[dict[str, Any]] = []
    for a in sorted({d.year for d in table["Date"]}):
        sans_manque = simuler_annee(table, culture, a, mois_semis, classe, True)
        if not sans_manque or sans_manque["kg_ha"] <= 0:
            continue
        pluvial = sans_manque if irrigue else simuler_annee(table, culture, a, mois_semis, classe, False)
        if not pluvial:
            continue
        annees.append({
            "annee": a,
            "indice_eau": round(min(1.0, pluvial["kg_ha"] / sans_manque["kg_ha"]), 3),
            "modele_pluvial_kg_ha": pluvial["kg_ha"],
            "modele_sans_manque_kg_ha": sans_manque["kg_ha"],
            "irrigation_mm": sans_manque["irrigation_mm"],
            "recolte": pluvial["recolte"],
        })
    if not annees:
        raise ValueError("Aucune saison complète simulable sur la période.")
    indices = np.array([x["indice_eau"] for x in annees])
    irrigation = np.array([x["irrigation_mm"] for x in annees])
    q = lambda v, k: round(float(np.percentile(v, k)), 3)  # noqa: E731
    return {
        "culture": culture,
        "culture_modele": CULTURES[culture][0],
        "mois_semis": mois_semis,
        "irrigue": irrigue,
        "classe_sol": classe,
        "indice_eau": {"p10": q(indices, 10), "p50": q(indices, 50), "p90": q(indices, 90)},
        "irrigation_mm": {"p10": round(float(np.percentile(irrigation, 10))), "p50": round(float(np.percentile(irrigation, 50))),
                          "p90": round(float(np.percentile(irrigation, 90)))},
        "annees_seches": int((indices < 0.7).sum()),
        "annees": annees,
        "n_annees": len(annees),
        "source": SOURCE,
    }
