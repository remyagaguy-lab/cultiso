"""Évaporation de référence ET0, méthode FAO-56 Penman-Monteith (journalière)."""
from __future__ import annotations

import math


def pression_vapeur_saturante(t: float) -> float:
    return 0.6108 * math.exp(17.27 * t / (t + 237.3))


def rayonnement_extraterrestre(latitude_deg: float, jour_annee: int) -> float:
    phi = math.radians(latitude_deg)
    dr = 1 + 0.033 * math.cos(2 * math.pi * jour_annee / 365)
    decl = 0.409 * math.sin(2 * math.pi * jour_annee / 365 - 1.39)
    ws = math.acos(max(-1.0, min(1.0, -math.tan(phi) * math.tan(decl))))
    return 24 * 60 / math.pi * 0.0820 * dr * (ws * math.sin(phi) * math.sin(decl) + math.cos(phi) * math.cos(decl) * math.sin(ws))


def eto_penman_monteith(tmax: float, tmin: float, rayonnement_mj: float, vent_2m: float, latitude_deg: float, jour_annee: int,
                        altitude_m: float = 0.0, humidite_relative_pct: float | None = None, ea_kpa: float | None = None) -> float:
    """ET0 en mm/jour. Humidité : pression de vapeur réelle `ea_kpa` si connue, sinon humidité relative moyenne."""
    tmoy = (tmax + tmin) / 2
    pression = 101.3 * ((293 - 0.0065 * altitude_m) / 293) ** 5.26
    gamma = 0.000665 * pression
    es = (pression_vapeur_saturante(tmax) + pression_vapeur_saturante(tmin)) / 2
    if ea_kpa is None:
        if humidite_relative_pct is None:
            ea_kpa = pression_vapeur_saturante(tmin)  # FAO-56 : à défaut, point de rosée proche de Tmin
        else:
            ea_kpa = humidite_relative_pct / 100 * es
    delta = 4098 * pression_vapeur_saturante(tmoy) / (tmoy + 237.3) ** 2
    ra = rayonnement_extraterrestre(latitude_deg, jour_annee)
    rso = (0.75 + 2e-5 * altitude_m) * ra
    rns = 0.77 * rayonnement_mj
    rapport = min(1.0, rayonnement_mj / rso) if rso > 0 else 0.5
    rnl = 4.903e-9 * ((tmax + 273.16) ** 4 + (tmin + 273.16) ** 4) / 2 * (0.34 - 0.14 * math.sqrt(max(ea_kpa, 0))) * (1.35 * rapport - 0.35)
    rn = rns - rnl
    et0 = (0.408 * delta * rn + gamma * 900 / (tmoy + 273) * vent_2m * (es - ea_kpa)) / (delta + gamma * (1 + 0.34 * vent_2m))
    return max(0.0, et0)


def eto_hargreaves(tmax: float, tmin: float, latitude_deg: float, jour_annee: int) -> float:
    """Repli quand le rayonnement manque."""
    ra = rayonnement_extraterrestre(latitude_deg, jour_annee)
    return max(0.0, 0.0023 * (ra / 2.45) * ((tmax + tmin) / 2 + 17.8) * math.sqrt(max(tmax - tmin, 0)))
