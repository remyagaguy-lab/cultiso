// Logique de lecture du Marché de la démo : boutique reliée au stock, annuaire par type, prix terrain contre référence.
import { entrepriseActive } from "./courante";
import type { BonCommandeLocal, BoutiqueEtatLocal } from "@/lib/local/etat";
import type { CommandeBoutique, Contact, PrixReference, ProduitBoutique, Stock, TypeActivite } from "./types";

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
  return entrepriseActive().marche.prix_references.find((p) => p.produit === produit)?.prix_fcfa_kg;
}

/* ---------- Boutique ---------- */

/** Le stock d'un produit de la boutique : celui de l'activité (produit fini), jamais un chiffre saisi à part. */
export function stockDuProduit(p: ProduitBoutique): Stock | undefined {
  if (!p.activite_id) return undefined;
  return entrepriseActive().ressources.stocks.find((s) => s.activite_id === p.activite_id && s.categorie === "produit_fini");
}

export function prixAffiche(p: ProduitBoutique): { fcfaKg: number; indicatif: boolean } | undefined {
  if (p.prix_fcfa_kg !== undefined) return { fcfaKg: p.prix_fcfa_kg, indicatif: false };
  if (p.prix_indicatif_fcfa_kg !== undefined) return { fcfaKg: p.prix_indicatif_fcfa_kg, indicatif: true };
  return undefined;
}

/** Quantité déjà livrée (sur cet appareil) pour un produit : sert à montrer le stock restant. */
export function kgLivres(produitId: string, livrees: ReadonlySet<string>, commandes: readonly CommandeBoutique[] = entrepriseActive().marche.boutique.commandes): number {
  return commandes.filter((c) => c.produit === produitId && livrees.has(c.id)).reduce((s, c) => s + c.quantite_kg, 0);
}

/** Une commande peut être marquée livrée seulement quand elle est à livrer et pas encore livrée. */
export function peutLivrer(c: CommandeBoutique, livrees: ReadonlySet<string>): boolean {
  return c.statut === "a_livrer" && !livrees.has(c.id);
}

/** Le cycle qui reçoit la recette d'une commande livrée : le cycle en cours de l'activité du produit. */
export function cibleRecette(c: CommandeBoutique, cycleParActivite: (activiteId: string) => string | undefined): string | undefined {
  const produit = entrepriseActive().marche.boutique.produits.find((p) => p.id === c.produit);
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

/* ---------- Enrichissement Cockpit Marché B2B ---------- */

export type StatutDisponibiliteProduit = "en_stock" | "stock_bas" | "a_venir" | "epuise";

export interface ProduitBoutiqueEnrichi {
  produit: ProduitBoutique;
  titreCourt: string;
  conditionnement: string;
  activiteNom: string;
  typeActivite: TypeActivite | "autre";
  stock: Stock | undefined;
  stockInitialKg: number | null;
  sortiKg: number;
  stockRestantKg: number | null;
  statutDisponibilite: StatutDisponibiliteProduit;
  prix: { fcfaKg: number; indicatif: boolean; personnalise: boolean } | undefined;
  prixReference: PrixReference | undefined;
  ecartVsRef: EcartPrix | null;
  visible: boolean;
  valeurStockFcfa: number;
  nbCommandes: number;
}

function normaliser(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Retrouve la référence de prix correspondante pour un libellé de boutique (ex. « Gari blanc, sac de 25 kg » -> « Gari »). */
export function trouverReferenceProduit(libelleProduit: string): PrixReference | undefined {
  const cible = normaliser(libelleProduit);
  const refs = entrepriseActive().marche.prix_references;
  return (
    refs.find((r) => cible === normaliser(r.produit)) ??
    refs.find((r) => {
      const motCle = normaliser(r.produit).split(/\s+/)[0];
      return motCle.length >= 4 && cible.includes(motCle);
    })
  );
}

function decouperLibelleProduit(libelle: string): { titreCourt: string; conditionnement: string } {
  const parts = libelle.split(",").map((x) => x.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { titreCourt: parts[0], conditionnement: parts.slice(1).join(", ") };
  }
  return { titreCourt: libelle, conditionnement: "Vente au kg (vrac)" };
}

export function enrichirProduitsBoutique(
  produits: readonly ProduitBoutique[],
  commandes: readonly CommandeBoutique[],
  livrees: ReadonlySet<string>,
  boutiqueLocale?: BoutiqueEtatLocal,
): ProduitBoutiqueEnrichi[] {
  const ent = entrepriseActive();
  const prixPerso = boutiqueLocale?.prixPersonnalises ?? {};
  const masques = boutiqueLocale?.masques ?? {};

  return produits.map((p) => {
    const { titreCourt, conditionnement } = decouperLibelleProduit(p.libelle);
    const activite = p.activite_id ? ent.activites.find((a) => a.id === p.activite_id) : undefined;
    const stock = stockDuProduit(p);
    const sortiKg = kgLivres(p.id, livrees, commandes);
    const stockInitialKg = stock ? stock.quantite : null;
    const stockRestantKg = stock ? Math.max(0, stock.quantite - sortiKg) : null;

    let statutDisponibilite: StatutDisponibiliteProduit = "a_venir";
    if (stock && stockRestantKg !== null) {
      if (stockRestantKg <= 0) statutDisponibilite = "epuise";
      else if (stock.seuil_alerte !== undefined && stockRestantKg <= stock.seuil_alerte) statutDisponibilite = "stock_bas";
      else statutDisponibilite = "en_stock";
    }

    const prixBase = prixAffiche(p);
    const prixOverride = prixPerso[p.id];
    const prix =
      prixOverride !== undefined && prixOverride > 0
        ? { fcfaKg: prixOverride, indicatif: false, personnalise: true }
        : prixBase
          ? { ...prixBase, personnalise: false }
          : undefined;

    const ref = trouverReferenceProduit(p.libelle);
    const ecartVsRef = prix && ref ? ecartPrix(prix.fcfaKg, ref.prix_fcfa_kg) : null;
    const visible = !masques[p.id];
    const valeurStockFcfa = stockRestantKg !== null && prix ? stockRestantKg * prix.fcfaKg : 0;
    const nbCommandes = commandes.filter((c) => c.produit === p.id).length;

    return {
      produit: p,
      titreCourt,
      conditionnement,
      activiteNom: activite?.nom ?? "Production",
      typeActivite: activite?.type_activite ?? "autre",
      stock,
      stockInitialKg,
      sortiKg,
      stockRestantKg,
      statutDisponibilite,
      prix,
      prixReference: ref,
      ecartVsRef,
      visible,
      valeurStockFcfa,
      nbCommandes,
    };
  });
}

export interface EtatEffectifCommande {
  statut: "nouvelle" | "a_livrer" | "livree";
  /** 0 = Reçue, 1 = Confirmée, 2 = Livrée, 3 = Recette notée */
  etapeIndex: number;
  recetteNotee: boolean;
  peutConfirmer: boolean;
  peutLivrer: boolean;
}

export function statutEffectifCommande(
  c: CommandeBoutique,
  livrees: ReadonlySet<string>,
  confirmations: ReadonlySet<string>,
  notees: ReadonlySet<string>,
): EtatEffectifCommande {
  const estLivree = livrees.has(c.id) || c.statut === "livree";
  const estRecetteNotee = estLivree && notees.has(c.id);
  const estConfirmee = estLivree || c.statut === "a_livrer" || confirmations.has(c.id);

  if (estLivree) {
    return {
      statut: "livree",
      etapeIndex: estRecetteNotee ? 3 : 2,
      recetteNotee: estRecetteNotee,
      peutConfirmer: false,
      peutLivrer: false,
    };
  }
  if (estConfirmee) {
    return {
      statut: "a_livrer",
      etapeIndex: 1,
      recetteNotee: false,
      peutConfirmer: false,
      peutLivrer: true,
    };
  }
  return {
    statut: "nouvelle",
    etapeIndex: 0,
    recetteNotee: false,
    peutConfirmer: true,
    peutLivrer: false,
  };
}

export function commandesLocalesEnBoutique(bons: readonly BonCommandeLocal[]): CommandeBoutique[] {
  return bons.map((b) => ({
    id: b.id,
    jour: 0,
    client: b.client,
    produit: b.produitId,
    quantite_kg: b.quantiteKg,
    montant_fcfa: b.montantFcfa,
    statut: b.mode === "devis" ? "nouvelle" : "a_livrer",
  }));
}

export interface ContactAnnuaireEnrichi {
  contact: Contact;
  nomAffiche: string;
  groupe: GroupeContact;
  libelleType: string;
  initiales: string;
  specialites: string[];
  pertinenceStockBas: boolean;
  motifPertinence?: string;
}

const SPECIALITES_PAR_TYPE: Record<string, string[]> = {
  fournisseur_aliments: ["Aliments démarrage & finition", "Sacs 50 kg", "Commandes sur devis"],
  couvoir: ["Poussins d'un jour", "Souches chair", "Réservation par bande"],
  veterinaire: ["Santé animale", "Prophylaxie", "Orientation Experts Cultiso"],
  acheteur: ["Achat en gros", "Restauration & négoce", "Enlèvement ou livraison"],
  transport: ["Produits frais", "Collecte ferme → marché", "Courses régionales"],
  operateur_drone: ["Cartographie de parcelles", "Suivi végétatif", "Import dans Terrain"],
};

export function enrichirAnnuaire(contacts: readonly Contact[], stocksBas: readonly Stock[]): ContactAnnuaireEnrichi[] {
  const stockAlimentBas = stocksBas.find((s) => /aliment|intrant|npk/i.test(s.libelle));

  return contacts.map((c) => {
    const nomAffiche = c.nom.replace(/\s*\((fictif|fictive)\)/i, "").trim();
    const mots = nomAffiche.split(/\s+/).filter((m) => m.length > 2 && !/^(de|du|la|le|des|d')$/i.test(m));
    const initiales =
      mots.length >= 2
        ? `${mots[0][0]}${mots[1][0]}`.toUpperCase()
        : nomAffiche.slice(0, 2).toUpperCase();

    const estFournisseurAliment = c.type === "fournisseur_aliments" && Boolean(stockAlimentBas);
    return {
      contact: c,
      nomAffiche,
      groupe: groupeDe(c),
      libelleType: LIBELLE_TYPE_CONTACT[c.type] ?? c.type,
      initiales,
      specialites: SPECIALITES_PAR_TYPE[c.type] ?? ["Partenaire agricole"],
      pertinenceStockBas: estFournisseurAliment,
      motifPertinence: estFournisseurAliment && stockAlimentBas ? `Utile pour renouveler : ${stockAlimentBas.libelle}` : undefined,
    };
  });
}
