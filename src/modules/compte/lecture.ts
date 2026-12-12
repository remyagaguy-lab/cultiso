/**
 * Le compte d'une entreprise (schéma `compte`) : solde de crédits Cultisia, consommation du mois, formule.
 * Lu avec le client de l'utilisateur : la base ne montre le portefeuille qu'au propriétaire et au gérant,
 * et l'abonnement qu'au propriétaire. Ce qu'on ne peut pas lire vaut `null`, jamais zéro.
 */
import { schema } from "@/core/schema-core";

export interface CompteEntreprise {
  solde: number | null;
  consommesCeMois: number;
  formule: string | null;
}

export async function lireCompte(client: object, entrepriseId: string, aujourdhui = new Date()): Promise<CompteEntreprise> {
  const compte = schema(client, "compte");
  const debutDuMois = new Date(Date.UTC(aujourdhui.getUTCFullYear(), aujourdhui.getUTCMonth(), 1)).toISOString();
  const [portefeuille, debits, abonnement] = await Promise.all([
    compte.from("portefeuilles").select("solde").eq("entreprise_id", entrepriseId).maybeSingle(),
    compte.from("mouvements").select("delta").eq("entreprise_id", entrepriseId).lt("delta", 0).gte("created_at", debutDuMois),
    compte.from("abonnements").select("formule").eq("entreprise_id", entrepriseId).neq("statut", "resilie").maybeSingle(),
  ]);
  const erreur = portefeuille.error ?? debits.error ?? abonnement.error;
  if (erreur) throw new Error(erreur.message);
  return {
    solde: portefeuille.data ? Number(portefeuille.data.solde) : null,
    consommesCeMois: ((debits.data ?? []) as { delta: number }[]).reduce((s, m) => s - Number(m.delta), 0),
    formule: (abonnement.data?.formule as string | undefined) ?? null,
  };
}
