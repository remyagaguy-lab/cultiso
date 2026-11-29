// Explorateur de filières : lecture typée de explorateur.json (calculé par le vrai moteur Cultiplan sur les données de départ).
// Aucun calcul financier ici : on filtre, on compare, on signale les valeurs qui demandent vérification.
import donnees from "./donnees/explorateur.json";

export type SecteurFiliere = "vegetal" | "animal" | "halieutique" | "transformation";
export type RisqueFiliere = "faible" | "moyen" | "eleve";

export interface FicheFiliere {
  code: string;
  nom: string;
  secteur: SecteurFiliere;
  sous_secteur: string;
  taille: { valeur: number; unite: string };
  duree_cycle_jours: number;
  cycles_par_an: number;
  capital_minimum_fcfa: number;
  investissement_fcfa: number;
  besoin_fonds_roulement_fcfa: number;
  /** Rentabilité réaliste calculée par le moteur (0,89 = 89 %). Absente quand le moteur ne la calcule pas. */
  roi_realiste: number | null;
  /** Années pour récupérer l'investissement. 0 sans investissement ; absent quand il n'est jamais récupéré. */
  delai_retour_ans: number | null;
  resultat_an1: { pessimiste: number; realiste: number; optimiste: number };
  chiffre_affaires_an1: number;
  risque: RisqueFiliere;
  point_bas_caisse_fcfa: number;
  avertissements: string[];
  source: string;
  statut_donnees: string;
}

export interface Explorateur {
  meta: { genere_par: string; moteur: string; referentiel_version: string; avertissement: string };
  fiches: FicheFiliere[];
}

export const EXPLORATEUR = donnees as unknown as Explorateur;

export const LIBELLE_SECTEUR: Record<SecteurFiliere, string> = {
  vegetal: "Production végétale",
  animal: "Production animale",
  halieutique: "Production halieutique",
  transformation: "Transformation",
};

export const LIBELLE_RISQUE: Record<RisqueFiliere, string> = { faible: "Faible", moyen: "Moyen", eleve: "Élevé" };

export type FiltreSecteur = SecteurFiliere | "tous";

export function filtrerFilieres(fiches: readonly FicheFiliere[], secteur: FiltreSecteur): FicheFiliere[] {
  return secteur === "tous" ? [...fiches] : fiches.filter((f) => f.secteur === secteur);
}

/** Les types réellement présents, pour ne proposer que des filtres qui donnent un résultat. */
export function secteursPresents(fiches: readonly FicheFiliere[]): SecteurFiliere[] {
  const ordre: SecteurFiliere[] = ["vegetal", "animal", "halieutique", "transformation"];
  return ordre.filter((s) => fiches.some((f) => f.secteur === s));
}

export const MAX_COMPARAISON = 3;

/** Ajoute ou retire une filière de la comparaison (3 au plus). Retourne la même liste si la limite est atteinte. */
export function basculerComparaison(codes: readonly string[], code: string): string[] {
  if (codes.includes(code)) return codes.filter((c) => c !== code);
  if (codes.length >= MAX_COMPARAISON) return [...codes];
  return [...codes, code];
}

export function ficheParCode(code: string, fiches: readonly FicheFiliere[] = EXPLORATEUR.fiches): FicheFiliere | undefined {
  return fiches.find((f) => f.code === code);
}

/* ---------- Valeurs à vérifier ---------- */

export interface PointAVerifier {
  code: "deficitaire" | "roi_tres_eleve" | "scenarios_identiques" | "jamais_rentabilise" | "avertissement_moteur";
  message: string;
}

/** Au-dessus de ce niveau, une rentabilité demande une vérification des hypothèses (prix, rendement, charges). */
export const SEUIL_ROI_DOUTEUX = 2;

/** Signale, sans rien corriger, ce qui ne se lit pas comme une vraie référence. Les règles sont génériques, pas écrites pour une filière. */
export function pointsAVerifier(f: FicheFiliere): PointAVerifier[] {
  const points: PointAVerifier[] = [];
  const { pessimiste, realiste, optimiste } = f.resultat_an1;
  if (realiste < 0) {
    points.push({
      code: "deficitaire",
      message: "Le résultat de l'année 1 est négatif même dans le scénario réaliste. Une filière déficitaire dans un brouillon vient souvent d'un prix ou d'un rendement de départ à corriger : vérifie avant d'en tirer une conclusion.",
    });
  }
  if (f.roi_realiste !== null && f.roi_realiste > SEUIL_ROI_DOUTEUX) {
    points.push({
      code: "roi_tres_eleve",
      message: `Une rentabilité de ${Math.round(f.roi_realiste * 100)} % est exceptionnelle. À vérifier avant de s'y fier : le prix de vente, le rendement ou les charges du brouillon sont peut-être trop favorables.`,
    });
  }
  if (pessimiste === realiste && realiste === optimiste) {
    points.push({ code: "scenarios_identiques", message: "Les trois scénarios donnent le même résultat : l'incertitude sur le prix et le rendement n'est pas modélisée pour cette filière." });
  }
  if (f.delai_retour_ans === null && f.investissement_fcfa > 0) {
    points.push({ code: "jamais_rentabilise", message: "Le moteur ne trouve pas de date à laquelle l'investissement est récupéré." });
  }
  for (const a of f.avertissements) points.push({ code: "avertissement_moteur", message: a });
  return points;
}

/* ---------- Libellés de lecture ---------- */

export function libelleRoi(roi: number | null): string {
  return roi === null ? "non calculé" : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(roi * 100))} %`;
}

export function libelleDelai(f: FicheFiliere): string {
  if (f.investissement_fcfa === 0) return "Sans investissement";
  if (f.delai_retour_ans === null) return "Non récupéré";
  if (f.delai_retour_ans < 1) {
    const mois = Math.max(1, Math.round(f.delai_retour_ans * 12));
    return `environ ${mois} mois`;
  }
  const ans = Math.round(f.delai_retour_ans * 10) / 10;
  return `${String(ans).replace(".", ",")} an${ans >= 2 ? "s" : ""}`;
}

export function lienSimuler(code: string): string {
  return `/cultiplan?filiere=${encodeURIComponent(code)}`;
}
