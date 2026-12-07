// L'espace d'un compte qui n'a encore rien : aucune donnée, aucune démo. Les écrans qui lisent l'entreprise
// active reçoivent ce jeu vide tant qu'il n'y a ni activité ni saisie.
import type { EntrepriseDemo, Membre } from "@/lib/demo";

const TITULAIRE: Membre = {
  id: "moi",
  nom: "Moi",
  role: "proprietaire",
  poste: "Dirigeant",
  espaces: ["accueil", "projets", "gestion", "marche", "experts"],
  activites: "toutes",
  finances: "complet",
  vue_accueil: "proprietaire",
};

export const ENTREPRISE_VIDE: EntrepriseDemo = {
  entreprise: {
    id: "aucune",
    nom: "Mon entreprise",
    profil: "",
    forme: "",
    localisation: { pays: "Togo", region: "", ville: "" },
    effectif: { permanents: 0, saisonniers: 0 },
    tresorerie_disponible: 0,
  },
  membres: [TITULAIRE],
  sites: [],
  activites: [],
  cycles: [],
  plans: [],
  ressources: { stocks: [], materiel: [], animaux: [] },
  temps: { pointages: [] },
  finances: { comptes: [], credits_en_cours: [] },
  terrain: { appareils: [], observations: [] },
  alertes: [],
  experts: { demandes: [] },
  marche: { prix_references: [], annuaire: [], boutique: { produits: [], commandes: [] }, prix_terrain_proposes: [] },
  cultisia: { aujourd_hui: {}, scenarios: [], notifications: { canal: "", max_par_jour: 0, exemples: [] } },
  accueil: { vues: {}, indicateurs_par_type: {} },
  compte: { credits_cultisia: { solde: 0, consommes_ce_mois: 0 }, abonnement: { formule: "", renouvellement_jour: 0 } },
  onboarding: { etapes: [] },
  visite_guidee: [],
  memoire_cultisia: { faits: [] },
};
