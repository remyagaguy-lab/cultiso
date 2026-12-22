// Types de l'entreprise de démonstration « Domaine de Kloto » (voir ENTREPRISE-DEMO.md).
// Les dates sont des jours relatifs à J0 (le jour où l'utilisateur ouvre la démo).

export type RoleMembre =
  | "proprietaire"
  | "gerant"
  | "chef_equipe"
  | "ouvrier"
  | "comptable"
  | "conseiller"
  | "observateur";

export type TypeActivite = "vegetal" | "animal" | "transformation" | "services" | "halieutique" | "negoce";
export type NiveauAccompagnement = "guide" | "assiste" | "autonome";
export type OrigineChiffre =
  | "reference"
  | "estimation"
  | "ajustee"
  | "saisie"
  | "proposee"
  | "calcule"
  | "mesure";
export type Feu = "vert" | "orange" | "rouge";
export type EtatTache = "terminee" | "en_cours" | "a_faire";

export interface Membre {
  id: string;
  nom: string;
  role: RoleMembre;
  poste: string;
  espaces: string[];
  activites: string[] | "toutes" | "sur demande";
  finances: "complet" | "par_activite" | "lecture" | "aucun";
  vue_accueil: string;
}

export interface Site {
  id: string;
  parent_id: string | null;
  nom: string;
  type: string;
  surface_ha?: number;
  note?: string;
  ville?: string;
  capacite?: { valeur: number; unite: string };
}

export interface Activite {
  id: string;
  nom: string;
  type_activite: TypeActivite;
  site_id: string;
  taille: { valeur: number; unite: string };
  niveau_accompagnement: NiveauAccompagnement;
  responsable_id: string;
  statut: string;
  libelle_cycle: string;
  profondeur_demo: string;
  activite_libre?: boolean;
}

export interface FicheTache {
  statut_contenu: "brouillon_ia" | "a_valider" | "validee" | "a_valider_par_expert";
  produit_et_dose_bloques?: boolean;
  action: string;
  interet: string;
  erreurs: string;
  indicateur: string;
  materiel?: string;
}

export interface Tache {
  id: string;
  ordre: number;
  titre: string;
  categorie: string;
  debut_jour: number;
  duree_jours: number;
  etat: EtatTache;
  assigne_a: string;
  criticite?: string;
  recurrence?: string;
  note?: string;
  fiche?: FicheTache;
}

export interface LigneCharge {
  /** Identifiant de la ligne en base (absent pour une entreprise de l'appareil). */
  id?: string;
  cle: string;
  libelle: string;
  type_charge?: string;
  unite: string;
  quantite: number;
  prix_unitaire: number;
  origine: string;
  note?: string;
}

export interface LigneRevenu {
  id?: string;
  cle: string;
  libelle: string;
  unite: string;
  quantite: number;
  prix_unitaire: number;
  pertes?: number;
  origine: string;
  /** Prix de référence du modèle de départ, quand il diffère du prix saisi. */
  valeur_reference?: number;
}

export interface Operation {
  id: string;
  jour: number;
  type: "depense" | "recette" | "transfert_interne" | "observation";
  ligne_cle?: string;
  libelle: string;
  montant?: number;
  membre_id?: string;
  note?: string;
  morts?: number;
  donnees?: Record<string, string | number | boolean>;
}

export interface Mission {
  id: string;
  client: string;
  surface_ha: number;
  jour: number;
  /** Jour où le client doit avoir payé (relatif à J0). Absent : le jour de la mission. */
  echeance_jour?: number;
  statut: "terminee" | "planifiee";
  encaisse_fcfa: number;
  note?: string;
}

export interface BilanCycle {
  effectif_depart?: number;
  morts?: number;
  poids_moyen_vif_kg?: number;
  prix_vente_reel_fcfa_kg?: number;
  constats: string[];
  a_corriger: string[];
}

export interface Cycle {
  id: string;
  activite_id: string;
  nom: string;
  statut: "en_cours" | "cloture";
  debut_jour: number;
  fin_prevue_jour: number;
  taille?: { valeur: number; unite: string };
  estimation_non_validee?: boolean;
  lignes_charges?: LigneCharge[];
  lignes_revenus?: LigneRevenu[];
  taches?: Tache[];
  operations?: Operation[];
  missions?: Mission[];
  bilan?: BilanCycle;
}

export interface Alerte {
  id: string;
  jour: number;
  niveau: "important" | "info";
  source: "tache" | "meteo" | "stock" | "finances" | string;
  cible: string;
  message: string;
  destinataires: string[];
  lien?: string;
}

export interface Stock {
  id: string;
  libelle: string;
  categorie: string;
  site_id: string;
  quantite: number;
  unite: string;
  seuil_alerte?: number;
  a_commander?: number;
  activite_id?: string;
  /** Ligne de charge du cycle que ce stock alimente (sert à chiffrer le besoin). */
  ligne_cle?: string;
  /** Tâche qui a besoin de ce stock : son début donne l'échéance. */
  tache_liee?: string;
}

/* ---------- Postes, équipe et places (ROLES-ET-POSTES.md §4 bis, PLACES-ET-ABONNEMENT.md) ---------- */

export type PosteId = "dirigeant" | "gerant" | "responsable_activite" | "operateur" | "commercial" | "stock" | "administration" | "observateur";
/** « externe » : prestataire externe (comptable ou vétérinaire de cabinet), gratuit pour l'entrepreneur. */
export type StatutTravail = "famille" | "salarie" | "saisonnier" | "externe";
export type Delegation = "stocks" | "ventes" | "pointage";
export type StatutAttribution = "actif" | "en_attente" | "en_pause" | "brouillon";

/** Un poste tenu par une personne. Une même personne peut avoir plusieurs attributions. */
export interface Attribution {
  id: string;
  poste: PosteId;
  /** Compte de la personne ; absent tant qu'une invitation par nom et contact n'est pas acceptée. */
  membreId: string | null;
  nom: string;
  contact?: string;
  activites: string[] | "toutes";
  statut: StatutAttribution;
  statutTravail: StatutTravail;
  delegations: Delegation[];
  invitationLe?: string;
}

export interface EquipeEtat {
  attributions: Attribution[];
  /** Places de pilotage achetées en plus des places incluses (le prix n'existe pas encore). */
  placesEnPlus: number;
  /** Le gérant peut inviter des opérateurs (réglable par le propriétaire). Absent : oui. */
  gerantInviteOperateurs?: boolean;
}

export interface Materiel {
  id: string;
  libelle: string;
  site_id: string;
  etat: string;
  prochain_entretien_jour?: number;
  financement?: string;
}

export interface LotAnimaux {
  id: string;
  cycle_id: string;
  effectif_mis_en_place: number;
  morts_cumulees: number;
  effectif_actuel: number;
  age_jours: number;
}

export interface Pointage {
  jour: number;
  membre_id: string;
  activite_id: string;
  tache_id?: string;
  heures: number;
}

export interface Compte {
  id: string;
  libelle: string;
  solde_fcfa: number;
}

export interface CreditEnCours {
  id: string;
  libelle: string;
  montant: number;
  debut_jour: number;
  echeances_payees: number;
  prochaine_echeance_jour: number;
}

export interface Appareil {
  id: string;
  type: string;
  site_id: string;
  source: string;
}

export interface Observation {
  site_id: string;
  jour: number;
  grandeur: string;
  valeur: number;
  source: string;
  note?: string;
}

export interface DemandeExpert {
  id: string;
  jour: number;
  ouverte_par: string;
  sujet: string;
  lie_a?: string;
  statut: string;
  dossier_joint: string[];
  /** Réponse du conseiller, quand il y en a une. */
  reponse?: string;
}

export interface PrixReference {
  produit: string;
  prix_fcfa_kg: number;
  source: string;
}

export interface ProduitBoutique {
  id: string;
  libelle: string;
  activite_id?: string;
  /** Prix de vente fixé par l'entreprise (gari). */
  prix_fcfa_kg?: number;
  /** Prix indicatif, tant que le produit n'est pas encore en stock. */
  prix_indicatif_fcfa_kg?: number;
  stock_kg?: number;
  /** Jour relatif à J0 où le produit sera disponible. */
  disponible_jour?: number;
}

export interface CommandeBoutique {
  id: string;
  jour: number;
  client: string;
  produit: string;
  quantite_kg: number;
  montant_fcfa: number;
  statut: "nouvelle" | "a_livrer" | "livree" | string;
}

export interface Boutique {
  site_id?: string;
  phase?: string;
  /** Canal par lequel un client commande : à définir tant que la décision n'est pas prise. */
  canal_commande?: string;
  produits: ProduitBoutique[];
  commandes: CommandeBoutique[];
}

export interface PrixPropose {
  produit: string;
  prix_entreprise_fcfa_kg: number;
  prix_reference_fcfa_kg: number;
  message: string;
}

export interface Contact {
  id: string;
  type: string;
  nom: string;
  ville: string;
}

export interface EtapeVisite {
  ordre: number;
  espace: string;
  cible: string;
  titre: string;
  texte: string;
}

export interface EtapeCreation {
  temps: string;
  cree: string[];
  exemple_demo: string;
}

export interface NotificationPush {
  jour: number;
  heure: string;
  destinataire: string;
  message: string;
}

export interface Scenario {
  id: string;
  declencheur: string;
  comportement_attendu: string[];
}

export interface PlanDemo {
  id: string;
  nom: string;
  statut: "lance" | "brouillon";
  version: number;
  variante_de?: string;
  activite_id?: string;
  cycle_ids?: string[];
  controles_supplementaires?: ControleMoteur[];
  note?: string;
  /** Projet d'une activité nouvelle (pas une variante d'une activité existante). */
  speculation_code?: string;
  type_activite?: TypeActivite;
  site_prevu?: string;
  taille?: { valeur: number; unite: string };
  generation?: { speculation_code: string; taille: number; cycles_par_an: number };
}

export interface EntrepriseDemo {
  entreprise: {
    id: string;
    nom: string;
    profil: string;
    forme: string;
    localisation: { pays: string; region: string; ville: string };
    effectif: { permanents: number; saisonniers: number };
    tresorerie_disponible: number;
  };
  membres: Membre[];
  sites: Site[];
  activites: Activite[];
  cycles: Cycle[];
  plans: PlanDemo[];
  ressources: { stocks: Stock[]; materiel: Materiel[]; animaux: LotAnimaux[] };
  temps: { pointages: Pointage[] };
  finances: { comptes: Compte[]; credits_en_cours: CreditEnCours[] };
  terrain: { appareils: Appareil[]; observations: Observation[] };
  alertes: Alerte[];
  experts: { demandes: DemandeExpert[] };
  /** Postes réellement tenus : seulement pour une entreprise de la base (sinon l'équipe est gardée sur l'appareil). */
  equipe?: EquipeEtat;
  marche: { prix_references: PrixReference[]; annuaire: Contact[]; boutique: Boutique; prix_terrain_proposes: PrixPropose[] };
  cultisia: {
    aujourd_hui: Record<string, unknown>;
    scenarios: Scenario[];
    notifications: { canal: string; max_par_jour: number; exemples: NotificationPush[] };
  };
  accueil: {
    vues: Record<string, string[]>;
    indicateurs_par_type: Record<string, string[]>;
  };
  compte: {
    credits_cultisia: { solde: number; consommes_ce_mois: number };
    abonnement: { formule: string; renouvellement_jour: number };
  };
  onboarding: { etapes: EtapeCreation[] };
  visite_guidee: EtapeVisite[];
  memoire_cultisia: { faits: string[] };
  /** Les sept repères de faisabilité du profil de départ, quand l'entretien a eu lieu (absent : pas de profil). */
  profil_feux?: { dimensions: DimensionFeu[]; feuGlobal: Feu };
  historique?: {
    cycles_clos: { id: string; activite_id: string; nom: string; bilan: { rendement_kg: number; prix_vente_reel_fcfa_kg: number; couts_reels_fcfa: number; constats?: string[]; a_corriger?: string[] } }[];
    fournees_gari: { jour: number; kg_produits: number; couts_reels_fcfa: number }[];
  };
}

export interface ControleMoteur {
  code: string;
  niveau: "ok" | "info" | "avertissement" | "bloquant" | string;
  message: string;
}

export interface ScenarioCalcule {
  statut: string;
  verdict: { rentabilite: string; tresorerieToujoursPositive: boolean | null };
  annees: { an: number; chiffreAffaires: number; resultat: number }[];
  van: number;
  besoinFondsRoulement: number;
  seuilRentabilite?: { chiffreAffaires: number; moisAtteint: number };
  pointBasTresorerie?: { montant: number; mois: number };
}

export interface PlanCalcule {
  plan_id: string;
  statut: "lance" | "brouillon";
  taille: number;
  cycles_par_an: number;
  vue: string;
  apport_especes_fcfa: number;
  charges_exploitation_par_cycle: number;
  lignes_charges: { id: string; libelle: string; unite: string; quantite: number; prixUnitaire: number; origine: string }[];
  lignes_revenus: { id: string; libelle: string; unite: string; quantite: Record<string, number>; prixUnitaire: number; pertes: number; origine: string }[];
  resultats: {
    controles: ControleMoteur[];
    besoinFinancement: number;
    scenarios: Record<string, ScenarioCalcule>;
    tresorerieMensuelleAn1Realiste: { mois: number; entrees: number; sorties: number; solde: number; cumul: number }[];
  };
}

export interface CreditCalcule {
  mensualite: number;
  coutTotal: number;
  tauxEndettement: number;
  capital_restant_du: number;
  mois_restants: number;
  echeances_payees: number;
}

export interface DimensionFeu {
  dimension: string;
  libelle: string;
  feu: Feu;
  phrase: string;
  points: { feu: Feu; phrase: string }[];
}

export interface CalculsDemo {
  plans: Record<string, PlanCalcule>;
  credits: Record<string, CreditCalcule>;
  profil_feux: { dimensions: DimensionFeu[]; feuGlobal: Feu };
}
