-- Cette fonction SECURITY DEFINER n'est appelée que par le déclencheur historique.
-- Son corps qualifie déjà explicitement public.cultiso_members ; fixer le chemin évite
-- qu'un schéma ajouté au search_path puisse influencer son exécution privilégiée.
DO $$
BEGIN
  IF to_regprocedure('public.handle_new_cultiso()') IS NOT NULL THEN
    ALTER FUNCTION public.handle_new_cultiso() SET search_path = pg_catalog, public;
  END IF;
END;
$$;
