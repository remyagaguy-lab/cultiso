// Accès aux schémas de la v0.3 (core, ops, compte) : entreprises, activités, opérations.
// Le fichier de types généré (src/types/supabase.ts) ne décrit que « public » ; ces lignes sont donc typées ici, à la main,
// à partir des vues de la migration 20261128120000. Une seule conversion de client, ici, au lieu d'une par appel.
// Les schémas doivent être exposés par l'API (config.toml en local ; tableau de bord Supabase, Settings > API, en ligne).
import type { SupabaseClient } from "@supabase/supabase-js";

type ClientQuelconque = SupabaseClient<never, never, never>;

/** Ligne de `org.entreprises` (les colonnes lues par Cultisia). */
export interface LigneEntreprise {
  id: string;
  nom: string;
  statut: string;
  region: string | null;
  ville: string | null;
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
  /** Code de `ref.types_operation` (« depense », « recette », « vente », « recolte »…). */
  type_operation: string;
  libelle: string;
  montant: number | null;
  note: string | null;
}

/** Client PostgREST ciblé sur un schéma, sans typage généré (voir l'en-tête). */
export function schema(
  client: SupabaseClient<never, never, never> | object,
  nom: "core" | "ops" | "plan" | "compte" | "conseil" | "org" | "exploitation" | "prix" | "ref" | "ia" | "terrain" | "partage" | "socle" | "marche" | "livraison" | "reseau" | "personne" | "site",
) {
  return (client as ClientQuelconque).schema(nom as never) as unknown as SupabaseClient;
}
