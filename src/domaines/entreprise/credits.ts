/**
 * Les crédits simples (Phase 2, socle commun) : lecture du barème indicatif posé dans
 * `socle.parametres` par la migration socle_commun. Les montants ne sont pas fixés (décision du 20/12/2026) :
 * ce sont des valeurs de travail, affichées comme « indicatif » et jamais débitées ici.
 * Le débit réel reste celui de `compte.debiter` (consommation constatée).
 */
import { schema } from "@/core/schema-core";

export const ACTIONS_CREDIT = ["question", "analyse", "photo"] as const;
export type ActionCredit = (typeof ACTIONS_CREDIT)[number];

export const CLE_PARAMETRE_CREDIT: Record<ActionCredit, string> = {
  question: "credit_question",
  analyse: "credit_analyse",
  photo: "credit_photo",
};

export const LIBELLE_ACTION_CREDIT: Record<ActionCredit, string> = {
  question: "Une question",
  analyse: "Une analyse ou une simulation",
  photo: "La lecture d'une photo",
};

/** Repli si la ligne de paramètre manque (migration non appliquée ou paramètre retiré). */
export const COUT_INDICATIF: Record<ActionCredit, number> = { question: 1, analyse: 5, photo: 3 };

function lireNombre(valeur: unknown): number | null {
  const n = typeof valeur === "number" ? valeur : typeof valeur === "string" && valeur.trim() !== "" ? Number(valeur) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Lit le barème dans `socle.parametres`, avec le repli indicatif si la base ne le donne pas. */
export async function lireBaremeCredits(client: object): Promise<Record<ActionCredit, number>> {
  const { data, error } = await schema(client, "socle")
    .from("parametres")
    .select("cle, valeur")
    .in("cle", Object.values(CLE_PARAMETRE_CREDIT));
  if (error) throw new Error(error.message);
  const lignes = (data ?? []) as { cle: string; valeur: unknown }[];
  const resultat = { ...COUT_INDICATIF };
  for (const action of ACTIONS_CREDIT) {
    const ligne = lignes.find((l) => l.cle === CLE_PARAMETRE_CREDIT[action]);
    const n = ligne ? lireNombre(ligne.valeur) : null;
    if (n !== null) resultat[action] = n;
  }
  return resultat;
}

/** Phrase affichée avant une action chère (ou dans le compte) — jamais un montant garanti. */
export function phraseCoutIndicatif(action: ActionCredit, bareme: Record<ActionCredit, number>): string {
  return `${LIBELLE_ACTION_CREDIT[action]} : environ ${bareme[action]} crédit${bareme[action] > 1 ? "s" : ""} (indicatif)`;
}
