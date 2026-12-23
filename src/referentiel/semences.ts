/**
 * Semences, engrais et sol par canton : lecture de `ref.varietes` et `ref.cantons` (migration 20261222120000).
 * Fonctions pures et types écrits à la main (le fichier généré ne décrit que « public »).
 */
import { lireSol, type LectureSol } from "@/domaines/terrain/interpretation";
import type { SolMesure } from "@/domaines/terrain/types";

export interface Variete {
  id: number;
  culture: string;
  variete: string;
  type_variete: string | null;
  zones: string[];
  pluie_mm_an: string | null;
  semence_par_ha: string | null;
  unite_semence: string | null;
  ecartement: string | null;
  periode_semis: string | null;
  duree_cycle: string | null;
  /** Maximum en essai : jamais un rendement attendu. */
  rendement_potentiel_t_ha: string | null;
  engrais: string | null;
  a_verifier: string | null;
  source: string;
  statut: string;
}

export interface CantonResume {
  code: string;
  region: string;
  prefecture: string;
  nom: string;
}

export interface Canton extends CantonResume {
  zone_production: string;
  zone_secondaire: string | null;
  part_zone_pct: number | null;
  population_2022: number | null;
  superficie_ha: number;
  part_cultivee_pct: number | null;
  ph: number | null;
  carbone_g_kg: number | null;
  azote_g_kg: number | null;
  phosphore_ppm: number | null;
  potassium_ppm: number | null;
  argile_pct: number | null;
  sable_pct: number | null;
  reserve_utile_mm_30cm: number | null;
  carbone_incertain: boolean | null;
}

export const COLONNES_VARIETE =
  "id, culture, variete, type_variete, zones, pluie_mm_an, semence_par_ha, unite_semence, ecartement, periode_semis, duree_cycle, rendement_potentiel_t_ha, engrais, a_verifier, source, statut";
export const COLONNES_CANTON =
  "code, region, prefecture, nom, zone_production, zone_secondaire, part_zone_pct, population_2022, superficie_ha, part_cultivee_pct, ph, carbone_g_kg, azote_g_kg, phosphore_ppm, potassium_ppm, argile_pct, sable_pct, reserve_utile_mm_30cm, carbone_incertain";

export interface ApportEngrais {
  dose: string;
  moment: string | null;
}

/** « dose => moment | dose => moment » en liste d'apports. */
export function lireApports(engrais: string | null): ApportEngrais[] {
  if (!engrais) return [];
  return engrais
    .replace(/^\(kg\/ha\)\s*/, "")
    .replace(/\s*Temps des application\s*:\s*/g, " => ")
    .replace(/\s*Taux d['’]application\s*:\s*/g, " | ")
    .split("|")
    .map((partie) => {
      const [dose, ...reste] = partie.split("=>").map((t) => t.trim());
      return { dose, moment: reste.join(" ").trim() || null };
    })
    .filter((a) => a.dose !== "");
}

/** La brochure colle ses indications bout à bout : on les sépare pour la lecture, sans changer un mot ni un chiffre. */
export function aerer(texte: string | null): string | null {
  if (!texte) return null;
  return texte
    .replace(/(entre lignes?) (?:et )?(?=\d)/g, "$1, ")
    .replace(/(plants?\/poquet) (?=\d)/g, "$1 ; ")
    .replace(/\) (?=\d)/g, ") ; ")
    .replace(/(sèche et humide)\. (?=\d)/g, "$1 ; ");
}

/** Les cultures présentes, celles qui ont le plus de variétés d'abord. */
export function culturesPresentes(varietes: readonly Variete[]): string[] {
  const compte = new Map<string, number>();
  for (const v of varietes) compte.set(v.culture, (compte.get(v.culture) ?? 0) + 1);
  return [...compte.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr")).map(([c]) => c);
}

export const ZONES_CLIMAT = ["savane sèche", "savane humide", "zone forestière", "littoral"] as const;

/** Une fiche sans zone reste visible : on ne sait pas, on ne l'écarte pas. */
export function filtrerVarietes(varietes: readonly Variete[], culture: string | null, zone: string | null): Variete[] {
  return varietes
    .filter((v) => (!culture || v.culture === culture) && (!zone || v.zones.length === 0 || v.zones.includes(zone)))
    .sort((a, b) => a.variete.localeCompare(b.variete, "fr"));
}

/** Le sol du canton lu avec les mêmes seuils que les parcelles de Terrain. */
export function lireSolCanton(c: Canton): LectureSol {
  const proprietes: SolMesure["proprietes"] = {};
  const ajouter = (code: string, unite: string, valeur: number | null) => {
    if (valeur !== null) proprietes[code] = { unite, "0_20": { moyenne: Number(valeur) } };
  };
  ajouter("sable_pct", "%", c.sable_pct);
  ajouter("argile_pct", "%", c.argile_pct);
  ajouter("ph_eau", "pH", c.ph);
  ajouter("carbone_organique_gkg", "g/kg", c.carbone_g_kg);
  ajouter("azote_total_gkg", "g/kg", c.azote_g_kg);
  ajouter("phosphore_mgkg", "mg/kg", c.phosphore_ppm);
  ajouter("potassium_mgkg", "mg/kg", c.potassium_ppm);
  return lireSol({ proprietes } as SolMesure);
}
