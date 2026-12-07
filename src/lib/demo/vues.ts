// Composition de l'Accueil selon les postes actifs de la personne et la taille de l'équipe
// (ROLES-ET-POSTES.md §4 bis.3 et §8, METRIQUES-ET-INDICATEURS.md §7.3). Une tuile appartient à un poste ;
// tant que ce poste n'est pas actif, la tuile suit la chaîne de repli ; la vue compte cinq tuiles au plus.
import { activitesVisibles, type Membre, type PosteId } from "./index";
import { attributionsDe, autresPersonnes, estActif, porteLePoste, posteEffectif, titulairesActifs } from "./equipe";

export type TuileId =
  | "decider"
  | "aujourdhui"
  | "sante"
  | "prochaine"
  | "argent"
  | "supervision"
  | "retards"
  | "avancement"
  | "stocks"
  | "saisie_equipe"
  | "encaisser"
  | "technique"
  | "sans_justificatif"
  | "comptes"
  | "credit"
  | "depense_calendrier";

export type VueAccueil = "exploitant" | "proprietaire" | "gerant" | "responsable" | "operateur" | "comptable" | "sans_acces" | "externe";

/** Densité d'une carte de santé : selon le niveau d'accompagnement, ou un seul chiffre clé quand un responsable la tient. */
export type DensiteCarte = "niveau" | "supervision" | "complet";

export interface CarteDemandee {
  activiteId: string;
  densite: DensiteCarte;
}

export interface Composition {
  vue: VueAccueil;
  tuiles: TuileId[];
  cartes: CarteDemandee[];
  /** Vrai s'il y a au moins une autre personne dans l'équipe (sinon, rien à superviser). */
  equipe: boolean;
  /** Postes réellement actifs de la personne, pour l'en-tête. */
  postes: PosteId[];
  /** Blocs à placer plus bas, sous les tuiles. */
  plusBas: ("frise" | "produits")[];
}

const MAX_TUILES = 5;
const PRIORITE: PosteId[] = ["dirigeant", "gerant", "responsable_activite", "administration", "commercial", "stock", "operateur"];

/** Densité de la carte d'une activité pour cette personne : si un responsable d'activité actif la tient (et que ce n'est pas elle), on ne garde que le feu et un chiffre clé. */
function densiteCarte(m: Membre, activiteId: string): DensiteCarte {
  const resp = titulairesActifs("responsable_activite", activiteId);
  if (resp.length > 0 && !resp.some((a) => a.membreId === m.id)) return "supervision";
  return resp.some((a) => a.membreId === m.id) ? "complet" : "niveau";
}

function cap(t: TuileId[]): TuileId[] {
  return Array.from(new Set(t)).slice(0, MAX_TUILES);
}

export function composerVue(m: Membre): Composition {
  const mes = attributionsDe(m.id).filter(estActif);
  const postes = Array.from(new Set(mes.map((a) => a.poste)));
  const equipe = autresPersonnes().length > 0;
  const base = { equipe, postes };

  if (m.role === "conseiller") return { ...base, vue: "externe", tuiles: [], cartes: [], plusBas: [] };
  if (postes.length === 0) return { ...base, vue: "sans_acces", tuiles: [], cartes: [], plusBas: [] };

  const principal = PRIORITE.find((p) => postes.includes(p)) as PosteId;
  const visibles = activitesVisibles(m).map((a) => a.id);

  if (principal === "dirigeant") {
    const cartes = visibles.map((id) => ({ activiteId: id, densite: densiteCarte(m, id) }));
    if (!equipe) {
      // Profil A : l'exploitant porte tous les postes, y compris l'opérateur. Rien à superviser.
      return { ...base, vue: "exploitant", tuiles: ["aujourdhui", "decider", "sante", "prochaine", "argent"], cartes, plusBas: ["frise", "produits"] };
    }
    // Il garde la supervision : l'exécution est partie chez les autres postes.
    return { ...base, vue: "proprietaire", tuiles: ["decider", "sante", "prochaine", "argent", "supervision"], cartes, plusBas: ["frise", "produits"] };
  }

  const tuiles: TuileId[] = [];
  if (postes.includes("gerant")) {
    tuiles.push("retards", "avancement");
    if (posteEffectif("stock") === "gerant") tuiles.push("stocks");
    tuiles.push("saisie_equipe");
    if (posteEffectif("commercial") === "gerant") tuiles.push("encaisser");
  }
  if (postes.includes("responsable_activite")) tuiles.push("aujourdhui", "technique", "stocks");
  if (postes.includes("administration")) tuiles.push("sans_justificatif", "comptes", "encaisser", "credit", "depense_calendrier");
  if (postes.includes("commercial")) tuiles.push("aujourdhui", "encaisser");
  if (postes.includes("stock")) tuiles.push("aujourdhui", "stocks");
  if (postes.includes("operateur")) tuiles.push("aujourdhui");

  const vue: VueAccueil =
    principal === "gerant" ? "gerant" : principal === "responsable_activite" ? "responsable" : principal === "administration" ? "comptable" : "operateur";
  const cartes =
    vue === "gerant" ? visibles.map((id) => ({ activiteId: id, densite: densiteCarte(m, id) }))
    : vue === "responsable" ? visibles.map((id) => ({ activiteId: id, densite: "complet" as const }))
    : [];
  // La saisie de l'équipe n'existe que s'il y a quelqu'un d'autre à qui la demander.
  const final = cap(tuiles).filter((t) => t !== "saisie_equipe" || equipe);
  return { ...base, vue, tuiles: final, cartes, plusBas: vue === "gerant" ? ["frise"] : [] };
}

/** L'activité d'un responsable : celles de ses attributions, pour l'en-tête et les cartes. */
export function activitesDuResponsable(m: Membre): string[] {
  return attributionsDe(m.id)
    .filter((a) => estActif(a) && a.poste === "responsable_activite")
    .flatMap((a) => (a.activites === "toutes" ? [] : a.activites));
}

/** Vrai si cette personne porte la tuile « stocks » (par son poste ou par repli). */
export function porteLesStocks(m: Membre, activiteId?: string): boolean {
  return porteLePoste(m.id, "stock", activiteId);
}
