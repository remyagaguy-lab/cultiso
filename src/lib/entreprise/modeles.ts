// Catalogue de modèles clés en main (Option B : inspiré du Template Center de ClickUp, adapté à l'agriculture)
// et clonage de campagnes / bandes / fournées.

import { DEMO } from "@/lib/demo/courante";
import type {
  Activite,
  Cycle,
  EntrepriseDemo,
  NiveauAccompagnement,
  Site,
  Tache,
} from "@/lib/demo/types";
import {
  creerOptionsDefaut,
  type OptionsEntreprise,
} from "./options";

export type IdModeleEntreprise =
  | "mod-aviculture"
  | "mod-pondeuses"
  | "mod-maraichage"
  | "mod-mais"
  | "mod-pisciculture"
  | "mod-embouche"
  | "mod-porcins"
  | "mod-polyelevage"
  | "mod-transformation"
  | "mod-jus-confiture"
  | "mod-irrigation-compost"
  | "mod-cooperative"
  | "mod-vierge";

export interface ResumeInclusionModele {
  sites: number;
  activites: number;
  cycles: number;
  taches: number;
  budgetPrevuFcfa: number;
  inclus: string[];
}

export interface ModeleEntreprise {
  id: IdModeleEntreprise;
  titre: string;
  sousTitre: string;
  niveau: "Débutant" | "Intermédiaire" | "Avancé";
  accompagnementDefaut: NiveauAccompagnement;
  profilOptions: "debutant" | "complet" | "transformation";
  secteurs: string[];
  description: string;
  surfaceDefautHa: number;
  resume: ResumeInclusionModele;
}

export interface ParametresCreationEntreprise {
  modeleId: IdModeleEntreprise;
  nom: string;
  ville?: string;
  region?: string;
  dirigeantNom?: string;
  accompagnement?: NiveauAccompagnement;
  surfaceHa?: number;
  source?: "modele" | "cultisia" | "vierge";
  activitesPersonnalisees?: { nom: string; type: Activite["type_activite"]; tailleValeur: number; tailleUnite: string }[];
}

export interface EntrepriseEnregistree {
  id: string;
  /** Compte à qui appartient cette copie gardée sur l'appareil. */
  compteId?: string;
  nom: string;
  ville: string;
  region: string;
  modeleId: IdModeleEntreprise;
  source: "modele" | "cultisia" | "vierge";
  creeLe: string;
  snapshot: EntrepriseDemo;
  optionsInitiales: OptionsEntreprise;
}

export interface ModeleCycleUtilisateur {
  id: string;
  nom: string;
  activiteNom: string;
  typeActivite: Activite["type_activite"];
  nbTaches: number;
  budgetPrevuFcfa: number;
  creeLe: string;
  cycleModele: Cycle;
}

function cloner<T>(valeur: T): T {
  return JSON.parse(JSON.stringify(valeur)) as T;
}

function sommeBudgetPrevu(cycles: readonly Cycle[]): number {
  return cycles.reduce(
    (tot, c) =>
      tot +
      (c.lignes_charges ?? []).reduce(
        (s, l) => s + l.quantite * l.prix_unitaire,
        0,
      ),
    0,
  );
}

function sommeTaches(cycles: readonly Cycle[]): number {
  return cycles.reduce((tot, c) => tot + (c.taches?.length ?? 0), 0);
}

const pouletDemoActivite = DEMO.activites.find((a) => a.id === "act-poulet");
const pouletDemoCycle = DEMO.cycles.find((c) => c.id === "cy-poulet-2");
const tomateDemoActivite = DEMO.activites.find((a) => a.id === "act-tomate");
const tomateDemoCycle = DEMO.cycles.find((c) => c.id === "cy-tomate-1");
const gariDemoActivite = DEMO.activites.find((a) => a.id === "act-gari");
const gariDemoCycle = DEMO.cycles.find((c) => c.id === "cy-gari-1");

export const MODELES_ENTREPRISE: ModeleEntreprise[] = [
  {
    id: "mod-aviculture",
    titre: "Ferme avicole moderne",
    sousTitre: "Poulet de chair · Démarrage guidé",
    niveau: "Débutant",
    accompagnementDefaut: "guide",
    profilOptions: "debutant",
    secteurs: ["Production animale", "Aviculture"],
    description:
      "Idéal pour démarrer avec une bande de 500 poulets de chair : poulailler, calendrier sanitaire complet, budget d'aliment et suivi de mortalité.",
    surfaceDefautHa: 0.5,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: pouletDemoCycle?.taches?.length ?? 6,
      budgetPrevuFcfa: pouletDemoCycle ? sommeBudgetPrevu([pouletDemoCycle]) : 1140000,
      inclus: [
        "Poulailler + Magasin de stockage",
        "Calendrier de prophylaxie & alimentation",
        "Budget de référence complet (FCFA)",
        "Automatismes sécurité stock & rappels",
      ],
    },
  },
  {
    id: "mod-maraichage",
    titre: "Exploitation maraîchère irriguée",
    sousTitre: "Tomate de contre-saison · 0,5 ha",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "complet",
    secteurs: ["Production végétale", "Maraîchage"],
    description:
      "Conçu pour une parcelle maraîchère active : pépinière, repiquage, irrigation, fertilisation et comparaison prévu contre réel.",
    surfaceDefautHa: 0.5,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: tomateDemoCycle?.taches?.length ?? 8,
      budgetPrevuFcfa: tomateDemoCycle ? sommeBudgetPrevu([tomateDemoCycle]) : 671000,
      inclus: [
        "Parcelle irriguée + Abri matériel",
        "Feuille de route par phases agricoles",
        "Suivi météo plein champ activé",
        "Journal des dépenses relié au budget",
      ],
    },
  },
  {
    id: "mod-polyelevage",
    titre: "Polyculture & élevage diversifié",
    sousTitre: "Végétal + Élevage + Transformation",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "complet",
    secteurs: ["Maraîchage", "Élevage", "Transformation"],
    description:
      "Une structure complète multi-ateliers combinant parcelle agricole, bâtiment d'élevage et unité de transformation agroalimentaire.",
    surfaceDefautHa: 3,
    resume: {
      sites: 4,
      activites: 3,
      cycles: 3,
      taches: sommeTaches(
        [tomateDemoCycle, pouletDemoCycle, gariDemoCycle].filter((c): c is Cycle => Boolean(c)),
      ),
      budgetPrevuFcfa: sommeBudgetPrevu(
        [tomateDemoCycle, pouletDemoCycle, gariDemoCycle].filter((c): c is Cycle => Boolean(c)),
      ),
      inclus: [
        "Ferme + 3 sites spécialisés",
        "3 campagnes & bandes prêtes à piloter",
        "Tous les modules Gestion & Finances",
        "Tableau de bord complet multi-filières",
      ],
    },
  },
  {
    id: "mod-transformation",
    titre: "Unité de transformation agroalimentaire",
    sousTitre: "Manioc / Gari · Sans météo plein champ",
    niveau: "Avancé",
    accompagnementDefaut: "autonome",
    profilOptions: "transformation",
    secteurs: ["Transformation", "Vente directe"],
    description:
      "Atelier sous hangar optimisé pour la transformation : suivi des rendements matière, coûts par fournée, stocks et commandes boutique (météo masquée).",
    surfaceDefautHa: 0.2,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: gariDemoCycle?.taches?.length ?? 6,
      budgetPrevuFcfa: gariDemoCycle ? sommeBudgetPrevu([gariDemoCycle]) : 480000,
      inclus: [
        "Hangar de transformation + Stock",
        "Suivi rendement kg produit / kg matière",
        "Module Marché & Boutique activé",
        "Météo masquée (interface épurée)",
      ],
    },
  },
  {
    id: "mod-vierge",
    titre: "Entreprise vierge sur mesure",
    sousTitre: "Structure minimale · Paramétrage libre",
    niveau: "Avancé",
    accompagnementDefaut: "autonome",
    profilOptions: "complet",
    secteurs: ["Libre / Multi-filières"],
    description:
      "Partez d'un site principal épuré pour créer vos propres activités libres, importer un plan Cultiplan ou bâtir avec Cultisia.",
    surfaceDefautHa: 1,
    resume: {
      sites: 1,
      activites: 0,
      cycles: 0,
      taches: 0,
      budgetPrevuFcfa: 0,
      inclus: [
        "1 exploitation principale prête",
        "Champs sur mesure & Automatismes prêts",
        "Création libre d'activités et cycles",
        "Accompagnement Cultisia à la carte",
      ],
    },
  },
  {
    id: "mod-mais",
    titre: "Culture céréalière · Maïs en rotation",
    sousTitre: "Cycle pluvial 95 j · Bouclier anti-Striga",
    niveau: "Débutant",
    accompagnementDefaut: "guide",
    profilOptions: "debutant",
    secteurs: ["Production végétale", "Céréales"],
    description:
      "Itinéraire technique complet du maïs pluvial : contrôle du précédent cultural (anti-Striga), semis après pluie ≥ 20 mm, démariage J15, NPK et urée fractionnés.",
    surfaceDefautHa: 2,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 6,
      budgetPrevuFcfa: 410000,
      inclus: [
        "Parcelle céréalière + Magasin intrants",
        "Contrôle précédent cultural (anti-Striga)",
        "Calculateur sacs NPK 50 kg intégré à la tâche",
        "Suivi humidité récolte & stockage",
      ],
    },
  },
  {
    id: "mod-pondeuses",
    titre: "Ferme pondeuses en bandes décalées",
    sousTitre: "500 pondeuses · Phase improductive + ponte",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "complet",
    secteurs: ["Production animale", "Aviculture"],
    description:
      "Conçu pour la ponte sur 72 semaines : démarrage, phase poulette improductive (S0–S18), entrée en ponte, suivi taux de ponte vs seuil d'équilibre et réforme.",
    surfaceDefautHa: 0.5,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 6,
      budgetPrevuFcfa: 1850000,
      inclus: [
        "Bâtiment ponte + Magasin aliment",
        "Calendrier prophylaxie J+N & éclairement 16 h",
        "Suivi quotidien plateaux & taux de ponte",
        "Gestion phase improductive & réforme S72",
      ],
    },
  },
  {
    id: "mod-pisciculture",
    titre: "Pisciculture Tilapia en Bac Hors-Sol",
    sousTitre: "2 bacs · Cycle intensif 122 jours",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "complet",
    secteurs: ["Aquaculture", "Pisciculture"],
    description:
      "Élevage intensif de tilapia mâle en bacs hors-sol : désinfection, acclimatation, rationnement quotidien ajusté à la T° et à l'O₂ de l'eau, pêches de contrôle mensuelles.",
    surfaceDefautHa: 0.2,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 5,
      budgetPrevuFcfa: 920000,
      inclus: [
        "Station BHS (2 bacs) + Stock aliment",
        "Calculateur ration selon T° eau & O₂ intégré",
        "Alerte critique si T° > 33 °C (ration 0 %)",
        "Calendrier pêches de contrôle mensuelles",
      ],
    },
  },
  {
    id: "mod-cooperative",
    titre: "Coopérative / CUMA & Contrats",
    sousTitre: "Prestations mécanisation · Collecte groupée",
    niveau: "Avancé",
    accompagnementDefaut: "autonome",
    profilOptions: "complet",
    secteurs: ["Services", "Coopérative", "Négoce"],
    description:
      "Structure adaptée aux groupements et CUMA : gestion des prestations (tarif membres vs non-membres), suivi heures machine et contrats d'achat groupés.",
    surfaceDefautHa: 10,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 4,
      budgetPrevuFcfa: 650000,
      inclus: [
        "Parc matériel / Base + Entrepôt collecte",
        "Suivi missions, heures machine & carburant",
        "Module Marché & Contrats activé",
        "Reporting membres & suivi des encaissements",
      ],
    },
  },
  {
    id: "mod-jus-confiture",
    titre: "Atelier Jus, Nectars & Confitures",
    sousTitre: "Transformation fruits · Traçabilité HACCP & pH",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "transformation",
    secteurs: ["Agroalimentaire", "Transformation"],
    description:
      "Gamme de fabrication complète avec Plan de Nettoyage (PND), numérotation de lot, pasteurisation 80 °C, verrou anti-botulisme (pH < 4,6) et suivi DLUO.",
    surfaceDefautHa: 0.2,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 5,
      budgetPrevuFcfa: 420000,
      inclus: [
        "Unité de transformation + Magasin emballages",
        "Plan de Nettoyage & Désinfection (PND) inclus",
        "Contrôle pH/pasteurisation intégré à la tâche",
        "Traçabilité N° de lot & DLUO",
      ],
    },
  },
  {
    id: "mod-irrigation-compost",
    titre: "Kit Goutte-à-Goutte & Compostage",
    sousTitre: "Eau & Sol · Pilotage hydrique + compost J+15",
    niveau: "Débutant",
    accompagnementDefaut: "guide",
    profilOptions: "complet",
    secteurs: ["Eau & Sol", "Agroécologie"],
    description:
      "Installation d'un kit goutte-à-goutte basse pression avec essai hydraulique, calculateur de durée d'arrosage, et fosse de compostage avec rappels de retournement J+15.",
    surfaceDefautHa: 0.5,
    resume: {
      sites: 3,
      activites: 2,
      cycles: 2,
      taches: 7,
      budgetPrevuFcfa: 380000,
      inclus: [
        "Parcelle irriguée + Aire de compostage",
        "Calculateur durée goutte-à-goutte intégré",
        "Rappels automatiques retournement compost J+15",
        "Valorisation du compost mûr à 4 mois",
      ],
    },
  },
  {
    id: "mod-embouche",
    titre: "Embouche Bovine / Ovine Express",
    sousTitre: "Cycle 90 jours · Quarantaine 4 sem. & 3 paliers GMQ",
    niveau: "Intermédiaire",
    accompagnementDefaut: "assiste",
    profilOptions: "complet",
    secteurs: ["Production animale", "Ruminants"],
    description:
      "Cycle intensif de 90 jours (2 à 3 rotations/an) : quarantaine obligatoire 4 semaines, déparasitage/vaccins sous contrôle expert, suivi GMQ et point mort par tête.",
    surfaceDefautHa: 1,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 5,
      budgetPrevuFcfa: 2450000,
      inclus: [
        "Parc d'embouche + Magasin fourrages/concentrés",
        "Quarantaine obligatoire J0–J28",
        "Suivi poids entrée/sortie & GMQ cible",
        "Calcul rentabilité par tête",
      ],
    },
  },
  {
    id: "mod-porcins",
    titre: "Porcherie Naissage–Engraissement",
    sousTitre: "Horloge biologique J21 → J114 · Sevrage S5",
    niveau: "Avancé",
    accompagnementDefaut: "autonome",
    profilOptions: "complet",
    secteurs: ["Production animale", "Porcins"],
    description:
      "Pilotage complet de la truie reproductrice et des porcelets : saillie, contrôle J21, transfert mise bas J107, soins J1–J3 (fer-dextran), sevrage S5 et suivi TCA.",
    surfaceDefautHa: 0.5,
    resume: {
      sites: 2,
      activites: 1,
      cycles: 1,
      taches: 6,
      budgetPrevuFcfa: 1350000,
      inclus: [
        "Porcherie (maternité + engraissement)",
        "Jalons saillie J21, J84, J107, J114",
        "Suivi portées, mortalité & TCA",
        "Alerte ratio prix porc / aliment (< 7,5)",
      ],
    },
  },
];

// Les tâches reprises de la démo sont recalées sur une entreprise qui démarre aujourd'hui : la première au jour 0, les
// écarts gardés. Les notes de la démo (bilan d'une bande passée, remarques internes) ne suivent pas.
function reattributionTaches(taches: Tache[] | undefined, dirigeantId: string, prefixe: string): Tache[] {
  const depart = Math.min(...(taches ?? []).map((t) => t.debut_jour));
  return (taches ?? []).map((t, index) => {
    const copie = cloner(t);
    delete copie.note;
    return {
      ...copie,
      id: `${prefixe}-t-${index + 1}`,
      etat: index === 0 ? "en_cours" : "a_faire",
      debut_jour: t.debut_jour - depart,
      assigne_a: dirigeantId,
    };
  });
}

/** La campagne dure au moins jusqu'à la fin de sa dernière tâche. */
function finDe(taches: Tache[], minimum: number): number {
  return Math.max(minimum, ...taches.map((t) => t.debut_jour + t.duree_jours));
}

export function construireEntrepriseDepuisModele(
  params: ParametresCreationEntreprise,
  idForce?: string,
): EntrepriseEnregistree {
  const modele = MODELES_ENTREPRISE.find((m) => m.id === params.modeleId) ?? MODELES_ENTREPRISE[0];
  const slug = params.nom
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 18) || "domaine";
  const id = idForce ?? `ent-${slug}-${Date.now().toString(36)}`;
  const dirigeantId = `m-${id}-dirigeant`;
  const nomDirigeant = params.dirigeantNom?.trim() || "Dirigeant";
  const ville = params.ville?.trim() || "Lomé";
  const region = params.region?.trim() || "Maritime";
  const niveau = params.accompagnement ?? modele.accompagnementDefaut;
  const surfaceHa = params.surfaceHa ?? modele.surfaceDefautHa;

  const siteFermeId = `site-${id}-ferme`;
  const siteParcelleId = `site-${id}-parcelle`;
  const sitePoulaillerId = `site-${id}-poulailler`;
  const siteHangarId = `site-${id}-hangar`;

  const sites: Site[] = [
    {
      id: siteFermeId,
      parent_id: null,
      nom: params.nom.trim(),
      type: "ferme",
      surface_ha: surfaceHa,
      ville,
      note: modele.sousTitre,
    },
  ];
  const activites: Activite[] = [];
  const cycles: Cycle[] = [];
  const stocks = [] as EntrepriseDemo["ressources"]["stocks"];
  const animaux = [] as EntrepriseDemo["ressources"]["animaux"];

  const ajouterPoulet = () => {
    sites.push({
      id: sitePoulaillerId,
      parent_id: siteFermeId,
      nom: "Poulailler 1",
      type: "batiment",
      capacite: { valeur: 500, unite: "sujets" },
    });
    if (pouletDemoActivite && pouletDemoCycle) {
      const actId = `act-${id}-poulet`;
      const cyId = `cy-${id}-poulet-1`;
      activites.push({
        ...cloner(pouletDemoActivite),
        id: actId,
        site_id: sitePoulaillerId,
        niveau_accompagnement: niveau,
        responsable_id: dirigeantId,
        statut: "en_cours",
      });
      cycles.push({
        ...cloner(pouletDemoCycle),
        id: cyId,
        activite_id: actId,
        nom: "Bande 1",
        statut: "en_cours",
        debut_jour: 0,
        fin_prevue_jour: finDe(reattributionTaches(pouletDemoCycle.taches, dirigeantId, cyId), 45),
        taches: reattributionTaches(pouletDemoCycle.taches, dirigeantId, cyId),
        operations: [],
      });
      stocks.push({
        id: `stk-${id}-aliment`,
        libelle: "Aliment démarrage / finition",
        categorie: "intrants",
        site_id: sitePoulaillerId,
        activite_id: actId,
        quantite: 8,
        unite: "sac de 50 kg",
        seuil_alerte: 6,
      });
      animaux.push({
        id: `lot-${id}-1`,
        cycle_id: cyId,
        effectif_mis_en_place: 500,
        morts_cumulees: 4,
        effectif_actuel: 496,
        age_jours: 10,
      });
    }
  };

  const ajouterTomate = () => {
    sites.push({
      id: siteParcelleId,
      parent_id: siteFermeId,
      nom: "Parcelle principale",
      type: "parcelle",
      surface_ha: surfaceHa,
    });
    if (tomateDemoActivite && tomateDemoCycle) {
      const actId = `act-${id}-tomate`;
      const cyId = `cy-${id}-tomate-1`;
      activites.push({
        ...cloner(tomateDemoActivite),
        id: actId,
        site_id: siteParcelleId,
        niveau_accompagnement: niveau,
        responsable_id: dirigeantId,
        statut: "en_cours",
      });
      cycles.push({
        ...cloner(tomateDemoCycle),
        id: cyId,
        activite_id: actId,
        nom: "Campagne 1",
        statut: "en_cours",
        debut_jour: 0,
        fin_prevue_jour: finDe(reattributionTaches(tomateDemoCycle.taches, dirigeantId, cyId), 90),
        taches: reattributionTaches(tomateDemoCycle.taches, dirigeantId, cyId),
        operations: [],
      });
      stocks.push({
        id: `stk-${id}-npk`,
        libelle: "Engrais NPK 15-15-15",
        categorie: "intrants",
        site_id: siteParcelleId,
        activite_id: actId,
        quantite: 6,
        unite: "sac de 50 kg",
        seuil_alerte: 2,
      });
    }
  };

  const ajouterGari = () => {
    sites.push({
      id: siteHangarId,
      parent_id: siteFermeId,
      nom: "Unité de transformation",
      type: "unite_transformation",
    });
    if (gariDemoActivite && gariDemoCycle) {
      const actId = `act-${id}-gari`;
      const cyId = `cy-${id}-gari-1`;
      activites.push({
        ...cloner(gariDemoActivite),
        id: actId,
        site_id: siteHangarId,
        niveau_accompagnement: niveau,
        responsable_id: dirigeantId,
        statut: "en_cours",
      });
      cycles.push({
        ...cloner(gariDemoCycle),
        id: cyId,
        activite_id: actId,
        nom: "Fournée 1",
        statut: "en_cours",
        debut_jour: 0,
        fin_prevue_jour: finDe(reattributionTaches(gariDemoCycle.taches, dirigeantId, cyId), 14),
        taches: reattributionTaches(gariDemoCycle.taches, dirigeantId, cyId),
        operations: [],
      });
      stocks.push({
        id: `stk-${id}-gari-fini`,
        libelle: "Gari conditionné",
        categorie: "produit_fini",
        site_id: siteHangarId,
        activite_id: actId,
        quantite: 120,
        unite: "kg",
      });
    }
  };

  const ajouterActiviteType = (
    suffixe: string,
    siteNom: string,
    siteType: string,
    actNom: string,
    typeAct: Activite["type_activite"],
    tailleVal: number,
    tailleUnite: string,
    libCycle: string,
    cycleNom: string,
    dureeJours: number,
    taches: Omit<Tache, "id" | "assigne_a">[],
    charges: Cycle["lignes_charges"],
    revenus: Cycle["lignes_revenus"],
  ) => {
    const sId = `site-${id}-${suffixe}`;
    const aId = `act-${id}-${suffixe}`;
    const cId = `cy-${id}-${suffixe}-1`;
    sites.push({
      id: sId,
      parent_id: siteFermeId,
      nom: siteNom,
      type: siteType,
      surface_ha: typeAct === "vegetal" ? surfaceHa : undefined,
      capacite: typeAct !== "vegetal" ? { valeur: tailleVal, unite: tailleUnite } : undefined,
    });
    activites.push({
      id: aId,
      nom: actNom,
      type_activite: typeAct,
      site_id: sId,
      taille: { valeur: tailleVal, unite: tailleUnite },
      niveau_accompagnement: niveau,
      responsable_id: dirigeantId,
      statut: "en_cours",
      libelle_cycle: libCycle,
      profondeur_demo: "modele",
    });
    cycles.push({
      id: cId,
      activite_id: aId,
      nom: cycleNom,
      statut: "en_cours",
      debut_jour: 0,
      fin_prevue_jour: dureeJours,
      taille: { valeur: tailleVal, unite: tailleUnite },
      taches: taches.map((t, i) => ({
        ...t,
        id: `${cId}-t-${i + 1}`,
        etat: i === 0 ? "en_cours" : "a_faire",
        assigne_a: dirigeantId,
      })),
      lignes_charges: charges,
      lignes_revenus: revenus,
      operations: [],
    });
  };

  if (modele.id === "mod-aviculture") {
    ajouterPoulet();
  } else if (modele.id === "mod-maraichage") {
    ajouterTomate();
  } else if (modele.id === "mod-transformation") {
    ajouterGari();
  } else if (modele.id === "mod-polyelevage") {
    ajouterTomate();
    ajouterPoulet();
    ajouterGari();
  } else if (modele.id === "mod-mais") {
    ajouterActiviteType(
      "mais",
      "Parcelle Céréales",
      "parcelle",
      "Maïs pluvial",
      "vegetal",
      surfaceHa,
      "ha",
      "Campagne",
      "Campagne pluviale 1",
      95,
      [
        { ordre: 1, titre: "Contrôler le précédent cultural (éviter sorgho/mil)", categorie: "preparation", debut_jour: 0, duree_jours: 2, etat: "en_cours" },
        { ordre: 2, titre: "Labour & fumure organique de fond", categorie: "preparation", debut_jour: 3, duree_jours: 4, etat: "a_faire" },
        { ordre: 3, titre: "Semis en ligne après pluie ≥ 20 mm", categorie: "installation", debut_jour: 8, duree_jours: 2, etat: "a_faire" },
        { ordre: 4, titre: "Démariage J15 + 1er sarclage + apport NPK", categorie: "entretien", debut_jour: 23, duree_jours: 3, etat: "a_faire" },
        { ordre: 5, titre: "Sarclo-buttage + apport Urée", categorie: "entretien", debut_jour: 38, duree_jours: 3, etat: "a_faire" },
        { ordre: 6, titre: "Récolte (75 % spathes jaunes) & séchage < 12 %", categorie: "recolte", debut_jour: 90, duree_jours: 5, etat: "a_faire" },
      ],
      [
        { cle: "semences_mais", libelle: "Semences maïs améliorées", unite: "kg", quantite: 30, prix_unitaire: 1500, origine: "estimation" },
        { cle: "engrais_npk", libelle: "Engrais NPK + Urée", unite: "sac 50 kg", quantite: 10, prix_unitaire: 24000, origine: "estimation" },
        { cle: "mo_mais", libelle: "Main-d'œuvre sarclage & récolte", unite: "homme-jour", quantite: 25, prix_unitaire: 5000, origine: "estimation" },
      ],
      [
        { cle: "vente_mais", libelle: "Vente maïs grain sec", unite: "kg", quantite: 4500, prix_unitaire: 220, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-pondeuses") {
    ajouterActiviteType(
      "pondeuses",
      "Bâtiment Ponte 1",
      "batiment",
      "Poules pondeuses",
      "animal",
      500,
      "sujets",
      "Bande",
      "Bande Pondeuses 1",
      504,
      [
        { ordre: 1, titre: "Vide sanitaire (≥ 15 j) & désinfection bâtiment", categorie: "preparation", debut_jour: 0, duree_jours: 15, etat: "en_cours" },
        { ordre: 2, titre: "Démarrage poussins (S0–S4) & chauffage", categorie: "installation", debut_jour: 16, duree_jours: 28, etat: "a_faire" },
        {
          ordre: 3,
          titre: "Prophylaxie phase poulette (suivi expert)",
          categorie: "sanitaire",
          debut_jour: 23,
          duree_jours: 1,
          etat: "a_faire",
          fiche: {
            statut_contenu: "a_valider_par_expert",
            produit_et_dose_bloques: true,
            action: "Protocole vaccinal en attente de validation vétérinaire.",
            interet: "Protéger la bande contre Newcastle et Gumboro avant l'entrée en ponte.",
            erreurs: "Ne jamais administrer un vaccin sans eau non chlorée et anti-stress.",
            indicateur: "100 % du cheptel vacciné sans mortalité post-vaccinale.",
          },
        },
        { ordre: 4, titre: "Transition alimentaire poulette & pose pondoirs (S16)", categorie: "alimentation", debut_jour: 112, duree_jours: 14, etat: "a_faire" },
        { ordre: 5, titre: "Entrée en ponte & suivi quotidien des plateaux", categorie: "recolte", debut_jour: 133, duree_jours: 350, etat: "a_faire" },
        { ordre: 6, titre: "Bilan & vente des poules de réforme (S72)", categorie: "bilan", debut_jour: 495, duree_jours: 9, etat: "a_faire" },
      ],
      [
        { cle: "poussins_ponte", libelle: "Poussins ponte 1 jour", unite: "sujet", quantite: 500, prix_unitaire: 750, origine: "estimation" },
        { cle: "aliment_ponte", libelle: "Aliment démarrage, poulette & ponte", unite: "sac 50 kg", quantite: 110, prix_unitaire: 13500, origine: "estimation" },
      ],
      [
        { cle: "vente_oeufs", libelle: "Vente plateaux d'œufs", unite: "plateau", quantite: 3800, prix_unitaire: 2000, origine: "estimation" },
        { cle: "vente_reforme", libelle: "Vente poules de réforme", unite: "sujet", quantite: 460, prix_unitaire: 2250, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-pisciculture") {
    ajouterActiviteType(
      "tilapia",
      "Station BHS (2 bacs)",
      "bassin",
      "Tilapia Hors-Sol",
      "halieutique",
      1000,
      "alevins",
      "Cycle",
      "Cycle Tilapia 1",
      122,
      [
        { ordre: 1, titre: "Désinfection bacs (Javel + séchage + sel) & mise en eau", categorie: "preparation", debut_jour: 0, duree_jours: 5, etat: "en_cours" },
        { ordre: 2, titre: "Acclimatation alevins sexés mâles", categorie: "installation", debut_jour: 6, duree_jours: 1, etat: "a_faire" },
        { ordre: 3, titre: "Nourrissage quotidien & contrôle T° / O₂ eau", categorie: "alimentation", debut_jour: 7, duree_jours: 110, etat: "a_faire" },
        { ordre: 4, titre: "Pêche de contrôle & recalcul biomasse (Mois 1 à 3)", categorie: "entretien", debut_jour: 35, duree_jours: 1, etat: "a_faire" },
        { ordre: 5, titre: "Récolte finale (250–500 g) & tri", categorie: "recolte", debut_jour: 118, duree_jours: 4, etat: "a_faire" },
      ],
      [
        { cle: "alevins_tilapia", libelle: "Alevins tilapia inversés mâles", unite: "alevin", quantite: 1050, prix_unitaire: 60, origine: "estimation" },
        { cle: "aliment_poisson", libelle: "Aliment flottant extrudé", unite: "kg", quantite: 520, prix_unitaire: 1250, origine: "estimation" },
      ],
      [
        { cle: "vente_tilapia", libelle: "Vente tilapia frais (400 g)", unite: "kg", quantite: 380, prix_unitaire: 2800, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-cooperative") {
    ajouterActiviteType(
      "cuma",
      "Base matérielle & Entrepôt",
      "entrepot",
      "Prestations mécanisation & Collecte",
      "services",
      25,
      "ha",
      "Mission",
      "Campagne prestations 1",
      120,
      [
        { ordre: 1, titre: "Révision tracteur / motoculteur & relevé compteur", categorie: "preparation", debut_jour: 0, duree_jours: 3, etat: "en_cours" },
        { ordre: 2, titre: "Planifier les missions membres vs non-membres", categorie: "installation", debut_jour: 4, duree_jours: 5, etat: "a_faire" },
        { ordre: 3, titre: "Suivi carburant, heures travaillées & encaissements", categorie: "entretien", debut_jour: 10, duree_jours: 95, etat: "a_faire" },
        { ordre: 4, titre: "Bilan campagne & ristournes membres", categorie: "bilan", debut_jour: 110, duree_jours: 10, etat: "a_faire" },
      ],
      [
        { cle: "carburant_cuma", libelle: "Carburant & lubrifiants", unite: "L", quantite: 450, prix_unitaire: 750, origine: "estimation" },
        { cle: "entretien_cuma", libelle: "Entretien & pièces d'usure", unite: "forfait", quantite: 1, prix_unitaire: 250000, origine: "estimation" },
      ],
      [
        { cle: "prestations_labour", libelle: "Prestations labour mécanisé", unite: "ha", quantite: 25, prix_unitaire: 45000, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-jus-confiture") {
    ajouterActiviteType(
      "jus",
      "Unité de Transformation Fruits",
      "unite_transformation",
      "Jus & Nectars pasteurisés",
      "transformation",
      1000,
      "L",
      "Fournée",
      "Fournée Ananas / Mangue 1",
      14,
      [
        { ordre: 1, titre: "Plan de Nettoyage & Désinfection (PND) pré-fournée", categorie: "preparation", debut_jour: 0, duree_jours: 1, etat: "en_cours" },
        { ordre: 2, titre: "Réception, triage, parage & double filtration", categorie: "installation", debut_jour: 1, duree_jours: 1, etat: "a_faire" },
        { ordre: 3, titre: "Formulation sirop, contrôle pH & pasteurisation 80 °C", categorie: "traitement", debut_jour: 2, duree_jours: 1, etat: "a_faire" },
        { ordre: 4, titre: "Conditionnement à chaud, choc thermique & N° de lot", categorie: "recolte", debut_jour: 3, duree_jours: 2, etat: "a_faire" },
        { ordre: 5, titre: "Contrôle qualité final, DLUO & bilan matière", categorie: "bilan", debut_jour: 6, duree_jours: 2, etat: "a_faire" },
      ],
      [
        { cle: "fruits_mp", libelle: "Fruits frais (ananas/mangue)", unite: "kg", quantite: 1200, prix_unitaire: 180, origine: "estimation" },
        { cle: "sucre_intrants", libelle: "Sucre, acide citrique & bouteilles", unite: "lot", quantite: 1, prix_unitaire: 204000, origine: "estimation" },
      ],
      [
        { cle: "vente_nectar", libelle: "Vente bouteilles nectar pasteurisé", unite: "L", quantite: 950, prix_unitaire: 850, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-irrigation-compost") {
    ajouterActiviteType(
      "irrigation",
      "Parcelle Irriguée",
      "parcelle",
      "Irrigation Goutte-à-Goutte",
      "vegetal",
      surfaceHa,
      "ha",
      "Campagne",
      "Installation & Pilotage Hydrique",
      120,
      [
        { ordre: 1, titre: "Contrôle qualité eau (salinité/MES) & pose réservoir", categorie: "preparation", debut_jour: 0, duree_jours: 3, etat: "en_cours" },
        { ordre: 2, titre: "Pose lignes goutteurs & essai hydraulique (100 L)", categorie: "installation", debut_jour: 4, duree_jours: 2, etat: "a_faire" },
        { ordre: 3, titre: "Pilotage quotidien irrigation (calcul durée & filtre)", categorie: "entretien", debut_jour: 7, duree_jours: 105, etat: "a_faire" },
      ],
      [
        { cle: "kit_gag", libelle: "Kit goutte-à-goutte & réservoir", unite: "forfait", quantite: 1, prix_unitaire: 320000, origine: "estimation" },
      ],
      [],
    );
    ajouterActiviteType(
      "compost",
      "Aire de Compostage",
      "ferme",
      "Production de Compost",
      "vegetal",
      6,
      "m3",
      "Lot",
      "Fosse Compost 4 mois",
      120,
      [
        { ordre: 1, titre: "Remplissage couches alternées (fumier/végétal + eau)", categorie: "preparation", debut_jour: 0, duree_jours: 3, etat: "en_cours" },
        { ordre: 2, titre: "Retournement J+15 + test bâton & poignée", categorie: "entretien", debut_jour: 15, duree_jours: 1, etat: "a_faire" },
        { ordre: 3, titre: "Retournement J+30 & contrôle humidité (50–60 %)", categorie: "entretien", debut_jour: 30, duree_jours: 1, etat: "a_faire" },
        { ordre: 4, titre: "Maturation (< 30 °C) & stockage sous abri", categorie: "recolte", debut_jour: 115, duree_jours: 5, etat: "a_faire" },
      ],
      [
        { cle: "intrants_compost", libelle: "Collecte résidus, fumier & cendre", unite: "forfait", quantite: 1, prix_unitaire: 60000, origine: "estimation" },
      ],
      [],
    );
  } else if (modele.id === "mod-embouche") {
    ajouterActiviteType(
      "embouche",
      "Parc d'Embouche",
      "batiment",
      "Embouche bovine express",
      "animal",
      10,
      "têtes",
      "Rotation",
      "Rotation Embouche 1 (90 j)",
      90,
      [
        {
          ordre: 1,
          titre: "Quarantaine 4 semaines (S1 déparasitage, S2 vaccins)",
          categorie: "sanitaire",
          debut_jour: 0,
          duree_jours: 28,
          etat: "en_cours",
          fiche: {
            statut_contenu: "a_valider_par_expert",
            produit_et_dose_bloques: true,
            action: "Protocole déparasitage & vaccination PPCB/pasteurellose en attente de validation vétérinaire.",
            interet: "Éviter les pertes en début de rotation et sécuriser le GMQ.",
            erreurs: "Ne jamais mélanger un nouveau lot sans quarantaine de 28 jours.",
            indicateur: "0 mortalité durant les 4 semaines d'accueil.",
          },
        },
        { ordre: 2, titre: "Phase début (J1–J45) · GMQ cible 0,90 kg/j", categorie: "alimentation", debut_jour: 28, duree_jours: 25, etat: "a_faire" },
        { ordre: 3, titre: "Phase milieu · GMQ cible 0,65 kg/j", categorie: "alimentation", debut_jour: 53, duree_jours: 20, etat: "a_faire" },
        { ordre: 4, titre: "Phase finition · pesée finale & vente", categorie: "recolte", debut_jour: 73, duree_jours: 17, etat: "a_faire" },
        { ordre: 5, titre: "Bilan rotation & marge par tête", categorie: "bilan", debut_jour: 88, duree_jours: 2, etat: "a_faire" },
      ],
      [
        { cle: "achat_bovins", libelle: "Achat 10 bovins maigres", unite: "tête", quantite: 10, prix_unitaire: 195000, origine: "estimation" },
        { cle: "aliment_embouche", libelle: "Fourrages & concentrés (tourteau/son)", unite: "forfait", quantite: 1, prix_unitaire: 500000, origine: "estimation" },
      ],
      [
        { cle: "vente_bovins", libelle: "Vente 10 bovins engraissés", unite: "tête", quantite: 10, prix_unitaire: 310000, origine: "estimation" },
      ],
    );
  } else if (modele.id === "mod-porcins") {
    ajouterActiviteType(
      "porcins",
      "Porcherie Naissage–Engraissement",
      "batiment",
      "Élevage Porcin",
      "animal",
      4,
      "truies",
      "Cycle",
      "Cycle Naissage–Engraissement 1",
      240,
      [
        { ordre: 1, titre: "Saillie & enregistrement date J0", categorie: "preparation", debut_jour: 0, duree_jours: 2, etat: "en_cours" },
        { ordre: 2, titre: "Contrôle non-retour en chaleur (J21)", categorie: "entretien", debut_jour: 21, duree_jours: 2, etat: "a_faire" },
        { ordre: 3, titre: "Hausse ration dernier mois (J84) & vermifuge (J103)", categorie: "alimentation", debut_jour: 84, duree_jours: 20, etat: "a_faire" },
        { ordre: 4, titre: "Transfert case mise bas (J107) & mise bas (J114)", categorie: "installation", debut_jour: 107, duree_jours: 10, etat: "a_faire" },
        { ordre: 5, titre: "Sevrage (S5) & passage en engraissement", categorie: "recolte", debut_jour: 149, duree_jours: 85, etat: "a_faire" },
        { ordre: 6, titre: "Vente porcs charcutiers (90–100 kg) & bilan TCA", categorie: "bilan", debut_jour: 234, duree_jours: 6, etat: "a_faire" },
      ],
      [
        { cle: "aliment_porc", libelle: "Aliments truies, 1er âge & engraissement", unite: "forfait", quantite: 1, prix_unitaire: 1100000, origine: "estimation" },
        { cle: "soins_porc", libelle: "Soins & fer-dextran", unite: "forfait", quantite: 1, prix_unitaire: 250000, origine: "estimation" },
      ],
      [
        { cle: "vente_porcs", libelle: "Vente porcs charcutiers", unite: "sujet", quantite: 28, prix_unitaire: 75000, origine: "estimation" },
      ],
    );
  }

  // Activités libres créées via l'assistant Cultisia
  if (params.activitesPersonnalisees && params.activitesPersonnalisees.length > 0) {
    params.activitesPersonnalisees.forEach((ap, idx) => {
      const actId = `act-${id}-custom-${idx + 1}`;
      const cyId = `cy-${id}-custom-${idx + 1}`;
      activites.push({
        id: actId,
        nom: ap.nom,
        type_activite: ap.type,
        site_id: siteFermeId,
        taille: { valeur: ap.tailleValeur, unite: ap.tailleUnite },
        niveau_accompagnement: niveau,
        responsable_id: dirigeantId,
        statut: "en_cours",
        libelle_cycle: ap.type === "animal" ? "Bande" : ap.type === "transformation" ? "Fournée" : "Campagne",
        profondeur_demo: "personnalise",
        activite_libre: true,
      });
      cycles.push({
        id: cyId,
        activite_id: actId,
        nom: ap.type === "animal" ? "Bande 1" : ap.type === "transformation" ? "Fournée 1" : "Campagne 1",
        statut: "en_cours",
        debut_jour: 0,
        fin_prevue_jour: 60,
        taille: { valeur: ap.tailleValeur, unite: ap.tailleUnite },
        lignes_charges: [],
        lignes_revenus: [],
        taches: [
          {
            id: `${cyId}-t-1`,
            ordre: 1,
            titre: `Préparer ${ap.nom.toLowerCase()}`,
            categorie: "preparation",
            debut_jour: 0,
            duree_jours: 3,
            etat: "en_cours",
            assigne_a: dirigeantId,
          },
          {
            id: `${cyId}-t-2`,
            ordre: 2,
            titre: "Lancer les achats de démarrage",
            categorie: "approvisionnement",
            debut_jour: 2,
            duree_jours: 3,
            etat: "a_faire",
            assigne_a: dirigeantId,
          },
        ],
        operations: [],
      });
    });
  }

  const membreFondateur = {
    id: dirigeantId,
    nom: nomDirigeant,
    role: "proprietaire" as const,
    poste: "Dirigeant",
    espaces: ["accueil", "projets", "gestion", "marche", "experts"],
    activites: "toutes" as const,
    finances: "complet" as const,
    vue_accueil: "proprietaire",
  };

  const tresoDepart = modele.id === "mod-vierge" ? 500000 : 1200000;

  const snapshot: EntrepriseDemo = {
    entreprise: {
      id,
      nom: params.nom.trim(),
      profil: modele.sousTitre,
      forme: "Entreprise agricole",
      localisation: { pays: "Togo", region, ville },
      effectif: { permanents: 1, saisonniers: 0 },
      tresorerie_disponible: tresoDepart,
    },
    membres: [membreFondateur],
    sites,
    activites,
    cycles,
    plans: [],
    ressources: {
      stocks,
      materiel: [],
      animaux,
    },
    temps: { pointages: [] },
    finances: {
      comptes: [{ id: `cpt-${id}-caisse`, libelle: "Caisse principale", solde_fcfa: tresoDepart }],
      credits_en_cours: [],
    },
    terrain: {
      appareils: [],
      observations: [],
    },
    alertes: [],
    experts: { demandes: [] },
    marche: {
      prix_references: cloner(DEMO.marche.prix_references),
      annuaire: cloner(DEMO.marche.annuaire),
      boutique: { site_id: siteFermeId, produits: [], commandes: [] },
      prix_terrain_proposes: [],
    },
    cultisia: cloner(DEMO.cultisia),
    accueil: cloner(DEMO.accueil),
    compte: cloner(DEMO.compte),
    onboarding: cloner(DEMO.onboarding),
    visite_guidee: [],
    memoire_cultisia: {
      faits: [`Entreprise ${params.nom.trim()} créée à ${ville} (${modele.titre}).`],
    },
  };

  return {
    id,
    nom: params.nom.trim(),
    ville,
    region,
    modeleId: modele.id,
    source: params.source ?? (modele.id === "mod-vierge" ? "vierge" : "modele"),
    creeLe: new Date().toISOString(),
    snapshot,
    optionsInitiales: creerOptionsDefaut(modele.profilOptions),
  };
}

/** Clone un cycle existant (tâches réinitialisées, budget conservé, points « À corriger » reportés). */
export function clonerCyclePourNouvelleCampagne(
  cycleSource: Cycle,
  activite?: Activite,
  nouveauNom?: string,
  responsableId?: string,
): { cycle: Cycle; reportCorrections: string[] } {
  const suffixe = Date.now().toString(36).slice(-4);
  const newCycleId = `${cycleSource.id}-clone-${suffixe}`;
  const matchNumero = cycleSource.nom.match(/(\d+)\s*$/);
  const nomParDefaut = matchNumero
    ? cycleSource.nom.replace(/(\d+)\s*$/, String(Number(matchNumero[1]) + 1))
    : `${activite?.libelle_cycle ? `${activite.libelle_cycle} ` : ""}${cycleSource.nom} (suite)`;
  const duree = Math.max(7, cycleSource.fin_prevue_jour - cycleSource.debut_jour);
  const aCorriger = cycleSource.bilan?.a_corriger ?? [];

  const tachesClonees: Tache[] = (cycleSource.taches ?? []).map((t, index) => ({
    ...cloner(t),
    id: `${newCycleId}-t-${index + 1}`,
    etat: index === 0 ? "en_cours" : "a_faire",
    debut_jour: Math.max(0, t.debut_jour - cycleSource.debut_jour),
    assigne_a: responsableId ?? t.assigne_a,
  }));

  const cycle: Cycle = {
    ...cloner(cycleSource),
    id: newCycleId,
    nom: nouveauNom?.trim() || nomParDefaut,
    statut: "en_cours",
    debut_jour: 0,
    fin_prevue_jour: duree,
    taches: tachesClonees,
    operations: aCorriger.map((point, idx) => ({
      id: `${newCycleId}-rep-${idx + 1}`,
      jour: 0,
      type: "observation",
      libelle: `Point à corriger reporté : ${point}`,
      membre_id: responsableId,
    })),
    bilan: undefined,
  };

  return { cycle, reportCorrections: aCorriger };
}
