/**
 * Espaces et contextes de Cultiso dans lesquels Cultisia peut être appelée.
 * Le contexte détermine les expertises par défaut et les outils permis.
 */
export const MODULES = ["cultisia", "accueil", "gestion", "projets", "marche", "experts", "cours-des-prix"] as const;

export type Module = (typeof MODULES)[number];

export function estModule(valeur: unknown): valeur is Module {
  return typeof valeur === "string" && (MODULES as readonly string[]).includes(valeur);
}

/** Convertit une valeur libre ou un ancien nom enregistré (`cultiplan`, `cultima`, `cultiseil`) vers les noms courants. */
export function versModule(valeur: unknown): Module {
  if (estModule(valeur)) return valeur;
  if (valeur === "cultiplan") return "projets";
  if (valeur === "cultima") return "gestion";
  if (valeur === "cultiseil") return "experts";
  if (valeur === "cultishop") return "cours-des-prix";
  return "cultisia";
}
