"""
RAG de Cultisia : contrôle des contextes rédigés pour chaque morceau (par Antigravity ou un autre modèle).

Vérifie, pour chaque document du lot : un contexte par morceau, dans le même ordre ; longueur 20 à 120 mots ;
pas de copie du morceau ; pas d'ouverture interdite (« Ce morceau », « Ce passage ») ; pas de JSON cassé.
Tire ensuite 10 exemples au hasard à relire à la main (contexte + début du morceau).

Usage : python verifier_contextes.py <dossier du lot> [--graine 1]
Consignes : 2_Pilotage/03_Produit-et-technologie/RAG-CONSIGNES-ANTIGRAVITY.md
"""
from __future__ import annotations

import argparse
import json
import random
import re
import sys
from pathlib import Path

OUVERTURES_INTERDITES = re.compile(r"^\s*(ce|cet|le pr[ée]sent)\s+(morceau|passage|extrait|chunk)", re.IGNORECASE)


def lire_jsonl(chemin: Path) -> tuple[list[dict], list[str]]:
    lignes, erreurs = [], []
    for n, l in enumerate(chemin.read_text(encoding="utf-8").splitlines(), 1):
        if not l.strip():
            continue
        try:
            lignes.append(json.loads(l))
        except json.JSONDecodeError as e:
            erreurs.append(f"{chemin.name} ligne {n} : JSON invalide ({e.msg})")
    return lignes, erreurs


def recouvrement(a: str, b: str) -> float:
    """Part des mots du contexte présents en suite de 8 mots dans le morceau (copie)."""
    mots = a.lower().split()
    if len(mots) < 8:
        return 0.0
    cible = " ".join(b.lower().split())
    copies = sum(1 for i in range(len(mots) - 7) if " ".join(mots[i:i + 8]) in cible)
    return copies / (len(mots) - 7)


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("lot", type=Path)
    p.add_argument("--graine", type=int, default=1)
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # la console Windows ne sait pas tout afficher

    problemes, paires = [], []
    docs = sorted((a.lot / "morceaux").glob("DOC-*.jsonl"))
    faits = 0
    for fichier in docs:
        morceaux, err = lire_jsonl(fichier)
        problemes += err
        if not morceaux:  # document illisible : aucun morceau, donc aucun contexte attendu
            continue
        cible = a.lot / "contextes" / fichier.name
        if not cible.exists():
            problemes.append(f"{fichier.stem} : pas de fichier de contextes")
            continue
        contextes, err = lire_jsonl(cible)
        problemes += err
        faits += 1
        par_rang = {c.get("rang"): c for c in contextes if c.get("doc_id") == fichier.stem}
        for m in morceaux:
            c = par_rang.get(m["rang"])
            if not c or not str(c.get("contexte", "")).strip():
                problemes.append(f"{fichier.stem} rang {m['rang']} : contexte manquant")
                continue
            texte = str(c["contexte"]).strip()
            mots = len(texte.split())
            marque = c.get("illisible") is True or c.get("hors_sujet") is True  # contexte court admis
            if (mots < 20 and not marque) or mots < 5 or mots > 120:
                problemes.append(f"{fichier.stem} rang {m['rang']} : {mots} mots (attendu 20 à 120)")
            if OUVERTURES_INTERDITES.match(texte):
                problemes.append(f"{fichier.stem} rang {m['rang']} : commence par « ce morceau / ce passage »")
            if recouvrement(texte, m["texte"]) > 0.3:
                problemes.append(f"{fichier.stem} rang {m['rang']} : recopie le morceau")
            paires.append((fichier.stem, m["rang"], texte, m["texte"]))
        if len(contextes) != len(morceaux):
            problemes.append(f"{fichier.stem} : {len(contextes)} contextes pour {len(morceaux)} morceaux")

    total = sum(1 for f in docs for _ in f.read_text(encoding="utf-8").splitlines() if _.strip())
    print(f"Documents : {faits}/{len(docs)} avec contextes ; morceaux contrôlés : {len(paires)}/{total}")
    print(f"Problèmes : {len(problemes)}")
    for pb in problemes[:50]:
        print(f"  - {pb}")
    if len(problemes) > 50:
        print(f"  ... et {len(problemes) - 50} autres")

    random.seed(a.graine)
    print("\nÉchantillon à relire (le contexte doit être exact et ne rien inventer) :")
    for doc, rang, ctx, txt in random.sample(paires, min(10, len(paires))):
        debut = " ".join(txt.split())[:300]
        print(f"\n[{doc} #{rang}]\nCONTEXTE : {ctx}\nMORCEAU  : {debut}…")
    return 1 if problemes else 0


if __name__ == "__main__":
    sys.exit(main())
