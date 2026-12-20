// Rendu PDF du document exporté, avec pdfkit (JavaScript pur, polices de base : accents français pris en charge).
// Mise en page simple et lisible : A4, titres, paragraphes, tableaux avec en-tête répété à chaque page, pied de page numéroté.
import PDFDocument from "pdfkit";
import { roles } from "@/design-system/jetons";
import type { Bloc, DocumentExport, SectionDocument } from "./types";

const SARCELLE = roles.light.primary; // document imprimé : thème Clair
const GRIS = "#5b5b5b";
const FILET = "#d9d9d9";
const MARGE = 50;

/** Police de base : on remplace ce qu'elle ne sait pas dessiner. */
const sur = (t: string): string => t.replace(/[  ]/g, " ").replace(/[→]/g, "->").replace(/[≥]/g, ">=").replace(/[≤]/g, "<=");

type Doc = InstanceType<typeof PDFDocument>;

function titre(doc: Doc, texte: string, taille: number, couleur = SARCELLE): void {
  doc.fillColor(couleur).font("Helvetica-Bold").fontSize(taille).text(sur(texte), MARGE, doc.y, { width: doc.page.width - 2 * MARGE }).moveDown(0.4);
  doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10);
}

function assurerPlace(doc: Doc, hauteur: number): void {
  if (doc.y + hauteur > doc.page.height - MARGE - 20) doc.addPage();
}

function tableau(doc: Doc, entetes: string[], lignes: string[][], gras: Set<number>, legende?: string): void {
  const largeurUtile = doc.page.width - 2 * MARGE;
  const n = entetes.length;
  const taille = n > 9 ? 6.5 : n > 6 ? 7.5 : 9;
  const rembourrage = 3;
  const toutes = [entetes, ...lignes];
  // Largeurs selon le contenu : chaque colonne a au moins la place de son mot le plus long (jamais de « FCF/A » coupé) et, si possible, celle de son contenu
  // sur une ligne ; ce qui reste est réparti au prorata, la première colonne (le libellé) en tête.
  const mesure = (police: string, texte: string) => doc.font(police).fontSize(taille).widthOfString(sur(texte));
  const naturelle = entetes.map((_, i) => Math.max(...toutes.map((l, k) => mesure(k === 0 ? "Helvetica-Bold" : "Helvetica", l[i] ?? ""))) + 2 * rembourrage + 1);
  const minimale = entetes.map(
    // Un libellé court (« mois 10 ») ne se coupe jamais : sa largeur naturelle sert de minimum jusqu'à 60 points.
    (_, i) =>
      Math.max(Math.max(...toutes.map((l) => Math.max(...sur(l[i] ?? "").split(/\s+/).map((mot) => mesure("Helvetica-Bold", mot))))), Math.min(naturelle[i] - 2 * rembourrage - 1, 60)) + 2 * rembourrage + 1,
  );
  let largeurs = naturelle.slice();
  const somme = (t: number[]) => t.reduce((s, x) => s + x, 0);
  if (somme(largeurs) > largeurUtile) {
    // Trop large : on rogne les colonnes au-dessus de leur minimum, au prorata de ce qu'elles peuvent céder.
    const aCeder = somme(largeurs) - largeurUtile;
    const cedable = largeurs.map((w, i) => Math.max(w - minimale[i], 0));
    const totalCedable = somme(cedable);
    largeurs = largeurs.map((w, i) => (totalCedable > 0 ? w - (cedable[i] / totalCedable) * Math.min(aCeder, totalCedable) : w));
    const reste = somme(largeurs);
    if (reste > largeurUtile) largeurs = largeurs.map((w) => (w / reste) * largeurUtile);
  } else {
    const poids = entetes.map((_, i) => (i === 0 ? 1.6 : 1));
    const totalPoids = somme(poids);
    const libre = largeurUtile - somme(largeurs);
    largeurs = largeurs.map((w, i) => w + (poids[i] / totalPoids) * libre);
  }
  const estNombre = (c: string) => /^(-|n\.d\.|[-\d  ,.]+( (FCFA|%|an\(s\)|kg|h))?)$/.test(c.trim());
  // Une colonne dont toutes les cellules sont des nombres (ou vides) est alignée à droite, son en-tête aussi.
  const colonneNumerique = entetes.map((_, i) => i > 0 && lignes.length > 0 && lignes.every((l) => (l[i] ?? "") === "" || estNombre(l[i])));
  const nombreAligne = (_c: string, i: number) => colonneNumerique[i];

  const hauteurLigne = (cellules: string[], police: string): number => {
    doc.font(police).fontSize(taille);
    return Math.max(...cellules.map((c, i) => doc.heightOfString(sur(c), { width: largeurs[i] - 2 * rembourrage }))) + 2 * rembourrage;
  };
  const dessiner = (cellules: string[], police: string, fond?: string): void => {
    const h = hauteurLigne(cellules, police);
    if (doc.y + h > doc.page.height - MARGE - 20) {
      doc.addPage();
      dessiner(entetes, "Helvetica-Bold", "#f3f7f6");
    }
    const y = doc.y;
    let x = MARGE;
    if (fond) doc.rect(MARGE, y, largeurUtile, h).fill(fond);
    doc.fillColor("#1b1b1b").font(police).fontSize(taille);
    cellules.forEach((c, i) => {
      doc.text(sur(c), x + rembourrage, y + rembourrage, { width: largeurs[i] - 2 * rembourrage, lineBreak: true, align: nombreAligne(c, i) ? "right" : "left" });
      x += largeurs[i];
    });
    doc.moveTo(MARGE, y + h).lineTo(MARGE + largeurUtile, y + h).strokeColor(FILET).lineWidth(0.5).stroke();
    doc.x = MARGE;
    doc.y = y + h;
  };

  if (legende) {
    assurerPlace(doc, 40);
    doc.fillColor("#1b1b1b").font("Helvetica-Bold").fontSize(9).text(sur(legende), MARGE, doc.y, { width: largeurUtile }).moveDown(0.2);
  }
  assurerPlace(doc, hauteurLigne(entetes, "Helvetica-Bold") + (lignes[0] ? hauteurLigne(lignes[0], "Helvetica") : 0));
  dessiner(entetes, "Helvetica-Bold", "#f3f7f6");
  lignes.forEach((l, i) => dessiner(l, gras.has(i) ? "Helvetica-Bold" : "Helvetica"));
  doc.moveDown(0.8);
  doc.x = MARGE;
  doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10);
}

function bloc(doc: Doc, b: Bloc): void {
  const largeur = doc.page.width - 2 * MARGE;
  doc.x = MARGE;
  switch (b.type) {
    case "paragraphe":
      doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10).text(sur(b.texte), MARGE, doc.y, { width: largeur, align: "left" }).moveDown(0.6);
      break;
    case "liste":
      for (const i of b.items) doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10).text(`- ${sur(i)}`, MARGE + 8, doc.y, { width: largeur - 8 }).moveDown(0.25);
      doc.moveDown(0.4);
      break;
    case "definitions":
      for (const l of b.lignes) {
        doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#1b1b1b").text(sur(l.terme), MARGE, doc.y, { width: largeur, continued: true });
        doc.font("Helvetica").text(`  ${sur(l.definition)}`, { width: largeur }).moveDown(0.3);
      }
      break;
    case "cle_valeur":
      tableau(doc, ["Rubrique", "Information"], b.lignes.map(([k, v]) => [k, v]), new Set());
      break;
    case "tableau":
      tableau(doc, b.entetes, b.lignes, new Set(b.gras ?? []), b.legende);
      break;
    case "alerte": {
      const etiquette = b.niveau === "bloquant" ? "Bloquant : " : b.niveau === "alerte" ? "Attention : " : "";
      doc.fillColor(b.niveau === "info" ? GRIS : "#9a3412").font("Helvetica-Oblique").fontSize(9.5).text(`${etiquette}${sur(b.texte)}`, MARGE, doc.y, { width: largeur }).moveDown(0.6);
      doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10);
      break;
    }
    case "case_a_cocher":
      for (const i of b.items) {
        doc.fillColor("#1b1b1b").font("Helvetica-Bold").fontSize(10).text(`${i.coche ? "[x]" : "[ ]"} ${sur(i.texte)}`, MARGE, doc.y, { width: largeur });
        if (i.detail) doc.fillColor(GRIS).font("Helvetica").fontSize(9).text(sur(i.detail), MARGE + 18, doc.y, { width: largeur - 18 });
        doc.moveDown(0.3);
      }
      doc.fillColor("#1b1b1b").font("Helvetica").fontSize(10).moveDown(0.3);
      break;
  }
}

function section(doc: Doc, s: SectionDocument, premiere: boolean): void {
  if (s.nouvellePage && !premiere) doc.addPage();
  else assurerPlace(doc, 80);
  titre(doc, `${s.numero ? `${s.numero}. ` : ""}${s.titre}`, 15);
  for (const b of s.blocs) bloc(doc, b);
  doc.moveDown(0.5);
}

/** Génère le PDF du document. */
export function rendrePdf(document: DocumentExport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: MARGE, bufferPages: true, info: { Title: sur(document.titre), Creator: "Cultiso" } });
    const morceaux: Buffer[] = [];
    doc.on("data", (m: Buffer) => morceaux.push(m));
    doc.on("end", () => resolve(Buffer.concat(morceaux)));
    doc.on("error", reject);

    // Page de titre
    doc.moveDown(6);
    titre(doc, document.titre, 24);
    doc.fillColor(GRIS).font("Helvetica").fontSize(12).text(sur(document.sousTitre), MARGE, doc.y, { width: doc.page.width - 2 * MARGE }).moveDown(2);
    tableau(doc, ["Rubrique", "Information"], document.pageDeTitre, new Set());

    document.sections.forEach((s, i) => section(doc, { ...s, nouvellePage: s.nouvellePage ?? i === 0 }, false));

    if (document.aCompleter.length > 0) {
      doc.addPage();
      titre(doc, "Ce qu'il reste à compléter", 15);
      bloc(doc, { type: "liste", items: document.aCompleter });
    }

    // Pied de page numéroté sur toutes les pages
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(pages.start + i);
      const basse = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.fillColor(GRIS).font("Helvetica").fontSize(8).text(`${sur(document.pied)}   |   page ${i + 1} sur ${pages.count}`, MARGE, doc.page.height - 32, { width: doc.page.width - 2 * MARGE, align: "center", lineBreak: false });
      doc.page.margins.bottom = basse;
    }
    doc.end();
  });
}
