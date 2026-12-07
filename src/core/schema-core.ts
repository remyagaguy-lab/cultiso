// Accès aux schémas de la v0.3 (core, ops, compte) : entreprises, activités, opérations.
// Le fichier de types généré (src/types/supabase.ts) ne décrit que « public » ; ces lignes sont donc typées ici, à la main,
// à partir des vues de la migration 20261128120000. Une seule conversion de client, ici, au lieu d'une par appel.
// Les schémas doivent être exposés par l'API (config.toml en local ; tableau de bord Supabase, Settings > API, en ligne).
import type { SupabaseClient } from "@supabase/supabase-js";

type ClientQuelconque = SupabaseClient<never, never, never>;

/** Ligne de `core.entreprises`. */
export interface LigneEntreprise {
  id: string;
  nom: string;
  lieu: string | null;
  statut: string;
  proprietaire_id: string;
  domaine: string | null;
  surface: number | null;
  surface_unite: string | null;
}

/** Ligne de `core.activites` (les colonnes lues par le socle). */
export interface LigneActivite {
  id: string;
  entreprise_id: string;
  speculation_code: string | null;
  nom: string | null;
  taille: number;
  taille_unite: string;
  date_demarrage: string | null;
  created_at: string;
}

/** Ligne de `ops.operations` (les colonnes lues par Cultisia). */
export interface LigneOperation {
  date_operation: string;
  type: "depense" | "recette" | "transfert_interne" | "observation";
  libelle: string;
  montant: number | null;
  note: string | null;
  donnees: Record<string, unknown>;
}

/** Client PostgREST ciblé sur un schéma, sans typage généré (voir l'en-tête). */
export function schema(client: SupabaseClient<never, never, never> | object, nom: "core" | "ops" | "plan" | "compte" | "conseil") {
  return (client as ClientQuelconque).schema(nom as never) as unknown as SupabaseClient;
}
