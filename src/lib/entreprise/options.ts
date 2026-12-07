// Briques modulaires de l'entreprise (Option B inspirée de ClickUp : Modules actifs, Automatismes et Suivis sur mesure JSONB).
// Code pur sans effet de bord ; stockage en local (et futur mappage vers core.entreprises / donnees JSONB).

import type { Tache, TypeActivite } from "@/lib/demo/types";
import type { RegleSyncIntegration } from "./integrations";

export type CleModule =
  | "terrainMeteo"
  | "equipeTemps"
  | "financesDetaillees"
  | "marcheBoutique"
  | "champsSurMesure"
  | "automatismes";

export type ModulesEntreprise = Record<CleModule, boolean>;

export interface DefinitionModule {
  cle: CleModule;
  nom: string;
  description: string;
  pourQui: string;
  impactNavigation: string;
}

export const MODULE_DEFINITIONS: DefinitionModule[] = [
  {
    cle: "terrainMeteo",
    nom: "Terrain, météo & capteurs",
    description: "Relevés pluviométriques, capteurs par parcelle et alertes météo sur les traitements.",
    pourQui: "Production végétale, maraîchage, élevage plein air",
    impactNavigation: "Onglet « Terrain & météo » dans Gestion",
  },
  {
    cle: "equipeTemps",
    nom: "Équipe & pointages d'heures",
    description: "Postes délégués, invitations d'équipe et suivi des heures passées par activité.",
    pourQui: "Toute entreprise travaillant à plusieurs",
    impactNavigation: "Module « Équipe » dans Gestion",
  },
  {
    cle: "financesDetaillees",
    nom: "Trésorerie & finances détaillées",
    description: "Suivi multi-comptes, créances clients, échéances de crédit et bilans comparatifs.",
    pourQui: "Gérants, comptables et dirigeants structurés",
    impactNavigation: "Module « Finances » dans Gestion",
  },
  {
    cle: "marcheBoutique",
    nom: "Marché, boutique & annuaire",
    description: "Suivi des commandes clients, stock vendable, fournisseurs et cours des prix.",
    pourQui: "Vente directe, transformation, négoce",
    impactNavigation: "Onglets « Ma boutique » et « Annuaire » dans Marché",
  },
  {
    cle: "champsSurMesure",
    nom: "Suivis & champs sur mesure (JSONB)",
    description: "Ajoute des informations propres à ton exploitation (n° de lot, fournisseur, bâtiment, humidité) sans alourdir l'écran de base.",
    pourQui: "Entrepreneurs intermédiaires et aguerris",
    impactNavigation: "Champs additionnels dans Fiche tâche & Journal",
  },
  {
    cle: "automatismes",
    nom: "Automatismes métier (Quand → Alors)",
    description: "Enchaînements automatiques : rappel de saisie au Journal, tâche de réapprovisionnement ou alerte gérant.",
    pourQui: "Tout profil (règles prêtes pour débutants + éditeur pour pros)",
    impactNavigation: "Déclencheurs actifs sur tâches et journal",
  },
];

export const MODULES_DEFAUT_DEBUTANT: ModulesEntreprise = {
  terrainMeteo: true,
  equipeTemps: true,
  financesDetaillees: true,
  marcheBoutique: true,
  champsSurMesure: false,
  automatismes: true,
};

export const MODULES_DEFAUT_COMPLET: ModulesEntreprise = {
  terrainMeteo: true,
  equipeTemps: true,
  financesDetaillees: true,
  marcheBoutique: true,
  champsSurMesure: true,
  automatismes: true,
};

export const MODULES_TRANSFORMATION: ModulesEntreprise = {
  terrainMeteo: false,
  equipeTemps: true,
  financesDetaillees: true,
  marcheBoutique: true,
  champsSurMesure: true,
  automatismes: true,
};

/* ---------- Suivis & champs sur mesure (Custom Fields JSONB) ---------- */

export type TypeChampSurMesure =
  | "texte"
  | "nombre"
  | "montant_fcfa"
  | "date"
  | "liste"
  | "booleen"
  | "lot";

export type PorteeChamp = "tache" | "operation" | "cycle";

export interface ChampSurMesure {
  id: string;
  nom: string;
  type: TypeChampSurMesure;
  portee: PorteeChamp;
  unite?: string;
  optionsListe?: string[];
  activiteType?: TypeActivite | "toutes";
  obligatoire?: boolean;
}

export const LIBELLES_TYPE_CHAMP: Record<TypeChampSurMesure, string> = {
  texte: "Texte court",
  nombre: "Nombre (+ unité)",
  montant_fcfa: "Montant FCFA",
  date: "Date",
  liste: "Liste de choix",
  booleen: "Oui / Non",
  lot: "N° de lot / bâtiment",
};

export const LIBELLES_PORTEE_CHAMP: Record<PorteeChamp, string> = {
  tache: "Fiche de tâche",
  operation: "Saisie du Journal",
  cycle: "Cycle / campagne",
};

export const CHAMPS_SUGGERES: ChampSurMesure[] = [
  {
    id: "ch-lot-intrant",
    nom: "N° de lot / provenance",
    type: "lot",
    portee: "operation",
    activiteType: "toutes",
  },
  {
    id: "ch-fournisseur",
    nom: "Fournisseur ou acheteur",
    type: "texte",
    portee: "operation",
    activiteType: "toutes",
  },
  {
    id: "ch-meteo-terrain",
    nom: "Condition météo constatée",
    type: "liste",
    portee: "tache",
    optionsListe: ["Ensoleillé", "Nuageux", "Pluie légère", "Pluie forte"],
    activiteType: "vegetal",
  },
  {
    id: "ch-humidite-grain",
    nom: "Humidité / calibre mesuré",
    type: "nombre",
    portee: "tache",
    unite: "%",
    activiteType: "toutes",
  },
  {
    id: "ch-batiment",
    nom: "Bâtiment / planche / bassin",
    type: "texte",
    portee: "tache",
    activiteType: "toutes",
  },
];

export type ValeurChampJsonb = string | number | boolean;
export type DonneesJsonbParEntite = Record<string, Record<string, ValeurChampJsonb>>;

/* ---------- Automatismes métier (« Quand → Alors ») ---------- */

export type DeclencheurAuto = "tache_terminee" | "tache_retard" | "depense_enregistree" | "stock_bas";
export type ActionAuto = "proposer_journal" | "creer_tache" | "alerte_gerant" | "note_cycle";

export interface RegleAutomatisation {
  id: string;
  nom: string;
  description: string;
  declencheur: DeclencheurAuto;
  action: ActionAuto;
  parametre?: string;
  actif: boolean;
  predefini?: boolean;
  executionsCount: number;
}

export interface ExecutionAutomatisation {
  id: string;
  regleId: string;
  regleNom: string;
  resume: string;
  cibleId?: string;
  creeLe: string;
}

export const LIBELLES_DECLENCHEUR: Record<DeclencheurAuto, string> = {
  tache_terminee: "Une tâche est marquée terminée",
  tache_retard: "Une tâche dépasse 2 jours de retard",
  depense_enregistree: "Une dépense est enregistrée au Journal",
  stock_bas: "Un stock descend sous son seuil d'alerte",
};

export const LIBELLES_ACTION_AUTO: Record<ActionAuto, string> = {
  proposer_journal: "Proposer une saisie pré-remplie dans le Journal",
  creer_tache: "Créer une tâche de suivi automatique",
  alerte_gerant: "Envoyer une alerte prioritaire au gérant",
  note_cycle: "Ajouter une observation horodatée au Journal",
};

export const REGLES_AUTO_CATALOGUE: RegleAutomatisation[] = [
  {
    id: "auto-tache-journal",
    nom: "Tâche terminée → proposer au Journal",
    description: "Dès qu'une tâche d'achat, de traitement ou de récolte est cochée, Cultiso propose d'enregistrer le coût ou la recette associée.",
    declencheur: "tache_terminee",
    action: "proposer_journal",
    parametre: "Saisie liée à la tâche terminée",
    actif: true,
    predefini: true,
    executionsCount: 0,
  },
  {
    id: "auto-stock-tache",
    nom: "Stock sous seuil → créer tâche de commande",
    description: "Génère automatiquement une tâche « Commander l'intrant manquant » et prévient le responsable achats.",
    declencheur: "stock_bas",
    action: "creer_tache",
    parametre: "Commander réapprovisionnement sous seuil",
    actif: true,
    predefini: true,
    executionsCount: 0,
  },
  {
    id: "auto-retard-gerant",
    nom: "Retard > 2 j → alerte au gérant",
    description: "Signale immédiatement une tâche critique en retard de plus de 2 jours sur le tableau de bord.",
    declencheur: "tache_retard",
    action: "alerte_gerant",
    parametre: "Escalade gérant en cas de dérive calendrier",
    actif: true,
    predefini: true,
    executionsCount: 0,
  },
  {
    id: "auto-depense-observation",
    nom: "Grosse dépense → note de contrôle",
    description: "Consigne une trace de vérification lorsque qu'une nouvelle dépense est enregistrée sans retard.",
    declencheur: "depense_enregistree",
    action: "note_cycle",
    parametre: "Contrôle budgétaire automatique effectué",
    actif: false,
    predefini: true,
    executionsCount: 0,
  },
];

export interface OptionsEntreprise {
  modules: ModulesEntreprise;
  champs: ChampSurMesure[];
  automatismes: RegleAutomatisation[];
  historiqueAuto: ExecutionAutomatisation[];
  integrations?: RegleSyncIntegration[];
}

export const OPTIONS_ENTREPRISE_DEFAUT: OptionsEntreprise = {
  modules: { ...MODULES_DEFAUT_COMPLET },
  champs: [CHAMPS_SUGGERES[0], CHAMPS_SUGGERES[4]],
  automatismes: REGLES_AUTO_CATALOGUE.map((r) => ({ ...r })),
  historiqueAuto: [],
  integrations: [],
};

export function creerOptionsDefaut(profil: "debutant" | "complet" | "transformation" = "complet"): OptionsEntreprise {
  const modules =
    profil === "debutant"
      ? { ...MODULES_DEFAUT_DEBUTANT }
      : profil === "transformation"
        ? { ...MODULES_TRANSFORMATION }
        : { ...MODULES_DEFAUT_COMPLET };
  const champs = profil === "debutant" ? [] : [CHAMPS_SUGGERES[0], CHAMPS_SUGGERES[4]];
  return {
    modules,
    champs,
    automatismes: REGLES_AUTO_CATALOGUE.map((r) => ({ ...r })),
    historiqueAuto: [],
    integrations: [],
  };
}

export function fusionnerOptionsEntreprise(raw: Partial<OptionsEntreprise> | undefined | null): OptionsEntreprise {
  if (!raw || typeof raw !== "object") return OPTIONS_ENTREPRISE_DEFAUT;
  const mod: Partial<ModulesEntreprise> = raw.modules ?? {};
  return {
    modules: {
      terrainMeteo: typeof mod.terrainMeteo === "boolean" ? mod.terrainMeteo : OPTIONS_ENTREPRISE_DEFAUT.modules.terrainMeteo,
      equipeTemps: typeof mod.equipeTemps === "boolean" ? mod.equipeTemps : OPTIONS_ENTREPRISE_DEFAUT.modules.equipeTemps,
      financesDetaillees: typeof mod.financesDetaillees === "boolean" ? mod.financesDetaillees : OPTIONS_ENTREPRISE_DEFAUT.modules.financesDetaillees,
      marcheBoutique: typeof mod.marcheBoutique === "boolean" ? mod.marcheBoutique : OPTIONS_ENTREPRISE_DEFAUT.modules.marcheBoutique,
      champsSurMesure: typeof mod.champsSurMesure === "boolean" ? mod.champsSurMesure : OPTIONS_ENTREPRISE_DEFAUT.modules.champsSurMesure,
      automatismes: typeof mod.automatismes === "boolean" ? mod.automatismes : OPTIONS_ENTREPRISE_DEFAUT.modules.automatismes,
    },
    champs: Array.isArray(raw.champs) ? raw.champs : OPTIONS_ENTREPRISE_DEFAUT.champs,
    automatismes: Array.isArray(raw.automatismes) ? raw.automatismes : OPTIONS_ENTREPRISE_DEFAUT.automatismes,
    historiqueAuto: Array.isArray(raw.historiqueAuto) ? raw.historiqueAuto : [],
    integrations: Array.isArray(raw.integrations) ? raw.integrations : [],
  };
}

export function formulerRegleEnFrancais(r: Pick<RegleAutomatisation, "declencheur" | "action" | "parametre">): string {
  const d = LIBELLES_DECLENCHEUR[r.declencheur];
  const a = LIBELLES_ACTION_AUTO[r.action];
  return r.parametre?.trim() ? `Quand ${d.toLowerCase()}, alors ${a.toLowerCase()} (« ${r.parametre.trim()} »).` : `Quand ${d.toLowerCase()}, alors ${a.toLowerCase()}.`;
}

export interface EffetAutomatisation {
  regle: RegleAutomatisation;
  resume: string;
  action: ActionAuto;
  parametre?: string;
}

/** Évalue les règles d'automatisme actives quand une tâche vient d'être terminée. */
export function evaluerAutomatismesTache(
  options: OptionsEntreprise,
  tache: Tache,
): EffetAutomatisation[] {
  if (!options.modules.automatismes) return [];
  const actives = options.automatismes.filter((r) => r.actif && r.declencheur === "tache_terminee");
  if (actives.length === 0) return [];
  const estFinanciereOuTerrain = ["approvisionnement", "recolte", "sanitaire", "alimentation", "commercialisation"].includes(tache.categorie);
  const effets: EffetAutomatisation[] = [];
  for (const regle of actives) {
    if (regle.id === "auto-tache-journal" && !estFinanciereOuTerrain) continue;
    effets.push({
      regle,
      action: regle.action,
      parametre: regle.parametre,
      resume:
        regle.action === "proposer_journal"
          ? `Tâche « ${tache.titre} » terminée : saisie suggérée au Journal.`
          : regle.action === "creer_tache"
            ? `Suivi créé après « ${tache.titre} » : ${regle.parametre || "Contrôle suite tâche"}.`
            : `Trace générée pour « ${tache.titre} ».`,
    });
  }
  return effets;
}

/** Évalue les règles actives lors de l'enregistrement d'une dépense ou recette au Journal. */
export function evaluerAutomatismesOperation(
  options: OptionsEntreprise,
  op: { libelle: string; type: "depense" | "recette" | "observation"; montant?: number },
): EffetAutomatisation[] {
  if (!options.modules.automatismes || op.type !== "depense") return [];
  return options.automatismes
    .filter((r) => r.actif && r.declencheur === "depense_enregistree")
    .map((regle) => ({
      regle,
      action: regle.action,
      parametre: regle.parametre,
      resume: `Dépense « ${op.libelle} » enregistrée : ${LIBELLES_ACTION_AUTO[regle.action].toLowerCase()}.`,
    }));
}
