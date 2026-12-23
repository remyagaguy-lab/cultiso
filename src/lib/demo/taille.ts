import { UNITES_TAILLE } from "@/domaines/entreprise/intentions";

const SINGULIER: Record<string, string> = { ha: "hectare", tete: "tête", t: "tonne", l: "litre", kg: "kilogramme", unite: "unité" };

/** Une taille comme on la dit : « 1 hectare », « 500 têtes ». Vide quand la personne ne l'a pas encore donnée. */
export function libelleTaille(taille: { valeur: number; unite: string } | undefined): string {
  if (!taille || !(taille.valeur > 0)) return "";
  const unite = (taille.valeur < 2 && SINGULIER[taille.unite]) || (UNITES_TAILLE.find((u) => u.valeur === taille.unite)?.libelle ?? taille.unite);
  return `${taille.valeur.toLocaleString("fr-FR")} ${unite}`.trim();
}
