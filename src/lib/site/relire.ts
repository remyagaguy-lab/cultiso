/** Relecture automatique : signale ce qui gêne un lecteur, selon les règles de marque. Elle conseille, elle ne bloque pas. */
import { plier } from "./recherche";
import { lireBlocs, texteNu, type Bloc, type Morceau } from "./texte";

export interface Conseil { cle: string; texte: string; extrait?: string }

const MOTS_DIFFICILES: [string, string][] = [
  ["intrants", "semences, engrais ou aliment"], ["tresorerie", "argent en caisse"], ["seuil de rentabilite", "prix minimum"], ["point mort", "prix minimum"], ["amortissement", "usure du matériel"],
  ["filiere", "activité"], ["fumure", "engrais conseillé"], ["itineraire technique", "étapes de la culture"], ["zootechnique", "suivi des bêtes"], ["optimiser", "améliorer"], ["valoriser", "mieux vendre, mieux utiliser"],
  ["previsionnel", "prévu"], ["hypothese", "chiffre de départ"], ["scenario", "année possible"], ["performant", "efficace"], ["solution innovante", "dis ce que ça fait"], ["cle en main", "prêt à l'emploi"], ["ecosysteme", "dis de qui tu parles"],
];
const PROMESSES = /\b(garanti[es]?|sans risque|à coup sûr|100 ?% sûr|gagne[rz]? à tous les coups|rendement assuré|crédit assuré)\b/i;
const PHRASE_LONGUE = 28;

const morceauxDe = (b: Bloc): Morceau[][] => {
  switch (b.t) {
    case "titre": case "para": case "citation": return [b.v];
    case "liste": return b.items.flatMap((x) => [x.v, ...(x.sous ? morceauxDe(x.sous) : [])]);
    case "encadre": case "deplier": return b.blocs.flatMap(morceauxDe);
    case "tableau": return [...b.tete, ...b.lignes.flat()];
    default: return [];
  }
};
const imagesDe = (b: Bloc): { alt: string }[] => (b.t === "image" ? [b] : b.t === "galerie" ? b.images : b.t === "encadre" || b.t === "deplier" ? b.blocs.flatMap(imagesDe) : []);
const court = (s: string) => (s.length > 90 ? `${s.slice(0, 88).trimEnd()}...` : s);

export function relire(titre: string, resume: string, contenu: string): Conseil[] {
  const blocs = lireBlocs(contenu);
  const textes = [titre, resume, ...blocs.flatMap(morceauxDe).map(texteNu)].filter(Boolean);
  const tout = textes.join("\n");
  const plat = plier(tout);
  const conseils: Conseil[] = [];
  for (const [mot, mieux] of MOTS_DIFFICILES) if (new RegExp(`\\b${mot}s?\\b`).test(plat)) conseils.push({ cle: `mot-${mot}`, texte: `Mot difficile. Écris plutôt : ${mieux}.`, extrait: mot });
  const longues = textes.flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter((p) => p.split(/\s+/).length > PHRASE_LONGUE);
  for (const p of longues.slice(0, 4)) conseils.push({ cle: `long-${p.slice(0, 40)}`, texte: `Phrase de ${p.split(/\s+/).length} mots. Coupe-la en deux.`, extrait: court(p) });
  const pave = blocs.find((b) => b.t === "para" && texteNu(b.v).split(/\s+/).length > 90);
  if (pave?.t === "para") conseils.push({ cle: "pave", texte: "Paragraphe trop long pour un téléphone. Sépare les idées.", extrait: court(texteNu(pave.v)) });
  if (/[—–]/.test(tout)) conseils.push({ cle: "tiret", texte: "Tiret long. Remplace-le par une virgule, un point ou deux-points." });
  if (/\p{Extended_Pictographic}/u.test(tout)) conseils.push({ cle: "emoji", texte: "Emoji. La marque n'en utilise pas." });
  const promesse = PROMESSES.exec(tout);
  if (promesse) conseils.push({ cle: "promesse", texte: "Promesse. Cultiso n'assure ni gain, ni rendement, ni crédit.", extrait: promesse[0] });
  const sans = blocs.flatMap(imagesDe).filter((i) => !i.alt.trim()).length;
  if (sans) conseils.push({ cle: "alt", texte: `${sans} photo${sans > 1 ? "s" : ""} sans description.` });
  if (/\d/.test(tout) && !/source/i.test(tout)) conseils.push({ cle: "source", texte: "Des chiffres, mais aucune source citée." });
  if (/\b(dose|traitement|vaccin|antibiotique|pesticide)/i.test(tout) && !/(expert|agronome|vétérinaire|conseiller|technicien)/i.test(tout)) conseils.push({ cle: "dose", texte: "Une dose ou un traitement sans renvoi à un professionnel. Ajoute-le." });
  return conseils;
}
