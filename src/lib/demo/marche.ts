// Logique de lecture du Marché de la démo : boutique reliée au stock, annuaire par type, prix terrain contre référence.
import { DEMO } from "./index";
import type { CommandeBoutique, Contact, ProduitBoutique, Stock } from "./types";

/* ---------- Prix ---------- */

export interface EcartPrix {
  /** Écart relatif en pourcentage entier (positif : au-dessus de la référence). */
  pct: number;
  sens: "au_dessus" | "au_dessous" | "egal";
  /** Vrai si l'écart est assez grand pour que le prix soit relu avant publication. */
  aRelire: boolean;
}

export const SEUIL_RELECTURE_PCT = 50;

export function ecartPrix(prix: number, reference: number): EcartPrix | null {
  if (!Number.isFinite(prix) || !Number.isFinite(reference) || reference <= 0) return null;
  const pct = Math.round(((prix - reference) / reference) * 100);
  return { pct, sens: pct > 0 ? "au_dessus" : pct < 0 ? "au_dessous" : "egal", aRelire: Math.abs(pct) > SEUIL_RELECTURE_PCT };
}

export function prixReference(produit: string): number | undefined {
  return DEMO.marche.prix_references.find((p) => p.produit === produit)?.prix_fcfa_kg;
}

/* ---------- Boutique ---------- */

/** Le stock d'un produit de la boutique : celui de l'activité (produit fini), jamais un chiffre saisi à part. */
export function stockDuProduit(p: ProduitBoutique): Stock | undefined {
  if (!p.activite_id) return undefined;
  return DEMO.ressources.stocks.find((s) => s.activite_id === p.activite_id && s.categorie === "produit_fini");
}

export function prixAffiche(p: ProduitBoutique): { fcfaKg: number; indicatif: boolean } | undefined {
  if (p.prix_fcfa_kg !== undefined) return { fcfaKg: p.prix_fcfa_kg, indicatif: false };
  if (p.prix_indicatif_fcfa_kg !== undefined) return { fcfaKg: p.prix_indicatif_fcfa_kg, indicatif: true };
  return undefined;
}

/** Quantité déjà livrée (sur cet appareil) pour un produit : sert à montrer le stock restant. */
export function kgLivres(produitId: string, livrees: ReadonlySet<string>, commandes: readonly CommandeBoutique[] = DEMO.marche.boutique.commandes): number {
  return commandes.filter((c) => c.produit === produitId && livrees.has(c.id)).reduce((s, c) => s + c.quantite_kg, 0);
}

/** Une commande peut être marquée livrée seulement quand elle est à livrer et pas encore livrée. */
export function peutLivrer(c: CommandeBoutique, livrees: ReadonlySet<string>): boolean {
  return c.statut === "a_livrer" && !livrees.has(c.id);
}

/** Le cycle qui reçoit la recette d'une commande livrée : le cycle en cours de l'activité du produit. */
export function cibleRecette(c: CommandeBoutique, cycleParActivite: (activiteId: string) => string | undefined): string | undefined {
  const produit = DEMO.marche.boutique.produits.find((p) => p.id === c.produit);
  return produit?.activite_id ? cycleParActivite(produit.activite_id) : undefined;
}

/* ---------- Annuaire ---------- */

export type GroupeContact = "fournisseurs" | "acheteurs" | "prestataires";

export const LIBELLE_GROUPE: Record<GroupeContact, string> = {
  fournisseurs: "Fournisseurs",
  acheteurs: "Acheteurs",
  prestataires: "Prestataires",
};

export const LIBELLE_TYPE_CONTACT: Record<string, string> = {
  fournisseur_aliments: "Fournisseur d'aliments",
  couvoir: "Couvoir",
  veterinaire: "Vétérinaire",
  acheteur: "Acheteur",
  transport: "Transport",
  operateur_drone: "Prestataire d'images de parcelles",
};

const GROUPE_PAR_TYPE: Record<string, GroupeContact> = {
  fournisseur_aliments: "fournisseurs",
  couvoir: "fournisseurs",
  acheteur: "acheteurs",
};

export function groupeDe(c: Contact): GroupeContact {
  return GROUPE_PAR_TYPE[c.type] ?? "prestataires";
}

export function filtrerAnnuaire(contacts: readonly Contact[], groupe: GroupeContact | "tous"): Contact[] {
  return groupe === "tous" ? [...contacts] : contacts.filter((c) => groupeDe(c) === groupe);
}
