"""
RAG de Cultisia, étape 6 : vecteurs des morceaux (multilingual-e5-small, 384 dimensions, normalisés).

Pour chaque document dont les contextes sont complets, calcule le vecteur de « passage: contexte + texte du morceau »
et l'écrit dans <lot>/vecteurs/DOC-xxxxx.npz (vecteurs float16 + empreinte du texte vectorisé par morceau).
Un morceau dont le texte vectorisé n'a pas changé n'est pas recalculé : relancer après une correction de contexte
ne refait que ce qui a bougé.

Les morceaux `hors_sujet` (mentions légales, sommaires...) et `illisible` (OCR raté) sont écartés : ni vecteur, ni chargement.

Usage : python vecteurs.py <dossier du lot> [--ids DOC-00001,DOC-00002] [--lot-calcul 32]
Voir 2_Pilotage/03_Produit-et-technologie/RAG-CULTISIA.md.
"""
from __future__ import annotations

import argparse
import hashlib
import os
import re
import json
import sys
import time
from pathlib import Path

MODELE = "intfloat/multilingual-e5-small"
JETONS_MAX = 512


def jsonl(chemin: Path) -> list[dict]:
    if not chemin.exists():
        return []
    return [json.loads(l) for l in chemin.read_text(encoding="utf-8-sig").splitlines() if l.strip()]


def texte_a_vectoriser(contexte: str, texte: str) -> str:
    """Le contexte situe le morceau ; le texte commence déjà par « Titre > Section »."""
    return f"{contexte.strip()}\n\n{texte.strip()}"


def empreinte(t: str) -> str:
    return hashlib.sha1(t.encode("utf-8")).hexdigest()[:16]


_connus: dict[str, bool] = {}
CARACTERES_ADMIS = re.compile(r"[\w\s.,;:!?'’\"«»()\[\]{}%°/+\-–—=*<>|#&@€$…·•]", re.UNICODE)


def lisibilite(texte: str) -> float:
    """0 à 1 : part des mots connus (français ou anglais) × part des caractères ordinaires, hors en-tête « Titre > Section ».
    Repère l'OCR raté (mots déformés) comme le texte aux polices mal décodées (symboles)."""
    from wordfreq import zipf_frequency

    corps = re.sub(r"^[^\n]*>[^\n]*\n+", "", texte)
    signes = [c for c in corps if not c.isspace()]
    if not signes:
        return 0.0
    part_caracteres = sum(1 for c in signes if CARACTERES_ADMIS.match(c)) / len(signes)
    mots = [m.lower() for m in re.findall(r"[A-Za-zÀ-ÿœŒ]{3,}", corps)]
    if not mots:
        return part_caracteres * 0.5
    for m in mots:
        if m not in _connus:
            _connus[m] = zipf_frequency(m, "fr") > 0 or zipf_frequency(m, "en") > 0
    return part_caracteres * sum(_connus[m] for m in mots) / len(mots)


SEUIL_LISIBLE = 0.80  # audit du 07/12 : 1 808 morceaux marqués « illisible » mesuraient plus de 0,90 (lisibles)
SEUIL_BROUILLE = 0.60  # morceau non marqué mais brouillé : écarté


def a_reprendre(lot: Path) -> set[str]:
    """Documents mis de côté jusqu'à leur reprise (lister_a_reprendre.py) : ni vecteurs, ni chargement."""
    import csv

    f = lot / "a_reprendre.csv"
    if not f.exists():
        return set()
    with f.open(encoding="utf-8-sig") as h:
        return {l["id"] for l in csv.DictReader(h, delimiter=";")}


def morceaux_retenus(lot: Path, doc: str) -> list[dict] | None:
    """Morceaux à charger (avec leur contexte), ou None si les contextes du document sont incomplets.

    `hors_sujet` (mentions légales, sommaires…) : écarté. `illisible` : l'étiquette des rédacteurs était trop large
    (audit du 07/12/2026), on mesure donc le texte : gardé s'il est lisible, écarté sinon. Un morceau non marqué mais
    brouillé (OCR raté) est aussi écarté.
    """
    morceaux = jsonl(lot / "morceaux" / f"{doc}.jsonl")
    contextes = {c["rang"]: c for c in jsonl(lot / "contextes" / f"{doc}.jsonl")}
    if not morceaux or len(contextes) < len(morceaux):
        return None
    garde = []
    for m in morceaux:
        c = contextes.get(m["rang"])
        if c is None:
            return None
        if c.get("hors_sujet"):
            continue
        q = lisibilite(m["texte"])
        if q < (SEUIL_LISIBLE if c.get("illisible") else SEUIL_BROUILLE):
            continue
        garde.append({**m, "contexte": c["contexte"].strip()})
    return garde


class Modele:
    def __init__(self) -> None:
        import torch
        from transformers import AutoModel, AutoTokenizer

        self.torch = torch
        self.tok = AutoTokenizer.from_pretrained(MODELE)
        self.modele = AutoModel.from_pretrained(MODELE).eval()

    def encoder(self, textes: list[str], prefixe: str = "passage: "):
        """Moyenne des jetons puis normalisation : la méthode de la fiche du modèle e5."""
        torch = self.torch
        entree = self.tok([prefixe + t for t in textes], max_length=JETONS_MAX, padding=True, truncation=True, return_tensors="pt")
        with torch.inference_mode():
            sortie = self.modele(**entree).last_hidden_state
        masque = entree["attention_mask"].unsqueeze(-1).to(sortie.dtype)
        moyenne = (sortie * masque).sum(1) / masque.sum(1)
        return torch.nn.functional.normalize(moyenne, p=2, dim=1).numpy()


def main() -> int:
    import numpy as np

    p = argparse.ArgumentParser()
    p.add_argument("lot", type=Path)
    p.add_argument("--ids")
    p.add_argument("--lot-calcul", type=int, default=32)
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    ids = set(a.ids.split(",")) if a.ids else None
    sortie = a.lot / "vecteurs"
    sortie.mkdir(exist_ok=True)
    ecartes = a_reprendre(a.lot)
    docs = sorted(f.stem for f in (a.lot / "morceaux").glob("DOC-*.jsonl") if (not ids or f.stem in ids) and f.stem not in ecartes)
    print(f"Documents mis de côté (a_reprendre.csv) : {len(ecartes)}")
    modele = Modele()
    debut, calcules, incomplets = time.time(), 0, []
    for n, doc in enumerate(docs, 1):
        garde = morceaux_retenus(a.lot, doc)
        if garde is None:
            if jsonl(a.lot / "morceaux" / f"{doc}.jsonl"):
                incomplets.append(doc)
            continue
        textes = [texte_a_vectoriser(m["contexte"], m["texte"]) for m in garde]
        cles = [empreinte(t) for t in textes]
        cible = sortie / f"{doc}.npz"
        ancien: dict[str, np.ndarray] = {}
        if cible.exists():
            try:
                z = np.load(cible)
                ancien = dict(zip(z["cles"].tolist(), z["vecteurs"]))
            except (OSError, ValueError, KeyError):  # fichier tronqué (coupure, disque plein) : on recalcule
                ancien = {}
        a_faire = [i for i, k in enumerate(cles) if k not in ancien]
        if not a_faire and len(ancien) == len(cles):
            continue
        nouveaux: dict[str, np.ndarray] = {}
        for i in range(0, len(a_faire), a.lot_calcul):
            paquet = a_faire[i : i + a.lot_calcul]
            for j, v in zip(paquet, modele.encoder([textes[k] for k in paquet])):
                nouveaux[cles[j]] = v.astype(np.float16)
        vecteurs = np.stack([nouveaux.get(k, ancien.get(k)) for k in cles]) if cles else np.zeros((0, 384), np.float16)
        tmp = cible.with_name(cible.stem + ".tmp.npz")  # écriture puis remplacement : jamais de fichier à moitié écrit
        np.savez(tmp, rangs=np.array([m["rang"] for m in garde]), cles=np.array(cles), vecteurs=vecteurs)
        os.replace(tmp, cible)
        calcules += len(a_faire)
        ecoule = time.time() - debut
        print(f"[{n}/{len(docs)}] {doc} : {len(a_faire)} vecteurs ({calcules} au total, {calcules / max(ecoule, 1):.1f}/s)", flush=True)

    print(f"Terminé : {calcules} vecteurs calculés en {time.time() - debut:.0f} s.")
    if incomplets:
        print(f"Contextes incomplets, documents sautés ({len(incomplets)}) : {', '.join(incomplets)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
