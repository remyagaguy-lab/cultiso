-- Cette fonction est une fonction de déclencheur, pas une RPC destinée aux clients.
-- Révoquer l'appel direct ne change pas son exécution par le déclencheur sur public.cultisos.
DO $$
BEGIN
  IF to_regprocedure('public.handle_new_cultiso()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.handle_new_cultiso() FROM PUBLIC, anon, authenticated;
  END IF;
END;
$$;
