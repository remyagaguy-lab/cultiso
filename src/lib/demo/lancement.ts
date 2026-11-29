// Assistant « Lancer » : vérifie les contrôles du moteur, décrit ce qui sera créé, construit l'activité et le cycle.
// Dans la démo, rien n'est écrit en base : le résultat est gardé sur l'appareil (voir src/lib/local/etat.ts).
// Aucun chiffre n'est calculé ici : budget et revenus viennent des lignes déjà calculées par le moteur.
import { EXPLORATEUR } from "./explorateur";
import type {
  Activite,
  ControleMoteur,
  Cycle,
  LigneCharge,
  LigneRevenu,
  PlanCalcule,
  PlanDemo,
  Site,
  Tache,
  TypeActivite,
} from "./types";

/* ---------- Étape 1 : contrôles ---------- */

/** Comment corriger les contrôles bloquants connus. Un contrôle inconnu renvoie vers Cultiplan sans inventer de conseil. */
const CORRECTIF_PAR_CODE: Record<string, string> = {
  TRESORERIE_NEGATIVE: "Prévois plus d'apport, un crédit de campagne, ou décale des dépenses. Cela se règle dans le financement du projet.",
  BFR_NON_FINANCE: "L'apport et le crédit doivent couvrir le matériel et l'argent qu'il faut avancer jusqu'aux premières ventes. Augmente l'apport ou le crédit dans le financement.",
  capacite_du_site: "Choisis un site assez grand, prévois le bâtiment supplémentaire dans le projet, ou garde la taille que le site accepte.",
};

export const CORRECTIF_PAR_DEFAUT = "Ouvre le projet dans Cultiplan pour régler ce point, puis relance la vérification.";

export interface ControleAffiche extends ControleMoteur {
  correctif?: string;
}

export interface VerificationLancement {
  /** Tous les contrôles à lire (le niveau « ok » n'est pas montré). */
  controles: ControleAffiche[];
  bloquants: ControleAffiche[];
  peutLancer: boolean;
  /** Raison pour laquelle le bouton est désactivé, quand c'est le cas. */
  raison?: string;
}

export function verifierLancement(plan: PlanDemo, calc: PlanCalcule | undefined, dejaLance = false): VerificationLancement {
  if (plan.statut === "lance" || dejaLance) {
    return { controles: [], bloquants: [], peutLancer: false, raison: "Ce projet est déjà lancé." };
  }
  if (!calc) {
    return { controles: [], bloquants: [], peutLancer: false, raison: "Le moteur n'a pas encore calculé ce projet." };
  }
  const tous: ControleMoteur[] = [...calc.resultats.controles, ...(plan.controles_supplementaires ?? [])];
  const controles = tous
    .filter((c) => c.niveau !== "ok")
    .map<ControleAffiche>((c) => (c.niveau === "bloquant" ? { ...c, correctif: CORRECTIF_PAR_CODE[c.code] ?? CORRECTIF_PAR_DEFAUT } : c));
  const bloquants = controles.filter((c) => c.niveau === "bloquant");
  return {
    controles,
    bloquants,
    peutLancer: bloquants.length === 0,
    raison: bloquants.length > 0 ? `${bloquants.length} point${bloquants.length > 1 ? "s" : ""} bloquant${bloquants.length > 1 ? "s" : ""} à régler avant de lancer.` : undefined,
  };
}

/* ---------- Étapes types ---------- */

export interface EtapeType {
  titre: string;
  categorie: string;
  debut_jour: number;
  duree_jours: number;
}

/**
 * Étapes types **validées** par spéculation. Aucune source n'est validée à ce jour (le référentiel de départ est en brouillon) :
 * la table reste vide, et un lancement donne un seul bloc « calendrier à générer avec Cultisia ».
 * Quand une source validée existera, la remplir ici suffit : le lancement crée alors les tâches.
 */
export const ETAPES_TYPES_VALIDEES: Record<string, EtapeType[]> = {};

export const TITRE_BLOC_CALENDRIER = "Calendrier à générer avec Cultisia";

/* ---------- Étape 2 : ce qui sera créé ---------- */

export interface ApercuLancement {
  activite: Activite;
  /** Vrai quand le projet est une variante d'une activité qui existe déjà : on y ajoute un cycle. */
  activiteExistante: boolean;
  cycle: Cycle;
  siteNom: string;
  /** « etapes_types » seulement si une source validée existe ; sinon un seul bloc à générer. */
  taches: { mode: "etapes_types" | "calendrier_a_generer"; nombre: number };
  budget: { lignes: LigneCharge[]; total: number };
}

export interface ContexteLancement {
  plan: PlanDemo;
  calc: PlanCalcule;
  /** Activités déjà présentes (démo plus lancements de l'appareil). */
  activites: readonly Activite[];
  sites: readonly Site[];
  membreId: string;
  /** Site retenu quand le projet n'en prévoit aucun. */
  sitePrefere?: string;
}

function secteurVersType(code: string): TypeActivite {
  const s = EXPLORATEUR.fiches.find((f) => f.code === code)?.secteur;
  return s ?? "vegetal";
}

function nomFiliere(code: string): string {
  const f = EXPLORATEUR.fiches.find((x) => x.code === code);
  if (f) return f.nom;
  const brut = code.replace(/_/g, " ");
  return brut.charAt(0).toUpperCase() + brut.slice(1);
}

export function idCycleLance(planId: string): string {
  return `cy-lance-${planId}`;
}
export function idActiviteLancee(planId: string): string {
  return `act-lance-${planId}`;
}

function descriptionTache(etape: EtapeType, i: number, cycleId: string, membreId: string): Tache {
  return {
    id: `${cycleId}-t${i + 1}`,
    ordre: i + 1,
    titre: etape.titre,
    categorie: etape.categorie,
    debut_jour: etape.debut_jour,
    duree_jours: etape.duree_jours,
    etat: "a_faire",
    assigne_a: membreId,
  };
}

/** Construit, sans rien enregistrer, l'activité, le cycle, les tâches et le budget de référence que le lancement créerait. */
export function construireLancement(ctx: ContexteLancement): ApercuLancement {
  const { plan, calc, membreId } = ctx;
  const code = plan.generation?.speculation_code ?? plan.speculation_code ?? "";
  const existante = plan.activite_id ? ctx.activites.find((a) => a.id === plan.activite_id) : undefined;
  const fiche = EXPLORATEUR.fiches.find((f) => f.code === code);

  const siteId = existante?.site_id ?? plan.site_prevu ?? ctx.sitePrefere ?? ctx.sites[0]?.id ?? "";
  const siteNom = ctx.sites.find((s) => s.id === siteId)?.nom ?? "Site à choisir";
  const taille = plan.taille ?? (plan.generation ? { valeur: plan.generation.taille, unite: existante?.taille.unite ?? fiche?.taille.unite ?? "unité" } : { valeur: 1, unite: "unité" });

  const activite: Activite = existante
    ? { ...existante, taille }
    : {
        id: idActiviteLancee(plan.id),
        nom: nomFiliere(code),
        type_activite: plan.type_activite ?? secteurVersType(code),
        site_id: siteId,
        taille,
        niveau_accompagnement: "guide",
        responsable_id: membreId,
        statut: "en_cours",
        libelle_cycle: "Cycle",
        profondeur_demo: "lancement_local",
      };

  const cycleId = idCycleLance(plan.id);
  const etapes = ETAPES_TYPES_VALIDEES[code] ?? [];
  const taches: Tache[] =
    etapes.length > 0
      ? etapes.map((e, i) => descriptionTache(e, i, cycleId, membreId))
      : [
          {
            id: `${cycleId}-calendrier`,
            ordre: 1,
            titre: TITRE_BLOC_CALENDRIER,
            categorie: "gestion",
            debut_jour: 0,
            duree_jours: 1,
            etat: "a_faire",
            assigne_a: membreId,
            note: "Aucune étape type validée n'existe encore pour cette activité : le calendrier sera proposé par Cultisia, à valider.",
          },
        ];

  const lignes: LigneCharge[] = calc.lignes_charges
    .filter((l) => (l as { classe?: string }).classe === undefined || (l as { classe?: string }).classe === "exploitation")
    .map((l) => ({
      cle: l.id.includes(":") ? l.id.slice(l.id.indexOf(":") + 1) : l.id,
      libelle: l.libelle,
      type_charge: (l as { type?: string }).type,
      unite: l.unite,
      quantite: l.quantite,
      prix_unitaire: l.prixUnitaire,
      origine: l.origine,
    }));
  const revenus: LigneRevenu[] = calc.lignes_revenus.map((l) => ({
    cle: l.id.includes(":") ? l.id.slice(l.id.indexOf(":") + 1) : l.id,
    libelle: l.libelle,
    unite: l.unite,
    quantite: l.quantite.realiste ?? Object.values(l.quantite)[0] ?? 0,
    prix_unitaire: l.prixUnitaire,
    pertes: l.pertes,
    origine: l.origine,
  }));

  const cycle: Cycle = {
    id: cycleId,
    activite_id: activite.id,
    nom: existante ? `Cycle à ${taille.valeur} ${taille.unite}` : `Premier cycle : ${activite.nom.toLowerCase()}`,
    statut: "en_cours",
    debut_jour: 0,
    fin_prevue_jour: fiche?.duree_cycle_jours ?? 90,
    taille,
    // Les budgets viennent de références en brouillon : le cycle le dit.
    estimation_non_validee: true,
    lignes_charges: lignes,
    lignes_revenus: revenus,
    taches,
    operations: [],
  };

  const total = lignes.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
  return {
    activite,
    activiteExistante: Boolean(existante),
    cycle,
    siteNom,
    taches: { mode: etapes.length > 0 ? "etapes_types" : "calendrier_a_generer", nombre: taches.length },
    budget: { lignes, total },
  };
}
