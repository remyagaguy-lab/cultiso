import depart from "../../supabase/donnees/referentiel-depart.json";

export interface LigneBudget { libelle: string; montant: number }
/** Les dépenses d'un cycle, de la plus grosse à la plus petite. Les achats qui durent (bâtiment, pompe) sont à part. */
export function budgetDepart(code: string, echelle = 1): { lignes: LigneBudget[]; durables: LigneBudget[]; total: number } {
  const s = depart.speculations.find((x) => x.code === code);
  const compter = (classe: string) => (s?.charges ?? []).filter((c) => c.classe === classe).map((c) => ({ libelle: c.libelle, montant: Math.round(c.quantite * c.prix_reference * echelle) })).sort((a, b) => b.montant - a.montant);
  const lignes = compter("exploitation");
  return { lignes, durables: compter("investissement"), total: lignes.reduce((t, l) => t + l.montant, 0) };
}
