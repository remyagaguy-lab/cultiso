"""
Archive l'ancien RAG (table cultisia_knowledge, base en ligne) avant sa suppression : une ligne JSON par morceau,
compressée en gzip, dans Cultiso/3_Execution/99_Archives/RAG_v1_cultisia_knowledge/.
Lecture seule sur la base. URL et clé de service lues dans .env.local (jamais affichées).

Usage : python archiver_ancien_rag.py
"""
from __future__ import annotations

import gzip
import json
import sys
from pathlib import Path

import requests

DEPOT = Path(__file__).resolve().parents[2]
SORTIE = DEPOT.parent / "99_Archives" / "RAG_v1_cultisia_knowledge" / "cultisia_knowledge_2026-12-07.jsonl.gz"
PAGE = 500


def main() -> int:
    env = {}
    for l in (DEPOT / ".env.local").read_text(encoding="utf-8").splitlines():
        if "=" in l and not l.lstrip().startswith("#"):
            k, v = l.split("=", 1)
            env[k.strip()] = v.strip().strip('"')
    url, cle = env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/"), env["SUPABASE_SERVICE_ROLE_KEY"]
    print("Base :", url.split("//")[1].split(".")[0])
    s = requests.Session()
    s.headers.update({"apikey": cle, "Authorization": f"Bearer {cle}"})
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    n, dernier = 0, None
    with gzip.open(SORTIE, "wt", encoding="utf-8") as f:
        while True:
            filtre = f"&id=gt.{dernier}" if dernier is not None else ""
            r = s.get(f"{url}/rest/v1/cultisia_knowledge?select=*&order=id.asc&limit={PAGE}{filtre}", timeout=120)
            r.raise_for_status()
            lignes = r.json()
            if not lignes:
                break
            for l in lignes:
                f.write(json.dumps(l, ensure_ascii=False) + "\n")
            n += len(lignes)
            dernier = lignes[-1]["id"]
    print(f"{n} lignes archivées dans {SORTIE} ({SORTIE.stat().st_size / 1e6:.1f} Mo)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
