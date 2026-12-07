"""
RAG de Cultisia : audit des étapes 1 à 5 (sélection, conversion, découpage, contextes), sans rien modifier.

Contrôle tout le corpus sur le disque et n'affiche qu'un résumé chiffré + la liste des anomalies :
  - sélection : chaque document du CSV a un rapport, un Markdown, un fichier de morceaux ;
  - conversion : voie, erreurs, illisibles, qualité, pages sans texte ;
  - découpage : morceaux vides, trop longs (jetons), en double, rangs non continus, fiche absente ;
  - contextes : couverture, longueur, ouvertures interdites, recopie, doublons dans un document,
    part de hors_sujet / illisible, contextes qui ne partagent aucun mot avec leur morceau (décalage possible).
Écrit aussi <lot>/AUDIT.md et un échantillon à relire <lot>/AUDIT-echantillon.txt.

Usage : python auditer.py <dossier du lot> --selection <csv> [--graine 7] [--echantillon 15]
"""
from __future__ import annotations

import argparse
import csv
import json
import random
import re
import statistics as st
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verifier_contextes import OUVERTURES_INTERDITES, recouvrement  # noqa: E402

JETONS_LIMITE = 512


def jsonl(chemin: Path) -> list[dict]:
    if not chemin.exists():
        return []
    return [json.loads(l) for l in chemin.read_text(encoding="utf-8-sig").splitlines() if l.strip()]


def mots(t: str) -> set[str]:
    t = unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode()
    return {m[:6] for m in re.findall(r"[a-z]{5,}", t)}


def lire_rapports(lot: Path) -> dict[str, dict]:
    """Dernière ligne connue par document, tous rapports confondus (la fusion n'a pas toujours été faite)."""
    lignes: dict[str, dict] = {}
    for f in sorted(lot.glob("rapport*.csv")):
        with f.open(encoding="utf-8-sig") as h:
            for l in csv.DictReader(h, delimiter=";"):
                ancien = lignes.get(l["id"])
                # une ligne sans erreur l'emporte sur une ligne en erreur
                if ancien is None or (ancien.get("erreur") and not l.get("erreur")) or not l.get("erreur"):
                    lignes[l["id"]] = l
    return lignes


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("lot", type=Path)
    p.add_argument("--selection", type=Path, required=True)
    p.add_argument("--graine", type=int, default=7)
    p.add_argument("--echantillon", type=int, default=15)
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    with a.selection.open(encoding="utf-8-sig") as f:
        selection = {l["id"]: l for l in csv.DictReader(f, delimiter=";")}
    rapports = lire_rapports(a.lot)
    sortie: list[str] = []
    anomalies: dict[str, list[str]] = defaultdict(list)

    def dire(t: str = "") -> None:
        sortie.append(t)

    # ---------- 1. sélection et conversion ----------
    ids = sorted(selection)
    sans_rapport = [i for i in ids if i not in rapports]
    hors_selection = sorted(set(rapports) - set(selection))
    erreurs = {i: r for i, r in rapports.items() if r.get("erreur")}
    voies = Counter(r.get("voie") or "?" for r in rapports.values() if not r.get("erreur"))
    alertes = Counter()
    for r in rapports.values():
        for al in filter(None, (r.get("alertes") or "").split(",")):
            alertes[al.strip()] += 1
    qualites = [float(r["qualite"]) for r in rapports.values() if r.get("qualite") not in (None, "")]
    pages = sum(int(float(r["pages"])) for r in rapports.values() if r.get("pages"))
    duree = sum(float(r["duree_s"]) for r in rapports.values() if r.get("duree_s"))

    dire("## 1. Sélection et conversion")
    dire(f"- Documents sélectionnés : {len(ids)} ; avec un rapport : {len(ids) - len(sans_rapport)} ; sans rapport : {len(sans_rapport)}")
    if hors_selection:
        dire(f"- Rapports hors sélection : {len(hors_selection)} ({', '.join(hors_selection[:10])})")
    dire(f"- Voies : {dict(voies)} ; pages : {pages} ; durée de calcul cumulée : {duree / 3600:.1f} h")
    dire(f"- En erreur : {len(erreurs)}")
    for i, r in sorted(erreurs.items()):
        dire(f"  - {i} ({Path(r.get('fichier') or '').suffix}) : {(r.get('erreur') or '')[:120]}")
    dire(f"- Alertes : {dict(alertes)}")
    if qualites:
        dire(f"- Qualité du texte (part de mots connus) : min {min(qualites):.2f}, médiane {st.median(qualites):.2f}")

    # ---------- 2. découpage ----------
    n_morceaux, jetons, vides, trop_longs, doublons, sans_fiche, rangs_casses, sans_md = 0, [], 0, 0, 0, 0, 0, 0
    docs_sans_morceau, incoherents = [], []
    morceaux_par_doc: dict[str, list[dict]] = {}
    for i in ids:
        m = jsonl(a.lot / "morceaux" / f"{i}.jsonl")
        morceaux_par_doc[i] = m
        r = rapports.get(i, {})
        if not (a.lot / "markdown" / f"{i}.md").exists() and not r.get("erreur"):
            sans_md += 1
            anomalies[i].append("pas de Markdown")
        if not m:
            docs_sans_morceau.append(i)
            continue
        if r.get("morceaux") and int(float(r["morceaux"])) != len(m):
            incoherents.append(i)
            anomalies[i].append(f"rapport {r['morceaux']} morceaux, fichier {len(m)}")
        if [x["rang"] for x in m] != list(range(len(m))):
            rangs_casses += 1
            anomalies[i].append("rangs non continus")
        vus = set()
        for x in m:
            n_morceaux += 1
            t = (x.get("texte") or "").strip()
            corps = re.sub(r"^[^\n]*>[^\n]*\n+", "", t).strip()
            if len(corps) < 20:
                vides += 1
            j = x.get("jetons")
            if isinstance(j, (int, float)):
                jetons.append(j)
                if j > JETONS_LIMITE:
                    trop_longs += 1
                    anomalies[i].append(f"rang {x['rang']} : {j} jetons")
            cle = " ".join(corps.split())
            if cle and cle in vus:
                doublons += 1
            vus.add(cle)
            if not x.get("fiche"):
                sans_fiche += 1
    raisons_vides = Counter()
    for i in docs_sans_morceau:
        r = rapports.get(i, {})
        raisons_vides["erreur" if r.get("erreur") else ("illisible" if "illisible" in (r.get("alertes") or "") else "autre")] += 1

    dire()
    dire("## 2. Découpage")
    dire(f"- Morceaux : {n_morceaux} dans {len(ids) - len(docs_sans_morceau)} documents ; documents sans morceau : {len(docs_sans_morceau)} {dict(raisons_vides)}")
    if jetons:
        jetons.sort()
        dire(f"- Jetons par morceau : médiane {st.median(jetons):.0f}, 95 % sous {jetons[int(len(jetons) * .95)]:.0f}, max {jetons[-1]:.0f} (limite du modèle {JETONS_LIMITE}) ; au-delà : {trop_longs}")
    dire(f"- Morceaux presque vides (< 20 caractères hors titre) : {vides} ; en double dans un même document : {doublons} ; sans fiche : {sans_fiche}")
    dire(f"- Documents aux rangs non continus : {rangs_casses} ; nombre de morceaux différent du rapport : {len(incoherents)} ; sans Markdown : {sans_md}")
    autres = [i for i in docs_sans_morceau if not rapports.get(i, {}).get("erreur") and "illisible" not in (rapports.get(i, {}).get("alertes") or "")]
    if autres:
        dire(f"- Sans morceau, sans erreur ni « illisible » (à vérifier) : {', '.join(autres)}")

    # ---------- 3. contextes ----------
    couverts, manquants, longueurs = 0, [], []
    pb = Counter()
    hs_par_doc, paires = {}, []
    for i, m in morceaux_par_doc.items():
        if not m:
            continue
        c = jsonl(a.lot / "contextes" / f"{i}.jsonl")
        if len(c) < len(m):
            manquants.append(f"{i} ({len(c)}/{len(m)})")
            continue
        couverts += 1
        par_rang = {x["rang"]: x for x in c}
        textes = Counter(x["contexte"].strip() for x in c if not (x.get("hors_sujet") or x.get("illisible")))
        hs = 0
        for x in m:
            ctx = par_rang.get(x["rang"])
            if ctx is None or ctx.get("doc_id", i) != i:
                pb["rang absent ou mauvais document"] += 1
                anomalies[i].append(f"rang {x['rang']} : contexte absent")
                continue
            t = ctx["contexte"].strip()
            n = len(t.split())
            longueurs.append(n)
            marque = ctx.get("hors_sujet") or ctx.get("illisible")
            hs += bool(marque)
            if OUVERTURES_INTERDITES.match(t):
                pb["ouverture interdite"] += 1
            if (n < 20 and not marque) or n < 5 or n > 120:
                pb["longueur hors limites"] += 1
            if recouvrement(t, x["texte"]) > 0.3:
                pb["recopie du morceau"] += 1
            if not marque and textes[t] > 1:
                pb["identique à un autre contexte du document"] += 1
            # décalage : le contexte ne partage aucun mot (5 lettres et plus) avec son morceau, ni avec le titre
            if not marque and len(mots(x["texte"])) > 15:
                commun = mots(t) & (mots(x["texte"]) | mots(selection[i].get("titre", "")))
                if len(commun) == 0:
                    pb["aucun mot commun avec le morceau (décalage ?)"] += 1
                    anomalies[i].append(f"rang {x['rang']} : contexte sans lien apparent")
            paires.append((i, x["rang"], t, x["texte"], bool(marque)))
        hs_par_doc[i] = hs / len(m)

    dire()
    dire("## 3. Contextes")
    dire(f"- Documents complets : {couverts} ; incomplets : {len(manquants)} {', '.join(manquants)}")
    if longueurs:
        dire(f"- Longueur : médiane {st.median(longueurs):.0f} mots (min {min(longueurs)}, max {max(longueurs)})")
    total_hs = sum(1 for p_ in paires if p_[4])
    dire(f"- Marqués hors_sujet ou illisible : {total_hs} ({total_hs / max(len(paires), 1):.1%})")
    forts = sorted(((v, k) for k, v in hs_par_doc.items() if v > 0.4), reverse=True)
    if forts:
        dire(f"- Documents à plus de 40 % hors_sujet/illisible (à regarder) : " + ", ".join(f"{k} {v:.0%}" for v, k in forts[:15]))
    dire(f"- Problèmes : {dict(pb) if pb else 'aucun'}")

    # ---------- anomalies ----------
    dire()
    dire("## 4. Anomalies par document")
    if not anomalies:
        dire("- aucune")
    for i, l in sorted(anomalies.items()):
        dire(f"- {i} : " + " ; ".join(l[:5]) + (f" ; … (+{len(l) - 5})" if len(l) > 5 else ""))

    rapport = "# Audit du corpus RAG\n\n" + "\n".join(sortie) + "\n"
    (a.lot / "AUDIT.md").write_text(rapport, encoding="utf-8")
    print(rapport)

    random.seed(a.graine)
    choix = random.sample([p_ for p_ in paires if not p_[4]], min(a.echantillon, len(paires)))
    ech = "\n\n".join(f"[{d} #{r}] {selection[d].get('titre', '')}\nCONTEXTE : {c}\nMORCEAU  : {' '.join(t.split())[:450]}" for d, r, c, t, _ in choix)
    (a.lot / "AUDIT-echantillon.txt").write_text(ech, encoding="utf-8")
    print(f"Échantillon de {len(choix)} paires : {a.lot / 'AUDIT-echantillon.txt'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
