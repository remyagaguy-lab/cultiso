import type { OffreCatalogue } from "./commerce";
import { prixPour } from "./panier";

export interface LigneListe {
  produit_id: string;
  produit: string;
  quantite: number;
  unite: string;
}

/**
 * Pour chaque produit de la liste, l'offre du jour la moins chère qui a la quantité entière, dans la même mesure et déjà disponible.
 * On ne partage pas entre deux vendeurs et on n'arrondit pas en silence : sinon le produit est dit absent.
 */
export function choisirOffres(lignes: readonly LigneListe[], offres: readonly OffreCatalogue[]): { pris: { offre: OffreCatalogue; quantite: number }[]; absents: string[] } {
  const pris: { offre: OffreCatalogue; quantite: number }[] = [];
  const absents: string[] = [];
  for (const l of lignes) {
    const possibles = offres
      .filter((o) => o.produit_id === l.produit_id && o.unite === l.unite && o.nature === "lot" && o.reste >= l.quantite && o.minimum <= l.quantite && !pris.some((p) => p.offre.id === o.id))
      .sort((a, b) => prixPour(a.prix_unitaire, a.paliers, l.quantite) - prixPour(b.prix_unitaire, b.paliers, l.quantite));
    if (possibles[0]) pris.push({ offre: possibles[0], quantite: l.quantite });
    else absents.push(l.produit);
  }
  return { pris, absents };
}
