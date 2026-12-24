/**
 * Le Marché réel (schéma `marche`) : catalogue, boutique, offres, commandes, réception.
 * Toujours avec le client de l'utilisateur : la base tient la jauge, le délai avant récolte et les droits.
 * Cultiso n'encaisse rien : le règlement est seulement noté par le vendeur.
 */
import { schema } from "@/core/schema-core";
import type { ArticlePanier } from "./panier";

export type StatutOffre = "publiee" | "pause" | "epuisee" | "retiree";
export type StatutCommande = "a_confirmer" | "confirmee" | "prete" | "en_livraison" | "livree" | "recue" | "ecart" | "annulee";
export type ModeRemise = "retrait" | "livraison";
export type ModePaiement = "a_la_remise" | "mobile_money" | "facture";

export interface Palier {
  a_partir_de: number;
  prix: number;
}

export interface OffreCatalogue {
  id: string;
  entreprise_id: string;
  nature: "lot" | "recolte_prevue";
  produit_id: string;
  produit: string;
  categorie: string;
  titre: string;
  description: string | null;
  unite: string;
  unite_libelle: string;
  unite_base: string;
  facteur_base: number;
  prix_unitaire: number;
  paliers: Palier[];
  reste: number;
  minimum: number;
  disponible_le: string | null;
  /** Une récolte prévue reçoit son lot réel une fois pesée. */
  recoltee: boolean;
  froid: boolean;
  vivant: boolean;
  retrait: boolean;
  livraison: boolean;
  statut: StatutOffre;
  vendeur: string;
  boutique: string;
  ville: string | null;
  verifiee: boolean;
  note: number | null;
  avis: number;
}

export interface LigneCommande {
  id: string;
  offre_id: string;
  titre: string;
  unite: string;
  quantite_commandee: number;
  quantite: number;
  quantite_recue: number | null;
  prix_unitaire: number;
}

export interface Commande {
  id: string;
  reference: string;
  vendeur_id: string;
  acheteur_user_id: string | null;
  acheteur_entreprise_id: string | null;
  acheteur_nom: string;
  statut: StatutCommande;
  remise: ModeRemise;
  frais_livraison: number;
  souhaitee_le: string | null;
  paiement: ModePaiement;
  regle: number;
  annulation_libre: boolean;
  motif_annulation: string | null;
  note: string | null;
  cree_le: string;
  lignes: LigneCommande[];
}

export interface Boutique {
  id: string;
  entreprise_id: string;
  adresse: string;
  nom: string;
  presentation: string | null;
  ville: string | null;
  lieu_retrait_id: string | null;
  horaires: string | null;
  ouverte: boolean;
  verifiee_le: string | null;
}

export interface LotVendable {
  lot_id: string;
  code: string;
  produit_id: string;
  produit: string;
  cycle_id: string | null;
  reste: number;
  unite: string;
  vente_possible_le: string | null;
}

export interface OffreAPublier {
  /** Donné par l'appareil : la même offre renvoyée après une coupure n'est publiée qu'une fois. */
  id?: string;
  lot_id?: string;
  cycle_id?: string;
  produit_id?: string;
  titre: string;
  description?: string;
  unite: string;
  prix_unitaire: number;
  paliers: Palier[];
  quantite: number;
  minimum: number;
  disponible_le?: string;
  froid: boolean;
  vivant: boolean;
  retrait: boolean;
  livraison: boolean;
}

/** Les unités dites comme sur un marché : [une, plusieurs]. Les codes viennent de `ref.unites`. */
const UNITES: Record<string, [string, string]> = {
  kg: ["kg", "kg"],
  g: ["g", "g"],
  l: ["l", "l"],
  t: ["tonne", "tonnes"],
  unite: ["pièce", "pièces"],
  tete: ["tête", "têtes"],
  sac_50kg: ["sac de 50 kg", "sacs de 50 kg"],
  plateau_30: ["plateau de 30 œufs", "plateaux de 30 œufs"],
  panier: ["panier", "paniers"],
  bol: ["bol", "bols"],
};
export const uneUnite = (code: string) => UNITES[code]?.[0] ?? code;
/** « 12 sacs de 50 kg », « 1 pièce », « 2,5 kg ». */
export const enUnites = (quantite: number, code: string) =>
  `${quantite.toLocaleString("fr-FR", { maximumFractionDigits: 3 })} ${UNITES[code]?.[Math.abs(quantite) >= 2 ? 1 : 0] ?? code}`;

export const LIBELLE_STATUT_COMMANDE: Record<StatutCommande, string> = {
  a_confirmer: "À confirmer",
  confirmee: "En préparation",
  prete: "Prête",
  en_livraison: "En route",
  livree: "Livrée, à vérifier",
  recue: "Reçue",
  ecart: "Écart de pesée",
  annulee: "Annulée",
};

/** La base écrit ses refus en français, précédés parfois d'un code (« JAUGE: … »). Le reste (réseau, panne) reçoit une phrase simple. */
export function messageRefus(erreur: unknown): string {
  const e = erreur as { message?: unknown; code?: unknown } | null;
  const message = typeof e?.message === "string" ? e.message : "";
  if (["23514", "42501", "P0002"].includes(String(e?.code)) && !/permission denied|violates|row-level/i.test(message)) {
    return message.replace(/^[A-Z_]+: /, "").replace(/^./, (c) => c.toUpperCase());
  }
  if (e?.code === "23505") return "C'est déjà enregistré.";
  return "L'action n'a pas abouti. Vérifie ta connexion puis réessaie.";
}

export class RefusMarche extends Error {}

/** Exécute une demande à la base et transforme son erreur en phrase lisible. */
export async function demander<T>(requete: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await requete;
  if (error) {
    console.error("Marché :", error);
    throw new RefusMarche(messageRefus(error));
  }
  return data as T;
}

const marche = (client: object) => schema(client, "marche");

// ---------- Catalogue ----------

export interface FiltresCatalogue {
  mot?: string;
  categorie?: string;
  entrepriseId?: string;
}

export async function lireCatalogue(client: object, f: FiltresCatalogue = {}): Promise<OffreCatalogue[]> {
  let q = marche(client).from("catalogue").select("*").order("cree_le", { ascending: false }).limit(120);
  if (f.entrepriseId) q = q.eq("entreprise_id", f.entrepriseId).neq("statut", "retiree");
  else q = q.eq("statut", "publiee");
  if (f.categorie) q = q.eq("categorie", f.categorie);
  // Les caractères qui ont un sens dans le filtre de l'API sont retirés du mot cherché.
  const mot = f.mot?.replace(/[%_,()*"\\.:]/g, " ").trim();
  if (mot) q = q.or(`titre.ilike.*${mot}*,produit.ilike.*${mot}*,ville.ilike.*${mot}*,vendeur.ilike.*${mot}*`);
  return demander<OffreCatalogue[]>(q);
}

// ---------- Boutique et offres ----------

export const lireBoutique = (client: object, entrepriseId: string) =>
  demander<Boutique | null>(marche(client).from("boutiques").select("*").eq("entreprise_id", entrepriseId).maybeSingle());

/** « Ferme Élavagnon & fils » devient « ferme-elavagnon-fils ». */
export function adresseBoutique(nom: string): string {
  const propre = nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return propre.length >= 3 ? propre : `boutique-${propre || "cultiso"}`;
}

export type BoutiqueAEcrire = Pick<Boutique, "nom" | "presentation" | "ville" | "lieu_retrait_id" | "horaires" | "ouverte">;

export async function enregistrerBoutique(client: object, entrepriseId: string, b: BoutiqueAEcrire, existante: Boutique | null): Promise<void> {
  if (existante) {
    await demander(marche(client).from("boutiques").update(b).eq("entreprise_id", entrepriseId));
    return;
  }
  const adresse = adresseBoutique(b.nom);
  const { error } = await marche(client).from("boutiques").insert({ ...b, entreprise_id: entrepriseId, adresse });
  if (!error) return;
  if (error.code !== "23505") throw new RefusMarche(messageRefus(error));
  // Une autre boutique porte déjà cette adresse : la nôtre reçoit une fin qui lui est propre.
  await demander(marche(client).from("boutiques").insert({ ...b, entreprise_id: entrepriseId, adresse: `${adresse}-${entrepriseId.slice(0, 6)}` }));
}

export const lireLotsVendables = (client: object, entrepriseId: string) =>
  demander<LotVendable[]>(marche(client).rpc("lots_vendables", { p_entreprise: entrepriseId }));

export const lireProduits = (client: object) =>
  demander<{ id: string; nom: string; unite_defaut: string }[]>(
    schema(client, "ref").from("produits").select("id, nom, unite_defaut").in("categorie", ["produit_vegetal", "produit_animal", "produit_halieutique", "produit_transforme", "coproduit"]).order("nom"),
  );

export const lireUnites = (client: object) =>
  demander<{ code: string; libelle: string; unite_base: string; facteur_base: number }[]>(
    schema(client, "ref").from("unites").select("code, libelle, unite_base, facteur_base").in("grandeur", ["masse", "volume", "effectif", "bol", "panier"]).order("libelle"),
  );

/** Pèse une récolte, ou déclare un stock déjà là (sans campagne). `id` vient de l'appareil : la renvoyer ne compte pas deux fois. */
export const entrerLot = (client: object, l: { id: string; entrepriseId: string; produitId: string; quantite: number; unite: string; cycleId?: string }) =>
  demander<string>(
    marche(client).rpc("entrer_lot", { p_id: l.id, p_entreprise: l.entrepriseId, p_produit: l.produitId, p_quantite: l.quantite, p_unite: l.unite, p_cycle: l.cycleId ?? null }),
  );

export interface OrigineConstatee { constat: "dans" | "bord" | "hors"; site: string | null; distance_m: number }

/** Note où l'on est en pesant : la base compare avec le contour des parcelles. */
export const situerLot = (client: object, lotId: string, p: { lng: number; lat: number; precision: number }) =>
  demander<OrigineConstatee>(marche(client).rpc("situer_lot", { p_lot: lotId, p_lng: p.lng, p_lat: p.lat, p_precision: Math.max(p.precision, 1) }));

export const direOrigine = (o: OrigineConstatee): string =>
  o.constat === "dans"
    ? `Origine constatée : « ${o.site} ».`
    : o.constat === "bord"
      ? `Tu es au bord de « ${o.site} » : l'origine n'est pas sûre, avance vers l'intérieur et recommence.`
      : `Tu es hors de tes parcelles, à ${Math.round(o.distance_m).toLocaleString("fr-FR")} m de « ${o.site} » : l'origine n'est pas constatée.`;

export const publierOffre = (client: object, entrepriseId: string, offre: OffreAPublier) =>
  demander<string>(marche(client).rpc("publier_offre", { p_entreprise: entrepriseId, p: offre }));
export const changerStatutOffre = (client: object, offreId: string, statut: "publiee" | "pause" | "retiree") =>
  demander<void>(marche(client).rpc("changer_statut_offre", { p_offre: offreId, p_statut: statut }));
export const decalerRecolte = (client: object, offreId: string, date: string) =>
  demander<number>(marche(client).rpc("decaler_recolte", { p_offre: offreId, p_date: date }));
/** Renvoie la part servie à chacun (1 = tout le monde reçoit ce qu'il a commandé). */
export const confirmerRecolte = (client: object, offreId: string, lotId: string, quantite: number) =>
  demander<number>(marche(client).rpc("confirmer_recolte", { p_offre: offreId, p_lot: lotId, p_quantite: quantite }));

// ---------- Commandes ----------

const COLONNES_COMMANDE =
  "id, reference, vendeur_id, acheteur_user_id, acheteur_entreprise_id, acheteur_nom, statut, remise, frais_livraison, souhaitee_le, paiement, regle, annulation_libre, motif_annulation, note, cree_le, lignes:commande_lignes(id, offre_id, titre, unite, quantite_commandee, quantite, quantite_recue, prix_unitaire)";

/** Ce que j'ai acheté : pour moi, ou au nom de l'entreprise active. */
export function lireAchats(client: object, qui: { userId: string; entrepriseId: string | null }): Promise<Commande[]> {
  const q = marche(client).from("commandes").select(COLONNES_COMMANDE).order("cree_le", { ascending: false }).limit(60);
  return demander<Commande[]>(qui.entrepriseId ? q.eq("acheteur_entreprise_id", qui.entrepriseId) : q.eq("acheteur_user_id", qui.userId).is("acheteur_entreprise_id", null));
}

export const lireVentes = (client: object, entrepriseId: string) =>
  demander<Commande[]>(marche(client).from("commandes").select(COLONNES_COMMANDE).eq("vendeur_id", entrepriseId).order("cree_le", { ascending: false }).limit(100));

export interface DemandeCommande {
  panierId: string;
  lignes: ArticlePanier[];
  remise: ModeRemise;
  lieuId?: string;
  entrepriseId?: string | null;
  paiement: ModePaiement;
  note?: string;
}

export const commander = (client: object, d: DemandeCommande) =>
  demander<{ id: string; reference: string; frais_livraison: number }[]>(
    marche(client).rpc("commander", {
      p_panier: d.panierId,
      p_lignes: d.lignes.map((l) => ({ offre: l.offreId, quantite: l.quantite })),
      p_remise: d.remise,
      p_lieu: d.lieuId ?? null,
      p_entreprise: d.entrepriseId ?? null,
      p_paiement: d.paiement,
      p_note: d.note?.trim() || null,
    }),
  );

export const confirmerCommande = (client: object, id: string) => demander<void>(marche(client).rpc("confirmer_commande", { p_commande: id }));
export const preparerCommande = (client: object, id: string) => demander<void>(marche(client).rpc("preparer_commande", { p_commande: id }));
export const annulerCommande = (client: object, id: string, motif: string) =>
  demander<void>(marche(client).rpc("annuler_commande", { p_commande: id, p_motif: motif.trim() || null }));
export const receptionner = (client: object, id: string, recu: Record<string, number>) =>
  demander<"recue" | "ecart">(marche(client).rpc("receptionner", { p_commande: id, p_recu: recu }));
export const accepterEcart = (client: object, id: string) => demander<void>(marche(client).rpc("accepter_ecart", { p_commande: id }));
/** Le vendeur note l'argent reçu ; renvoie ce qui reste à régler. */
export const noterReglement = (client: object, id: string, montant: number) =>
  demander<number>(marche(client).rpc("enregistrer_reglement", { p_commande: id, p_montant: montant }));
export const donnerAvis = (client: object, a: { commandeId: string; vendeurId: string; auteurId: string; note: number; commentaire?: string }) =>
  demander<void>(marche(client).from("avis").insert({ commande_id: a.commandeId, vendeur_id: a.vendeurId, auteur_id: a.auteurId, note: a.note, commentaire: a.commentaire?.trim() || null }));

export interface AdressePrecise {
  nom?: string;
  ville: string | null;
  quartier: string | null;
  repere?: string | null;
  code_court?: string | null;
  horaires?: string | null;
  lat?: number | null;
  lng?: number | null;
}
export const lireAdresseRetrait = (client: object, id: string) => demander<AdressePrecise | null>(marche(client).rpc("adresse_retrait", { p_commande: id }));

export function totalCommande(c: Pick<Commande, "lignes">): number {
  return Math.round(c.lignes.reduce((s, l) => s + (l.quantite_recue ?? l.quantite) * l.prix_unitaire, 0));
}

/** Ce que l'acheteur peut faire maintenant. La base refuse de toute façon le reste. */
export function gestesAcheteur(c: Pick<Commande, "statut" | "remise" | "annulation_libre">): { annuler: boolean; receptionner: boolean } {
  return {
    annuler: c.statut === "a_confirmer" || (c.statut === "confirmee" && c.annulation_libre),
    receptionner: c.statut === "livree" || (c.statut === "prete" && c.remise === "retrait"),
  };
}

// ---------- Lieux ----------

export interface Lieu {
  id: string;
  entreprise_id: string | null;
  nom: string;
  nature: string;
  ville: string | null;
  quartier: string | null;
  repere: string | null;
  code_court: string | null;
}

export function lireLieux(client: object, qui: { userId: string; entrepriseId: string | null }): Promise<Lieu[]> {
  const q = schema(client, "socle").from("lieux").select("id, entreprise_id, nom, nature, ville, quartier, repere, code_court").order("nom");
  return demander<Lieu[]>(qui.entrepriseId ? q.eq("entreprise_id", qui.entrepriseId) : q.eq("user_id", qui.userId));
}

export const enregistrerLieu = (
  client: object,
  l: { nom: string; nature: "adresse" | "retrait"; lat: number; lng: number; precision?: number; ville: string; quartier: string; repere: string; entrepriseId: string | null },
) =>
  demander<string>(
    schema(client, "socle").rpc("enregistrer_lieu", {
      p_nom: l.nom.trim(),
      p_nature: l.nature,
      p_lat: l.lat,
      p_lng: l.lng,
      p_precision: l.precision ?? null,
      p_ville: l.ville.trim() || null,
      p_quartier: l.quartier.trim() || null,
      p_repere: l.repere.trim() || null,
      p_entreprise: l.entrepriseId,
    }),
  );
