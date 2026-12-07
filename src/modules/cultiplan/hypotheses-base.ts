// Rangement des hypothèses de calcul d'un plan dans plan.hypotheses : une rangée par clé, avec son origine.
// Une valeur nulle n'a pas de rangée (« non renseigné ») ; le schéma des hypothèses redonne alors sa valeur par défaut.
import type { ClientBase } from "@/core/exploitation";
import type { Json } from "@/types/supabase";
import { erreurBase } from "./erreurs";

/** Nom du champ dans le code → clé en base. */
export const CLES_HYPOTHESES = {
  horizonAnnees: "calcul.horizon_annees",
  horizonMois: "calcul.horizon_mois",
  horizonCycles: "calcul.horizon_cycles",
  montee: "calcul.montee",
  tauxActualisation: "calcul.taux_actualisation",
  hausseCharges: "calcul.hausse_charges",
  haussePrix: "calcul.hausse_prix",
  prelevementsAnnuels: "calcul.prelevements_annuels",
  revenusExterieursAnnuels: "calcul.revenus_exterieurs_annuels",
  salairesAnnuels: "calcul.salaires_annuels",
  impotsAnnuels: "calcul.impots_annuels",
  ecartsScenarios: "calcul.ecarts_scenarios",
  baissePrixBas: "calcul.baisse_prix_bas",
} as const;
type Champ = keyof typeof CLES_HYPOTHESES;

const CHAMP_DE_CLE = new Map<string, string>(Object.entries(CLES_HYPOTHESES).map(([champ, cle]) => [cle, champ]));

/** Rangées lues en base → objet à passer au schéma des hypothèses. */
export function depuisRangees(rangees: { cle: string; valeur: Json }[]): Record<string, unknown> {
  return Object.fromEntries(rangees.flatMap((r) => (CHAMP_DE_CLE.has(r.cle) ? [[CHAMP_DE_CLE.get(r.cle)!, r.valeur]] : [])));
}

export interface CibleHypotheses {
  entrepriseId: string;
  versionId: string;
}

/**
 * Écrit les champs `champs` de `hypotheses` : une rangée par valeur, aucune pour une valeur nulle.
 * `saisis` : les champs donnés par la personne (confirmés) ; les autres sont des valeurs par défaut ou du référentiel.
 */
export async function ecrireHypotheses(
  client: ClientBase,
  cible: CibleHypotheses,
  hypotheses: Partial<Record<Champ, unknown>>,
  champs: readonly string[],
  saisis: ReadonlySet<string>,
): Promise<void> {
  const concernes = champs.filter((c): c is Champ => c in CLES_HYPOTHESES);
  const table = () => client.schema("plan").from("hypotheses");
  const pleins = concernes.filter((c) => hypotheses[c] !== null && hypotheses[c] !== undefined);
  const vides = concernes.filter((c) => !pleins.includes(c));
  if (vides.length > 0) {
    const sup = await table().delete().eq("version_id", cible.versionId).in("cle", vides.map((c) => CLES_HYPOTHESES[c]));
    if (sup.error) throw erreurBase(sup.error);
  }
  if (pleins.length > 0) {
    const ecriture = await table().upsert(
      pleins.map((c) => ({
        entreprise_id: cible.entrepriseId,
        version_id: cible.versionId,
        temps: 5,
        cle: CLES_HYPOTHESES[c],
        valeur: hypotheses[c] as NonNullable<Json>,
        origine: saisis.has(c) ? "saisie" : c === "montee" ? "reference" : "estimation",
        confirmee: saisis.has(c),
      })),
      { onConflict: "version_id,cle" },
    );
    if (ecriture.error) throw erreurBase(ecriture.error);
  }
}

export const CHAMPS_HYPOTHESES = Object.keys(CLES_HYPOTHESES);
