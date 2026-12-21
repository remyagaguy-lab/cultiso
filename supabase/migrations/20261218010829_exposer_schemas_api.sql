-- Exposition PostgREST des schémas v1, alignée sur supabase/config.toml.
-- L'accès réel reste contrôlé par les GRANT minimaux et les politiques RLS de chaque migration.
ALTER ROLE authenticator IN DATABASE postgres SET pgrst.db_schemas =
  'public, graphql_public, socle, ref, org, exploitation, prix, plan, ops, terrain, conseil, compte, ia';

NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
