/**
 * Couche serveur & validation Zod partagée pour les routes `/api/marche/*`.
 * Bascule automatiquement sur les données de référence si le schéma `marche`
 * n'est pas encore déployé sur Supabase distant.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { json } from "@/modules/cultiplan/http";

export const PAYS_CODES = ["TG", "BJ", "CI", "SN", "GN"] as const;

export const FAMILLES_PRODUIT_SQL = [
  "intrants_vegetaux",
  "intrants_elevage_veto",
  "jeunes_plants_poussins_alevins",
  "animaux_viandes_oeufs",
  "aquaculture_peche",
  "vegetaux_frais_secs",
  "transformes_locaux",
  "machines_pieces_energie",
  "stockage_froid_logistique",
  "economie_circulaire_bsf",
  "services_expertise",
] as const;

export const schemaCreationOffre = z.object({
  boutiqueId: z.string().uuid(),
  entrepriseId: z.string().uuid().optional(),
  titre: z.string().trim().min(2).max(160),
  familleProduit: z.enum(FAMILLES_PRODUIT_SQL),
  modeOffre: z
    .enum(["stock", "precommande_cycle", "location_service", "flux_circulaire"])
    .default("stock"),
  description: z.string().trim().max(2000).optional(),
  unite: z.string().trim().min(1).max(30).default("kg"),
  prixDetailFcfa: z.number().int().min(0),
  prixHorecaFcfa: z.number().int().min(0).optional(),
  seuilHorecaUnite: z.number().positive().optional(),
  prixGrosFcfa: z.number().int().min(0).optional(),
  seuilGrosUnite: z.number().positive().optional(),
  stockDisponible: z.number().min(0).default(0),
  poidsVariable: z.boolean().default(false),
  preventeDateDisponibilite: z.string().optional(),
  etiquetteAntiGaspi: z.boolean().default(false),
  substanceActive: z.string().trim().max(120).optional(),
  darJours: z.number().int().min(0).optional(),
  chaineFroidRequise: z.boolean().default(false),
  homologationRequise: z.boolean().default(false),
  consigneActive: z.boolean().default(false),
  consigneLibelle: z.string().trim().max(120).optional(),
  consigneMontantFcfa: z.number().int().min(0).default(0),
  pays: z.enum(PAYS_CODES).default("TG"),
  ville: z.string().trim().min(2).max(120),
});

export const schemaLigneCommande = z.object({
  offreId: z.string().min(2),
  boutiqueId: z.string().min(2),
  titre: z.string().min(2),
  quantite: z.number().positive(),
  poidsTotalKg: z.number().min(0).default(1),
  prixUnitaireFcfa: z.number().int().min(0),
  consigneMontantFcfa: z.number().int().min(0).default(0),
  chaineFroidRequise: z.boolean().default(false),
  animauxVifs: z.boolean().default(false),
});

export const schemaCreationCommande = z.object({
  clientNom: z.string().trim().min(2).max(140),
  clientTelephone: z.string().trim().min(6).max(40),
  clientEmail: z.string().email().optional(),
  pays: z.enum(PAYS_CODES).default("TG"),
  adresseLivraison: z.string().trim().min(3).max(300),
  modeLogistique: z.enum(["retrait_ferme", "cluster_quartier", "express_24h", "vendeur"]),
  modePaiement: z.enum([
    "mobile_money_total",
    "acompte_30_solde",
    "bon_commande_b2b",
    "whatsapp_direct",
    "paiement_livraison",
    "troc_barter",
  ]),
  operateurMobileMoney: z.string().trim().max(80).optional(),
  lignes: z.array(schemaLigneCommande).min(1),
});

export const schemaCreationDemande = z.object({
  titre: z.string().trim().min(3).max(180),
  categorie: z.string().trim().min(2).max(60),
  volumeCibleKg: z.number().positive(),
  budgetPlafondFcfaKg: z.number().int().positive(),
  acheteurNom: z.string().trim().min(2).max(140),
  typeAcheteur: z.string().trim().min(2).max(80),
  ville: z.string().trim().min(2).max(120),
  pays: z.enum(PAYS_CODES).default("TG"),
  delaiSouhaite: z.string().trim().min(2).max(80),
  groupementEligible: z.boolean().default(true),
});

export const FAMILLES_ACTEURS_SQL = [
  "A1_intrants_vegetaux",
  "A2_intrants_elevage_veto",
  "A3_machinistes_equipements",
  "B1_producteur_vegetal",
  "B2_producteur_animal_halieutique",
  "C1_transformateur_industrie",
  "C2_economie_circulaire",
  "D1_collecteur_grossiste",
  "D2_stockage_conservation",
  "D3_transporteur_logistique",
  "D4_horeca_restauration",
  "D5_detaillant_marche",
  "E1_consommateur",
  "F1_expert_technique",
  "F2_financeur_assureur",
  "F3_certificateur",
] as const;

export const schemaBoutique = z.object({
  id: z.string().uuid().optional(),
  entrepriseId: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .min(2)
    .max(90),
  nom: z.string().trim().min(2).max(140),
  familleActeur: z.enum(FAMILLES_ACTEURS_SQL).default("B1_producteur_vegetal"),
  rolesActifs: z.array(z.string().trim().min(2).max(40)).min(1).default(["vendeur"]),
  description: z.string().trim().max(2000).optional(),
  pays: z.enum(PAYS_CODES).default("TG"),
  region: z.string().trim().max(120).optional(),
  ville: z.string().trim().min(2).max(120),
  horairesRetrait: z.string().trim().max(240).optional(),
  statutOuverture: z.enum(["ouvert", "ferme", "en_pause"]).default("ouvert"),
  telephoneWhatsapp: z.string().trim().max(40).optional(),
  lienCommunauteWhatsapp: z.string().trim().max(300).optional(),
  agrementF3Numero: z.string().trim().max(120).optional(),
  onboardingEtapes: z.record(z.string(), z.boolean()).optional(),
});

export const schemaDevisB2b = z.object({
  boutiqueId: z.string().min(2).max(120),
  entrepriseId: z.string().uuid().optional(),
  offreId: z.string().uuid().optional(),
  typeDemande: z
    .enum(["devis_ponctuel", "contrat_recurrent", "prevision_12_semaines"])
    .default("devis_ponctuel"),
  produitLibelle: z.string().trim().min(2).max(180),
  quantiteParEcheance: z.number().positive(),
  unite: z.string().trim().min(1).max(30).default("kg"),
  frequence: z
    .enum(["ponctuel", "hebdomadaire", "bihebdomadaire", "mensuel"])
    .optional(),
  prixProposeFcfa: z.number().int().min(0).optional(),
  notes: z.string().trim().max(1500).optional(),
});

export const schemaPatchDevisB2b = z.object({
  id: z.string().min(2),
  statut: z.enum(["envoyee", "contre_offre", "acceptee", "active", "cloturee", "refusee"]),
  prixContreOffreFcfa: z.number().int().min(0).optional(),
  notes: z.string().trim().max(1500).optional(),
});

export const schemaMajLivraison = z.object({
  sousCommandeId: z.string().min(2).max(120),
  vehiculeId: z.string().uuid().optional(),
  modeTournee: z.enum(["direct", "cluster_multi_arrets"]).optional(),
  statut: z.enum([
    "a_affecter",
    "acceptee",
    "en_route_collecte",
    "enlevement_confirme",
    "en_transit",
    "livree",
    "incident",
  ]),
  incidentNote: z.string().trim().max(600).optional(),
  photoEnlevementUrl: z.string().trim().max(400).optional(),
  photoLivraisonUrl: z.string().trim().max(400).optional(),
  signatureNom: z.string().trim().max(120).optional(),
  cashCodCollecteFcfa: z.number().int().min(0).optional(),
  etaMinutes: z.number().int().min(0).max(10080).optional(),
});

export const schemaReservationStockage = z.object({
  boutiqueId: z.string().min(2).max(120).optional(),
  offreId: z.string().uuid().optional(),
  entrepotId: z.string().min(2).max(120).optional(),
  typeReservation: z.enum([
    "machine_agricole",
    "drone_traitement",
    "chambre_froide",
    "atelier_transformation",
  ]),
  dateDebut: z.string().min(8).max(32),
  dateFin: z.string().min(8).max(32),
  quantite: z.number().positive(),
  unite: z.string().trim().min(1).max(30),
  parcelleGps: z.string().trim().max(180).optional(),
  montantFcfa: z.number().int().min(0),
  warrantageDemande: z.boolean().default(false),
});

export const schemaReceptionOtp = z.object({
  sousCommandeId: z.string().min(2).max(120),
  referenceLot: z.string().trim().min(2).max(80),
  codeOtp: z.string().trim().regex(/^\d{6}$/, "Le code OTP doit comporter 6 chiffres."),
  otpHashAttendu: z.string().trim().min(16).optional(),
  poidsPeseKg: z.number().positive().optional(),
  tauxHumiditePct: z.number().min(0).max(100).optional(),
  tempReceptionC: z.number().min(-40).max(60).optional(),
  caissesRendues: z.number().int().min(0).optional(),
  injecterGestion: z.boolean().default(true),
});

export const schemaDecisionAdmin = z.object({
  type: z.enum(["validation_f3", "litige", "prix_observatoire"]),
  cibleId: z.string().trim().min(2).max(140),
  statut: z.string().trim().min(2).max(60),
  decisionAdmin: z.string().trim().max(1000).optional(),
  montantRembourseFcfa: z.number().int().min(0).optional(),
});

export function estSchemaMarcheAbsent(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.code === "PGRST106" ||
    Boolean(error.message?.includes("does not exist") || error.message?.includes("schema"))
  );
}

export function creerClientMarchePublic(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function creerClientMarcheService(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function authentifierRequeteMarche(
  req: Request,
): Promise<{ client: SupabaseClient; userId: string } | Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) {
    return json({ error: "Authentification requise.", code: "non_authentifie" }, 401);
  }
  if (!url || !anon) {
    return json({ error: "Configuration Supabase manquante.", code: "base" }, 503);
  }
  const jeton = auth.slice("Bearer ".length).trim();
  const client = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${jeton}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(jeton);
  if (error || !data.user) {
    return json({ error: "Jeton invalide ou expiré.", code: "non_authentifie" }, 401);
  }
  return { client, userId: data.user.id };
}
