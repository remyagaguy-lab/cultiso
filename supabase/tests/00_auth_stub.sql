-- Doublure minimale de Supabase Auth pour tester le schéma socle v1 dans une base isolée.
-- auth.uid() lit l'identifiant posé par le test (SET request.jwt.claim.sub), comme le fait PostgREST.
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
  id UUID PRIMARY KEY, email TEXT, phone TEXT, email_confirmed_at TIMESTAMPTZ, phone_confirmed_at TIMESTAMPTZ,
  raw_app_meta_data JSONB DEFAULT '{}', raw_user_meta_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(), last_sign_in_at TIMESTAMPTZ, banned_until TIMESTAMPTZ
);
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
$$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
