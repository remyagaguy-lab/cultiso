"""
RAG de Cultisia : liste des documents à mettre de côté (ni vecteurs, ni chargement) jusqu'à leur reprise.

Raisons (audit du 07/12/2026, voir <lot>/AUDIT.md) :
  - conversion_tronquee : la conversion a atteint le délai de 20 minutes, le texte est partiel ;
  - contextes_incomplets : tous les morceaux n'ont pas leur contexte ;
  - illisible_abusif : au moins 5 morceaux lisibles marqués « illisible » (contexte écrit a minima) ;
  - morceaux_brouilles : au moins 5 morceaux brouillés non marqués ;
  - texte_indechiffrable : plus de la moitié des morceaux sont illisibles à la mesure.
Écrit <lot>/a_reprendre.csv (id;titre;raisons) ; vecteurs.py et charger.py sautent ces documents.

Usage : python lister_a_reprendre.py <dossier du lot> --selection <csv>
"""
from __future__ import annotations

import argparse
import csv
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vecteurs import SEUIL_BROUILLE, jsonl, lisibilite  # noqa: E402

DELAI_ATTEINT_S = 1190
SEUIL_LISIBLE_ABUS = 0.85
MIN_MORCEAUX_SUSPECTS = 5


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("lot", type=Path)
    p.add_argument("--selection", type=Path, required=True)
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    with a.selection.open(encoding="utf-8-sig") as f:
        selection = {l["id"]: l for l in csv.DictReader(f, delimiter=";")}
    rapports: dict[str, dict] = {}
    for f in sorted(a.lot.glob("rapport_*.csv")):
        with f.open(encoding="utf-8-sig") as h:
            for l in csv.DictReader(h, delimiter=";"):
                rapports[l["id"]] = l

    raisons: dict[str, list[str]] = defaultdict(list)
    for doc, r in rapports.items():
        if r.get("duree_s") and float(r["duree_s"]) >= DELAI_ATTEINT_S:
            raisons[doc].append("conversion_tronquee")

    for f in sorted((a.lot / "morceaux").glob("DOC-*.jsonl")):
        doc = f.stem
        morceaux = jsonl(f)
        if not morceaux:
            continue  # illisible à la conversion : rien à charger de toute façon
        contextes = {c["rang"]: c for c in jsonl(a.lot / "contextes" / f.name)}
        if len(contextes) < len(morceaux):
            raisons[doc].append("contextes_incomplets")
            continue
        abus = brouilles = indechiffrables = 0
        for m in morceaux:
            c = contextes[m["rang"]]
            if c.get("hors_sujet"):
                continue
            q = lisibilite(m["texte"])
            if q < SEUIL_BROUILLE:
                indechiffrables += 1
            if c.get("illisible") and q >= SEUIL_LISIBLE_ABUS:
                abus += 1
            if not c.get("illisible") and q < SEUIL_BROUILLE and len(m["texte"].split()) >= 30:
                brouilles += 1
        if abus >= MIN_MORCEAUX_SUSPECTS:
            raisons[doc].append(f"illisible_abusif ({abus})")
        if brouilles >= MIN_MORCEAUX_SUSPECTS:
            raisons[doc].append(f"morceaux_brouilles ({brouilles})")
        if indechiffrables > len(morceaux) / 2:
            raisons[doc].append("texte_indechiffrable")

    sortie = a.lot / "a_reprendre.csv"
    with sortie.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["id", "titre", "raisons"])
        for doc in sorted(raisons):
            w.writerow([doc, selection.get(doc, {}).get("titre", ""), ", ".join(raisons[doc])])

    compte = defaultdict(int)
    for l in raisons.values():
        for r in l:
            compte[r.split(" ")[0]] += 1
    morceaux_ecartes = sum(len(jsonl(a.lot / "morceaux" / f"{d}.jsonl")) for d in raisons)
    print(f"Documents à reprendre : {len(raisons)} ({morceaux_ecartes} morceaux) ; par raison : {dict(compte)}")
    print(f"Liste : {sortie}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
