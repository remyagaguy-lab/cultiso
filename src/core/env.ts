/**
 * Lecture des variables serveur Supabase.
 * L'accès direct par nom (`process.env.<NOM>`) permet à Vite (`vinext`) d'inliner
 * `NEXT_PUBLIC_*` dans le bundle Worker tout en lisant les secrets au runtime.
 */
export type VariableSupabaseServeur =
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
  | "SUPABASE_SERVICE_ROLE_KEY";

export function variableServeur(nom: VariableSupabaseServeur): string {
  const valeur =
    nom === "NEXT_PUBLIC_SUPABASE_URL"
      ? process.env.NEXT_PUBLIC_SUPABASE_URL
      : nom === "NEXT_PUBLIC_SUPABASE_ANON_KEY"
        ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        : process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!valeur) throw new Error(`${nom} n'est pas définie sur le serveur.`);
  return valeur;
}
