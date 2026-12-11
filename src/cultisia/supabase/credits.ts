/**
 * Crédits Cultisia par ENTREPRISE (schéma `compte`, v0.3) : portefeuille, mouvements en insertion seule.
 * Lecture et débit avec la clé de service, côté serveur uniquement ; le débit passe par la fonction SQL `compte.debiter`,
 * atomique et réservée au rôle serveur. Sans entreprise, la fonction retombe sur l'ancien solde personnel
 * (`auth.users.raw_app_meta_data.tokens_balance`, fonction `compte.debiter_personnel`).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { schema } from "@/core/schema-core";
import type { ServiceCredits } from "../credits";

export class CreditsSupabase implements ServiceCredits {
  constructor(private readonly admin: SupabaseClient) {}

  async solde(utilisateurId: string, entrepriseId?: string): Promise<number> {
    const { data, error } = await schema(this.admin, "compte").rpc("solde", { p_user: utilisateurId, p_entreprise: entrepriseId ?? null });
    if (error) throw error;
    return Number(data);
  }

  async debiter(utilisateurId: string, jetons: number, entrepriseId?: string): Promise<number> {
    const { data, error } = await schema(this.admin, "compte").rpc("debiter", {
      p_user: utilisateurId,
      p_montant: Math.ceil(jetons),
      p_entreprise: entrepriseId ?? null,
      p_motif: "conversation",
    });
    if (error) throw error;
    return Number(data);
  }
}
