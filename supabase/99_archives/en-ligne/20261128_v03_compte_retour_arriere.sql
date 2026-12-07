-- Retour arrière du schéma « compte » (20261128150000) : les soldes des portefeuilles retournent chez le propriétaire de l'entreprise
-- (auth.users.raw_app_meta_data.tokens_balance, somme de ses portefeuilles), puis le schéma est supprimé.
-- DONNÉES PERDUES : le grand livre des mouvements et les abonnements. Sauvegarder avant tout usage en ligne. Rejouable.
-- debiter_credits n'a jamais été supprimée : l'ancien code fonctionne tout de suite après.
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $$
BEGIN
  IF to_regclass('compte.portefeuilles') IS NOT NULL THEN
    UPDATE auth.users u
       SET raw_app_meta_data = jsonb_set(COALESCE(u.raw_app_meta_data, '{}'::jsonb), '{tokens_balance}', to_jsonb(s.total))
      FROM (SELECT e.proprietaire_id AS user_id, SUM(p.solde)::INTEGER AS total
              FROM compte.portefeuilles p JOIN core.entreprises e ON e.id = p.entreprise_id
             GROUP BY e.proprietaire_id) s
     WHERE u.id = s.user_id;
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('core.entreprises') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS entreprises_portefeuille ON core.entreprises;
  END IF;
END $$;
DROP SCHEMA IF EXISTS compte CASCADE;
COMMENT ON FUNCTION public.debiter_credits(UUID, INTEGER) IS NULL;

COMMIT;
