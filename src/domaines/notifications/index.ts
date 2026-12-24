/** Les notifications d'un compte (`compte.notifications`) : écrites par le relais des signaux, lues et marquées lues ici. */
import { schema } from "@/core/schema-core";

export interface Notification {
  id: string;
  type: string;
  titre: string;
  corps: string | null;
  lien: string | null;
  lue_le: string | null;
  cree_le: string;
}

/** Sans réseau, ou tant que la table n'est pas en ligne : une liste vide, jamais une erreur à l'écran. */
export async function lireNotifications(client: object, limite = 20): Promise<Notification[]> {
  const { data, error } = await schema(client, "compte").from("notifications").select("id, type, titre, corps, lien, lue_le, cree_le").order("cree_le", { ascending: false }).limit(limite);
  return error ? [] : ((data ?? []) as Notification[]);
}

export async function marquerLues(client: object, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await schema(client, "compte").from("notifications").update({ lue_le: new Date().toISOString() }).in("id", ids).is("lue_le", null);
}
