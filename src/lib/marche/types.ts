/**
 * Types canoniques de l'écosystème Marché Agricole Cultiso (alignés sur `marche.*` SQL).
 * Couvre les 16 familles d'acteurs (A1–F3), les 11 familles d'offres, les 4 modes,
 * les 3 moteurs transactionnels (panier, devis B2B, réservation capacités), séquestre & logistique.
 */
import type { PaysUemoa } from "@/lib/demo/marche-catalogue";

export type FamilleActeurId =
  | "A1_intrants_vegetaux"
  | "A2_intrants_elevage_veto"
  | "A3_machinistes_equipements"
  | "B1_producteur_vegetal"
  | "B2_producteur_animal_halieutique"
  | "C1_transformateur_industrie"
  | "C2_economie_circulaire"
  | "D1_collecteur_grossiste"
  | "D2_stockage_conservation"
  | "D3_transporteur_logistique"
  | "D4_horeca_restauration"
  | "D5_detaillant_marche"
  | "E1_consommateur"
  | "F1_expert_technique"
  | "F2_financeur_assureur"
  | "F3_certificateur";

export type FamilleProduitId =
  | "intrants_vegetaux"
  | "intrants_elevage_veto"
  | "jeunes_plants_poussins_alevins"
  | "animaux_viandes_oeufs"
  | "aquaculture_peche"
  | "vegetaux_frais_secs"
  | "transformes_locaux"
  | "machines_pieces_energie"
  | "stockage_froid_logistique"
  | "economie_circulaire_bsf"
  | "services_expertise";

export type ModeOffreMarche =
  | "stock"
  | "precommande_cycle"
  | "location_service"
  | "flux_circulaire";

export type ModeLogistiqueSql =
  | "retrait_ferme"
  | "cluster_quartier"
  | "express_24h"
  | "vendeur";

export type ModePaiementSql =
  | "mobile_money_total"
  | "acompte_30_solde"
  | "bon_commande_b2b"
  | "whatsapp_direct"
  | "paiement_livraison"
  | "troc_barter";

export type AgregateurPaiementId =
  | "fedapay"
  | "paydunya"
  | "paygate"
  | "kkiapay"
  | "cinetpay"
  | "manuel";

export type TypeEnginLivreur =
  | "moto_zem"
  | "tricycle_cargo"
  | "pickup"
  | "camion_plateau"
  | "betaillere"
  | "camion_froid";

export interface OnboardingEtapesBoutique {
  profil: boolean;
  identite: boolean;
  depots: boolean;
  horaires: boolean;
  kyc: boolean;
  logistique: boolean;
  paiement: boolean;
}

export interface AttributsDynamiquesOffre {
  substanceActive?: string;
  darJours?: number;
  tempConservationC?: string;
  puissanceCv?: number;
  proteinesBsfPct?: number;
  npkRatio?: string;
  dlcJours?: number;
  raceOuVariete?: string;
  tauxHumiditeMaxPct?: number;
}

export interface BoutiqueMarche {
  id: string;
  slug: string;
  nom: string;
  familleActeur: FamilleActeurId;
  rolesActifs: string[];
  description?: string;
  pays: PaysUemoa;
  region?: string;
  ville: string;
  horairesRetrait?: string;
  statutOuverture: "ouvert" | "ferme" | "en_pause";
  kycStatut: "non_soumis" | "en_verification" | "verifie" | "rejete";
  agrementF3Statut: "non_requis" | "en_attente" | "homologue" | "suspendu";
  agrementF3Numero?: string;
  onboardingEtapes: OnboardingEtapesBoutique;
  noteMoyenne: number;
  nombreAvis: number;
}

export interface RepartitionSequestre {
  montantBrutFcfa: number;
  partLivreurFcfa: number;
  commissionPlateformeFcfa: number;
  tauxCommissionPct: number;
  netVendeurFcfa: number;
  acompteFcfa: number;
  soldeAReceptionFcfa: number;
}

export interface ResultatPeseeReelle {
  quantiteEstimee: number;
  quantitePeseeReelle: number;
  prixUnitaireFcfa: number;
  montantInitialFcfa: number;
  montantFinalFcfa: number;
  ecartFcfa: number;
  tauxHumiditePct?: number;
}

export interface DevisContratB2B {
  id: string;
  boutiqueId: string;
  produitLibelle: string;
  typeDemande: "devis_ponctuel" | "contrat_recurrent" | "prevision_12_semaines";
  quantiteParEcheance: number;
  unite: string;
  frequence?: "ponctuel" | "hebdomadaire" | "bihebdomadaire" | "mensuel";
  prixProposeFcfa?: number;
  statut: "envoyee" | "contre_offre" | "acceptee" | "active" | "cloturee" | "refusee";
}
