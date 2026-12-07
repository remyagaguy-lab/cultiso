"""Cache disque très simple (JSON) : les sources publiques sont lentes, leurs réponses changent peu."""
from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path
from typing import Any, Callable


class Cache:
    def __init__(self, dossier: Path) -> None:
        self.dossier = Path(dossier)
        self.dossier.mkdir(parents=True, exist_ok=True)

    def _chemin(self, espace: str, cle: Any) -> Path:
        brut = json.dumps(cle, sort_keys=True, default=str).encode("utf-8")
        return self.dossier / espace / f"{hashlib.sha256(brut).hexdigest()}.json"

    def lire(self, espace: str, cle: Any, duree_s: float) -> Any | None:
        chemin = self._chemin(espace, cle)
        if not chemin.exists():
            return None
        try:
            contenu = json.loads(chemin.read_text("utf-8"))
        except (OSError, ValueError):
            return None
        if time.time() - contenu.get("le", 0) > duree_s:
            return None
        return contenu.get("valeur")

    def ecrire(self, espace: str, cle: Any, valeur: Any) -> None:
        chemin = self._chemin(espace, cle)
        chemin.parent.mkdir(parents=True, exist_ok=True)
        temporaire = chemin.with_suffix(".tmp")
        temporaire.write_text(json.dumps({"le": time.time(), "valeur": valeur}, default=str), "utf-8")
        temporaire.replace(chemin)

    def obtenir(self, espace: str, cle: Any, duree_s: float, calculer: Callable[[], Any]) -> Any:
        deja = self.lire(espace, cle, duree_s)
        if deja is not None:
            return deja
        valeur = calculer()
        if valeur is not None:
            self.ecrire(espace, cle, valeur)
        return valeur
