"""
RAG de Cultisia, étape 7 : chargement des documents et morceaux vectorisés dans ia.savoir_documents / ia.savoir_morceaux.

Passe par l'API REST de Supabase avec la clé de service (jamais affichée), donc fonctionne en local comme en ligne.
Un document déjà chargé avec la même empreinte de morceaux est sauté ; sinon ses morceaux sont remplacés.
Seuls les documents dont les vecteurs existent (vecteurs.py) sont chargés.

Usage :
  python charger.py <dossier du lot> --cible locale              (base Docker, clés lues par `supabase status`)
  python charger.py <dossier du lot> --cible en-ligne --oui      (URL et clé de service lues dans .env.local)
  [--ids DOC-00001,DOC-00002] [--selection <csv>]
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vecteurs import a_reprendre, empreinte, jsonl, morceaux_retenus, texte_a_vectoriser  # noqa: E402

DEPOT = Path(__file__).resolve().parents[2]
SELECTION = DEPOT.parent / "90_Ressources" / "Base de connaissances" / "selection_rag_2026-11-26.csv"
PAQUET = 150


def acces(cible: str) -> tuple[str, str]:
    if cible == "locale":
        sortie = subprocess.run("npx supabase status -o env", cwd=DEPOT, shell=True, capture_output=True, text=True).stdout
        env = dict(l.split("=", 1) for l in sortie.splitlines() if "=" in l)
        return env["API_URL"].strip('"'), env["SERVICE_ROLE_KEY"].strip('"')
    env = {}
    for l in (DEPOT / ".env.local").read_text(encoding="utf-8").splitlines():
        if "=" in l and not l.lstrip().startswith("#"):
            k, v = l.split("=", 1)
            env[k.strip()] = v.strip().strip('"')
    return env["NEXT_PUBLIC_SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"]


class Rest:
    def __init__(self, url: str, cle: str) -> None:
        self.url = url.rstrip("/") + "/rest/v1"
        self.s = requests.Session()
        # Le corpus vit dans le schéma `ia` (ia.savoir_documents, ia.savoir_morceaux, ia.chercher_savoir) :
        # Accept-Profile pour lire, Content-Profile pour écrire et appeler les fonctions. Le schéma doit être exposé par l'API.
        self.s.headers.update(
            {"apikey": cle, "Authorization": f"Bearer {cle}", "Content-Type": "application/json", "Accept-Profile": "ia", "Content-Profile": "ia"}
        )

    def appel(self, methode: str, chemin: str, **kw):
        for essai in range(4):
            r = self.s.request(methode, self.url + chemin, timeout=120, **kw)
            if r.status_code < 500:
                break
            time.sleep(2 ** essai)
        if r.status_code >= 300:
            raise RuntimeError(f"{methode} {chemin} : HTTP {r.status_code} {r.text[:300]}")
        return r.json() if r.text else None


def entier(v: str | None) -> int | None:
    try:
        return int(str(v).strip()[:4])
    except (TypeError, ValueError):
        return None


def vecteur_texte(v) -> str:
    return "[" + ",".join(f"{float(x):.5f}" for x in v) + "]"


def main() -> int:
    import numpy as np

    p = argparse.ArgumentParser()
    p.add_argument("lot", type=Path)
    p.add_argument("--cible", choices=["locale", "en-ligne"], required=True)
    p.add_argument("--oui", action="store_true", help="obligatoire pour la base en ligne")
    p.add_argument("--ids")
    p.add_argument("--selection", type=Path, default=SELECTION)
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if a.cible == "en-ligne" and not a.oui:
        sys.exit("Base en ligne : ajouter --oui (feu vert de Remyaga obtenu).")

    with a.selection.open(encoding="utf-8-sig") as f:
        selection = {l["id"]: l for l in csv.DictReader(f, delimiter=";")}
    api = Rest(*acces(a.cible))
    deja = {d["id"]: d["empreinte"] for d in api.appel("GET", "/savoir_documents?select=id,empreinte&limit=10000")}

    ids = set(a.ids.split(",")) if a.ids else None
    ecartes = a_reprendre(a.lot)
    fichiers = sorted(f for f in (a.lot / "vecteurs").glob("DOC-*.npz") if (not ids or f.stem in ids) and f.stem not in ecartes)
    print(f"Documents mis de côté (a_reprendre.csv) : {len(ecartes)}")
    charges = sautes = morceaux_total = 0
    debut = time.time()
    for n, fichier in enumerate(fichiers, 1):
        doc = fichier.stem
        garde = morceaux_retenus(a.lot, doc)
        z = np.load(fichier)
        if garde is None:
            print(f"{doc} : contextes incomplets, sauté")
            continue
        cles = [empreinte(texte_a_vectoriser(m["contexte"], m["texte"])) for m in garde]
        if cles != z["cles"].tolist():
            print(f"{doc} : vecteurs périmés (relancer vecteurs.py), sauté")
            continue
        signature = hashlib.sha1("".join(cles).encode()).hexdigest()[:16]
        if deja.get(doc) == signature:
            sautes += 1
            continue

        s = selection.get(doc, {})
        fiche = (jsonl(a.lot / "morceaux" / f"{doc}.jsonl")[:1] or [{}])[0].get("fiche", {})
        document = {
            "id": doc,
            "titre": s.get("titre") or fiche.get("titre") or doc,
            "auteurs": s.get("auteurs") or fiche.get("auteurs") or None,
            "annee": entier(s.get("annee") or fiche.get("annee")),
            "domaine": s.get("domaine") or fiche.get("domaine"),
            "sous_domaine": s.get("sous_domaine") or fiche.get("sous_domaine"),
            "type": s.get("type") or fiche.get("type"),
            "langue": s.get("langue") or fiche.get("langue"),
            "contexte_geo": s.get("contexte_geo") or fiche.get("contexte_geo"),
            "pertinence": entier(s.get("pertinence") or fiche.get("pertinence")),
            "droits": s.get("droits") or None,
            "sha256": s.get("sha256") or None,
            "nb_morceaux": len(garde),
            "empreinte": None,  # posée en dernier : un chargement interrompu sera refait
        }
        api.appel("POST", "/savoir_documents?on_conflict=id", data=json.dumps(document),
                  headers={"Prefer": "resolution=merge-duplicates,return=minimal"})
        api.appel("DELETE", f"/savoir_morceaux?doc_id=eq.{doc}", headers={"Prefer": "return=minimal"})
        lignes = [
            {
                "doc_id": doc,
                "rang": m["rang"],
                "section": " > ".join(m.get("section") or []) or None,
                "pages": m.get("pages") or None,
                "contexte": m["contexte"],
                "texte": m["texte"],
                "embedding": vecteur_texte(v),
            }
            for m, v in zip(garde, z["vecteurs"])
        ]
        for i in range(0, len(lignes), PAQUET):
            api.appel("POST", "/savoir_morceaux", data=json.dumps(lignes[i : i + PAQUET], ensure_ascii=False),
                      headers={"Prefer": "return=minimal"})
        api.appel("PATCH", f"/savoir_documents?id=eq.{doc}", data=json.dumps({"empreinte": signature}),
                  headers={"Prefer": "return=minimal"})
        charges += 1
        morceaux_total += len(lignes)
        print(f"[{n}/{len(fichiers)}] {doc} : {len(lignes)} morceaux ({time.time() - debut:.0f} s)", flush=True)

    if charges:
        n = api.appel("POST", "/rpc/rafraichir_savoir_lexemes", data="{}")
        print(f"Fréquences des mots recalculées ({n} mots).")
    print(f"Terminé : {charges} documents chargés ({morceaux_total} morceaux), {sautes} inchangés.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
