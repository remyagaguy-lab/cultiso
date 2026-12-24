/**
 * Le panier : gardé sur l'appareil, un par compte (deux personnes sur le même téléphone ne le mélangent pas).
 * Son identifiant part avec la commande : la renvoyer après une coupure ne commande pas deux fois.
 */
import type { OffreCatalogue, Palier } from "./commerce";

export interface ArticlePanier {
  offreId: string;
  vendeurId: string;
  vendeur: string;
  titre: string;
  unite: string;
  prixUnitaire: number;
  paliers: Palier[];
  quantite: number;
  minimum: number;
  reste: number;
  retrait: boolean;
  livraison: boolean;
  froid: boolean;
  vivant: boolean;
  /** Poids d'une unité en kg, quand elle se pèse. */
  poidsKg: number | null;
}

export interface Panier {
  id: string;
  articles: ArticlePanier[];
}

export const clePanier = (userId: string | null) => `cultiso_panier_${userId ?? "visiteur"}`;
export const panierVide = (id: string): Panier => ({ id, articles: [] });

export function lirePanier(texte: string | null, nouvelId: string): Panier {
  try {
    const p = JSON.parse(texte ?? "") as Panier;
    if (typeof p.id === "string" && Array.isArray(p.articles) && p.articles.every((a) => typeof a.offreId === "string" && a.quantite > 0)) return p;
  } catch {
    // Panier absent ou abîmé : on repart d'un panier vide.
  }
  return panierVide(nouvelId);
}

export function prixPour(prix: number, paliers: readonly Palier[], quantite: number): number {
  let choisi: Palier | null = null;
  for (const p of paliers) if (p.a_partir_de <= quantite && (!choisi || p.a_partir_de > choisi.a_partir_de)) choisi = p;
  return choisi ? choisi.prix : prix;
}

/** Change le panier, donc change aussi son identifiant : un panier modifié est une autre demande. */
export function poserArticle(panier: Panier, offre: OffreCatalogue, quantite: number, nouvelId: string): Panier {
  const autres = panier.articles.filter((a) => a.offreId !== offre.id);
  if (quantite <= 0) return { id: nouvelId, articles: autres };
  return {
    id: nouvelId,
    articles: [
      ...autres,
      {
        offreId: offre.id,
        vendeurId: offre.entreprise_id,
        vendeur: offre.vendeur,
        titre: offre.titre,
        unite: offre.unite,
        prixUnitaire: offre.prix_unitaire,
        paliers: offre.paliers,
        quantite: Math.min(Math.max(quantite, offre.minimum), offre.reste),
        minimum: offre.minimum,
        reste: offre.reste,
        retrait: offre.retrait,
        livraison: offre.livraison,
        froid: offre.froid,
        vivant: offre.vivant,
        poidsKg: offre.unite_base === "kg" ? Number(offre.facteur_base) : null,
      },
    ],
  };
}

export function changerQuantite(panier: Panier, offreId: string, quantite: number, nouvelId: string): Panier {
  return {
    id: nouvelId,
    articles: panier.articles
      .map((a) => (a.offreId === offreId ? { ...a, quantite: Math.min(quantite, a.reste) } : a))
      .filter((a) => a.quantite > 0),
  };
}

export interface GroupeVendeur {
  vendeurId: string;
  vendeur: string;
  articles: ArticlePanier[];
  total: number;
  poidsKg: number | null;
  froid: boolean;
  vivant: boolean;
}

/** Une commande par vendeur : le panier se lit déjà comme cela. */
export function parVendeur(articles: readonly ArticlePanier[]): GroupeVendeur[] {
  const groupes = new Map<string, GroupeVendeur>();
  for (const a of articles) {
    const g = groupes.get(a.vendeurId) ?? { vendeurId: a.vendeurId, vendeur: a.vendeur, articles: [], total: 0, poidsKg: null, froid: false, vivant: false };
    g.articles.push(a);
    g.total += a.quantite * prixPour(a.prixUnitaire, a.paliers, a.quantite);
    if (a.poidsKg !== null) g.poidsKg = (g.poidsKg ?? 0) + a.poidsKg * a.quantite;
    g.froid ||= a.froid;
    g.vivant ||= a.vivant;
    groupes.set(a.vendeurId, g);
  }
  return [...groupes.values()].map((g) => ({ ...g, total: Math.round(g.total) }));
}

export function remisesPossibles(articles: readonly ArticlePanier[]): { retrait: boolean; livraison: boolean } {
  return { retrait: articles.length > 0 && articles.every((a) => a.retrait), livraison: articles.length > 0 && articles.every((a) => a.livraison) };
}
