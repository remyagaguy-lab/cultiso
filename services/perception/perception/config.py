"""Réglages lus dans l'environnement (jamais de secret dans le code)."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Reglages:
    cle_service: str | None
    mode_dev: bool
    dossier_cache: Path
    open_meteo_cle: str | None
    metno_user_agent: str
    stac_sentinel2: str
    stac_planetary: str
    delai_http_s: float


def lire_reglages() -> Reglages:
    return Reglages(
        cle_service=os.environ.get("PERCEPTION_CLE") or None,
        mode_dev=os.environ.get("PERCEPTION_MODE", "").lower() == "dev",
        dossier_cache=Path(os.environ.get("PERCEPTION_CACHE", Path(__file__).resolve().parent.parent / ".cache")),
        open_meteo_cle=os.environ.get("OPEN_METEO_CLE") or None,
        metno_user_agent=os.environ.get("METNO_USER_AGENT", "cultiso-perception/0.1 (+https://cultiso.com)"),
        stac_sentinel2=os.environ.get("STAC_SENTINEL2", "https://earth-search.aws.element84.com/v1"),
        stac_planetary=os.environ.get("STAC_PLANETARY", "https://planetarycomputer.microsoft.com/api/stac/v1"),
        delai_http_s=float(os.environ.get("PERCEPTION_DELAI_HTTP", "60")),
    )
