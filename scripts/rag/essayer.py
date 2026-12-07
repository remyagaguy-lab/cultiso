"""
RAG de Cultisia : essai de la recherche `chercher_savoir` sur quelques questions, avec et sans vecteur de question.
Affiche, par question, les 5 premiers documents (titre, section). Lecture seule.

Usage : python essayer.py --cible locale|en-ligne ["question 1" "question 2" ...]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from charger import Rest, acces  # noqa: E402

QUESTIONS = [
    "Comment lutter contre la chenille légionnaire d'automne sur le maïs ?",
    "Quelle ration donner aux poulets de chair pendant la phase de démarrage ?",
    "Quand repiquer l'oignon et à quel écartement ?",
    "Comment fabriquer un compost en milieu rural ?",
    "Quels sont les symptômes de la maladie de Newcastle ?",
    "Comment calculer la rentabilité d'un élevage de porcs ?",
]


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("questions", nargs="*")
    p.add_argument("--cible", choices=["locale", "en-ligne"], required=True)
    p.add_argument("--sans-vecteur", action="store_true")
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    api = Rest(*acces(a.cible))
    modele = None
    if not a.sans_vecteur:
        from vecteurs import Modele

        modele = Modele()
    for q in a.questions or QUESTIONS:
        corps: dict = {"p_question": q, "p_nombre": 5}
        if modele:
            v = modele.encoder([q], prefixe="query: ")[0]
            corps["p_embedding"] = "[" + ",".join(f"{x:.5f}" for x in v) + "]"
        lignes = api.appel("POST", "/rpc/chercher_savoir", data=json.dumps(corps))
        print(f"\n? {q}")
        for l in lignes:
            print(f"  - {l['titre'][:60]} ({l['annee'] or '?'}) > {(l['section'] or '').split(' > ')[-1][:50]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
