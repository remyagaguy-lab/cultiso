"""
RAG de Cultisia, étapes 2 à 4 : conversion, contrôle qualité, découpage.

Lit la sélection (`selection_rag_*.csv`) et, pour chaque document :
  - PDF dont presque toutes les pages contiennent du texte : voie RAPIDE (pymupdf4llm sans OCR, environ 1 s par page) ;
  - PDF scanné, Word, PowerPoint, ou PDF dont la voie rapide donne un texte de mauvaise qualité :
    voie DOCLING (OCR français des pages scannées, tableaux ; environ 6 s par page sur processeur).
Puis nettoie, découpe avec le HybridChunker de Docling (tokenizer du modèle de vecteurs) et écrit :
  <sortie>/markdown/DOC-xxxxx.md      texte complet relisible
  <sortie>/morceaux/DOC-xxxxx.jsonl   un morceau par ligne, avec sa fiche
et un rapport <sortie>/rapport.csv (voie, pages, durée, morceaux, qualité, alertes, erreur).

Contrôle qualité : part des mots connus d'un dictionnaire français (et anglais) avec `wordfreq`.
Sous 0,70 le document est marqué `illisible` et aucun morceau n'est écrit (notes manuscrites, OCR raté).

Relance : un document déjà traité sans erreur avec la même empreinte sha256 est sauté.
Voir 2_Pilotage/03_Produit-et-technologie/RAG-CULTISIA.md.

Usage :
  python convertir.py --selection <csv> --bibliotheque <dossier Classée> --sortie <dossier>
                      [--ids DOC-00001,DOC-00002] [--debut N] [--limite N] [--voie auto|docling]
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
import unicodedata
from collections import Counter
from io import BytesIO
from pathlib import Path

MODELE_VECTEURS = "intfloat/multilingual-e5-small"
JETONS_MAX = 380  # e5 tronque à 512 ; marge pour le titre du document ajouté en tête et le préfixe « passage: »
SEUIL_TEXTE_PAGE = 150  # caractères : en dessous, la page est considérée comme scannée
PART_PAGES_TEXTE = 0.9  # voie rapide si au moins 90 % des pages ont du texte
SEUIL_QUALITE = 0.70  # part de mots connus en dessous de laquelle le texte est jugé illisible
DELAI_DOCLING_S = 1200  # un document Docling plus long est interrompu (évite les blocages)
TITRES_A_ECARTER = re.compile(
    r"^(bibliographie|r[ée]f[ée]rences( bibliographiques)?|sommaire|table des mati[èe]res|liste des (figures|tableaux|abr[ée]viations|sigles)|remerciements|annexes?)\b",
    re.IGNORECASE,
)
CHAMPS_FICHE = ["id", "titre", "auteurs", "annee", "domaine", "sous_domaine", "type", "langue", "contexte_geo", "pertinence", "decision_finale"]


# ---------- sélection ----------

def lire_selection(chemin: Path, ids: set[str] | None, debut: int, limite: int | None, tranche: tuple[int, int] | None) -> list[dict]:
    with chemin.open(encoding="utf-8-sig") as f:
        lignes = [l for l in csv.DictReader(f, delimiter=";") if not ids or l["id"] in ids]
    if tranche:  # un document sur n, en alternance : chaque tranche reçoit un mélange de petits et de gros documents
        k, n = tranche
        lignes = [l for i, l in enumerate(lignes) if i % n == k - 1]
    lignes = lignes[debut:]
    return lignes[:limite] if limite else lignes


def lire_tranche(valeur: str | None) -> tuple[int, int] | None:
    if not valeur:
        return None
    k, n = (int(x) for x in valeur.split("/"))
    if not 1 <= k <= n:
        raise SystemExit("--tranche attend k/n avec 1 <= k <= n, par exemple 2/3")
    return k, n


# ---------- qualité ----------

def qualite_texte(texte: str) -> float:
    """Part des mots de 3 lettres ou plus connus en français (ou en anglais). Bas = OCR raté, manuscrit, texte brouillé."""
    from wordfreq import zipf_frequency

    mots = [m.lower() for m in re.findall(r"[A-Za-zÀ-ÿœŒ]{3,}", texte)]
    if not mots:
        return 0.0
    echantillon = mots[:: max(1, len(mots) // 4000)]  # 4 000 mots suffisent
    connus = sum(1 for m in echantillon if zipf_frequency(m, "fr") > 0 or zipf_frequency(m, "en") > 0)
    return round(connus / len(echantillon), 3)


def lignes_repetees(texte: str) -> set[str]:
    """Lignes courtes répétées au moins 3 fois : en-têtes et pieds de page."""
    compte = Counter(l.strip() for l in texte.splitlines() if 0 < len(l.strip()) < 80)
    return {l for l, n in compte.items() if n >= 3 and not l.startswith("|")}


def nettoyer(texte: str, repetees: set[str]) -> str:
    lignes = []
    for l in texte.splitlines():
        s = l.strip()
        if s in repetees or re.fullmatch(r"(page\s*)?\d{1,4}(\s*/\s*\d{1,4})?", s, re.IGNORECASE):
            continue
        lignes.append(l)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(lignes)).strip()


def cle(texte: str) -> str:
    t = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", t)


# ---------- outils (chargés une fois) ----------

class Outils:
    def __init__(self, delai_s: int = DELAI_DOCLING_S) -> None:
        from docling.chunking import HybridChunker
        from docling.datamodel.base_models import InputFormat
        from docling.datamodel.pipeline_options import PdfPipelineOptions
        from docling.document_converter import DocumentConverter, PdfFormatOption
        from docling_core.transforms.chunker.tokenizer.huggingface import HuggingFaceTokenizer
        from transformers import AutoTokenizer

        options = PdfPipelineOptions()
        options.do_ocr = True  # OCR seulement sur les zones sans texte
        options.do_table_structure = True
        options.document_timeout = delai_s
        self.docling = DocumentConverter(format_options={InputFormat.PDF: PdfFormatOption(pipeline_options=options)})
        self.tok = HuggingFaceTokenizer(tokenizer=AutoTokenizer.from_pretrained(MODELE_VECTEURS), max_tokens=JETONS_MAX)
        self.chunker = HybridChunker(tokenizer=self.tok, merge_peers=True)


# ---------- conversion ----------

def sonder_pdf(chemin: Path) -> tuple[int, float]:
    """Nombre de pages et part des pages qui contiennent du texte."""
    import pymupdf

    with pymupdf.open(chemin) as d:
        n = d.page_count
        avec_texte = sum(1 for p in d if len(p.get_text().strip()) >= SEUIL_TEXTE_PAGE)
    return n, (avec_texte / n if n else 0.0)


def voie_rapide(chemin: Path, outils: Outils, doc_id: str):
    """pymupdf4llm -> Markdown par page -> DoclingDocument (pour le découpage). Renvoie (dl, pages_md)."""
    import pymupdf4llm
    from docling.datamodel.base_models import DocumentStream

    # use_ocr=False : sinon pymupdf4llm relance un OCR sur les images des pages (6 fois plus lent, sans gain ici)
    pages = pymupdf4llm.to_markdown(str(chemin), page_chunks=True, show_progress=False, use_ocr=False)
    pages_md = [(p.get("metadata", {}).get("page", i + 1), p.get("text", "")) for i, p in enumerate(pages)]
    markdown = "\n\n".join(t for _, t in pages_md)
    flux = DocumentStream(name=f"{doc_id}.md", stream=BytesIO(markdown.encode("utf-8")))
    return outils.docling.convert(flux).document, pages_md


def pages_du_morceau(ch, corps: str, pages_md: list[tuple[int, str]] | None) -> list[int]:
    pages = sorted({p.page_no for it in ch.meta.doc_items for p in (it.prov or [])})
    if pages or not pages_md:
        return pages
    debut = cle(corps)[:60]
    return [n for n, t in pages_md if debut and debut in cle(t)][:1]


def traiter(doc: dict, bibliotheque: Path, sortie: Path, outils: Outils, voie_forcee: str) -> dict:
    chemin = bibliotheque / doc["chemin_reel"]
    ligne = {"id": doc["id"], "fichier": doc["chemin_reel"], "format": chemin.suffix.lower()}
    depart = time.time()
    pages_md = None
    voie = "docling"
    if ligne["format"] == ".pdf":
        nb_pages, part_texte = sonder_pdf(chemin)
        ligne["pages"] = nb_pages
        ligne["part_pages_texte"] = round(part_texte, 2)
        if voie_forcee == "auto" and part_texte >= PART_PAGES_TEXTE:
            voie = "rapide"
    if voie == "rapide":
        dl, pages_md = voie_rapide(chemin, outils, doc["id"])
        if qualite_texte(dl.export_to_markdown()) < SEUIL_QUALITE:  # couche texte cassée : on refait avec OCR
            voie, pages_md = "docling_secours", None
    if voie != "rapide":
        dl = outils.docling.convert(str(chemin)).document
        if not ligne.get("pages"):
            ligne["pages"] = len(dl.pages) if dl.pages else ""
    ligne["voie"] = voie

    markdown = dl.export_to_markdown()
    repetees = lignes_repetees(markdown)
    markdown_propre = nettoyer(markdown, repetees)
    qualite = qualite_texte(markdown_propre)
    (sortie / "markdown" / f"{doc['id']}.md").write_text(markdown_propre, encoding="utf-8")

    fiche = {k: doc.get(k, "") for k in CHAMPS_FICHE}
    morceaux, ecartes = [], 0
    if qualite >= SEUIL_QUALITE:
        for ch in outils.chunker.chunk(dl_doc=dl):
            titres = list(ch.meta.headings or [])
            if titres and TITRES_A_ECARTER.match(titres[-1].strip()):
                ecartes += 1
                continue
            corps = nettoyer(ch.text, repetees)
            if len(corps) < 80:  # légendes isolées, numéros, fragments
                ecartes += 1
                continue
            texte = " > ".join([doc["titre"]] + titres) + "\n\n" + corps
            morceaux.append({
                "doc_id": doc["id"], "rang": len(morceaux), "section": titres,
                "pages": pages_du_morceau(ch, corps, pages_md),
                "texte": texte, "jetons": outils.tok.count_tokens(f"passage: {texte}"), "fiche": fiche,
            })
    with (sortie / "morceaux" / f"{doc['id']}.jsonl").open("w", encoding="utf-8") as f:
        for m in morceaux:
            f.write(json.dumps(m, ensure_ascii=False) + "\n")

    jetons = [m["jetons"] for m in morceaux]
    alertes = []
    if qualite < SEUIL_QUALITE:
        alertes.append("illisible")
    elif not morceaux:
        alertes.append("aucun_morceau")
    if jetons and max(jetons) > 512:
        alertes.append("morceau_trop_long")
    if ligne.get("pages") and len(markdown_propre) / max(int(ligne["pages"]), 1) < 300:
        alertes.append("peu_de_texte_par_page")
    ligne.update({
        "duree_s": round(time.time() - depart, 1), "caracteres": len(markdown_propre), "morceaux": len(morceaux),
        "morceaux_ecartes": ecartes, "jetons_moyen": round(sum(jetons) / len(jetons)) if jetons else 0,
        "jetons_max": max(jetons) if jetons else 0, "qualite": qualite,
        "lignes_repetees_retirees": len(repetees), "sha256": doc["sha256"], "alertes": " ".join(alertes),
    })
    return ligne


# ---------- rapport ----------

def ecrire_rapport(chemin: Path, lignes: dict[str, dict]) -> None:
    champs = ["id", "voie", "format", "pages", "part_pages_texte", "duree_s", "caracteres", "morceaux", "morceaux_ecartes",
              "jetons_moyen", "jetons_max", "qualite", "lignes_repetees_retirees", "alertes", "erreur", "fichier", "sha256"]
    with chemin.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=champs, delimiter=";", extrasaction="ignore")
        w.writeheader()
        w.writerows(lignes.values())


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--selection", type=Path, required=True)
    p.add_argument("--bibliotheque", type=Path, required=True)
    p.add_argument("--sortie", type=Path, required=True)
    p.add_argument("--ids")
    p.add_argument("--debut", type=int, default=0, help="commencer au N-ième document de la sélection (0 = premier)")
    p.add_argument("--limite", type=int)
    p.add_argument("--voie", choices=["auto", "docling"], default="auto")
    p.add_argument("--tranche", help="k/n : ne traiter qu'une tranche sur n, pour lancer n processus en parallèle")
    p.add_argument("--delai", type=int, default=DELAI_DOCLING_S, help="secondes par document Docling avant interruption (reprise des documents tronqués : 14400)")
    p.add_argument("--fusionner", action="store_true", help="fusionner rapport.csv et rapport_*.csv en un seul rapport.csv, puis s'arrêter")
    a = p.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    for d in ("markdown", "morceaux"):
        (a.sortie / d).mkdir(parents=True, exist_ok=True)
    tranche = lire_tranche(a.tranche)
    # Chaque processus parallèle écrit son propre rapport (pas d'écriture concurrente sur le même fichier).
    rapport = a.sortie / (f"rapport_{tranche[0]}.csv" if tranche else "rapport.csv")
    tous: dict[str, dict] = {}  # ce qui est déjà fait, tous processus confondus
    for chemin in sorted(a.sortie.glob("rapport*.csv")):
        with chemin.open(encoding="utf-8-sig") as f:
            for l in csv.DictReader(f, delimiter=";"):
                if l["id"] not in tous or not l.get("erreur"):
                    tous[l["id"]] = l
    if a.fusionner:
        ecrire_rapport(a.sortie / "rapport.csv", dict(sorted(tous.items())))
        for chemin in a.sortie.glob("rapport_*.csv"):
            chemin.rename(chemin.with_suffix(".fusionne"))
        print(f"Rapport fusionné : {a.sortie / 'rapport.csv'} ({len(tous)} documents)")
        return 0
    lignes: dict[str, dict] = {}
    if rapport.exists():
        with rapport.open(encoding="utf-8-sig") as f:
            lignes = {l["id"]: l for l in csv.DictReader(f, delimiter=";")}

    docs = lire_selection(a.selection, set(a.ids.split(",")) if a.ids else None, a.debut, a.limite, tranche)
    outils = Outils(a.delai)
    for n, doc in enumerate(docs, 1):
        deja = tous.get(doc["id"])
        if deja and not deja.get("erreur") and deja.get("sha256") == doc["sha256"]:
            continue
        print(f"[{n}/{len(docs)}] {doc['id']} {doc['chemin_reel']}", flush=True)
        try:
            lignes[doc["id"]] = traiter(doc, a.bibliotheque, a.sortie, outils, a.voie)
            print(f"   ok : {lignes[doc['id']]['voie']}, {lignes[doc['id']]['morceaux']} morceaux, {lignes[doc['id']]['duree_s']} s {lignes[doc['id']]['alertes']}", flush=True)
        except Exception as e:  # un document en échec ne bloque pas les autres
            lignes[doc["id"]] = {"id": doc["id"], "fichier": doc["chemin_reel"], "sha256": doc["sha256"],
                                 "erreur": f"{type(e).__name__}: {e}"[:300]}
            print(f"   échec : {e}", flush=True)
        ecrire_rapport(rapport, lignes)  # après chaque document : rien n'est perdu en cas de coupure
    ecrire_rapport(rapport, lignes)
    print(f"Rapport : {rapport}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
