-- Équipe du site : qui entre dans /admin, et avec quel rôle.
-- Le contenu du site (articles, pages, aide, photos, PDF, messages) n'est PAS ici : il vit sur Cloudflare, dans D1 et R2
-- (cloudflare/d1/migrations, décision de Remyaga du 23/12/2026). Supabase garde les comptes, la gestion, les calculs et Cultisia.
-- Cette migration ne dépend pas de 20261222130000_socle_commun.sql.
-- Trois rôles : super_admin (tous les droits, seul à nommer ou retirer un admin, jamais donné ni retiré depuis l'application),
-- admin, redaction.
-- Super admin : supabase/donnees/ajouter-admin-site.sql (à lancer à la main).

CREATE SCHEMA IF NOT EXISTS site;

-- 1. L'équipe du site
CREATE TABLE site.equipe (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'redaction' CHECK (role IN ('super_admin', 'admin', 'redaction')),
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 80),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE FUNCTION site.role_courant() RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT role FROM site.equipe WHERE user_id = auth.uid();
$$;
CREATE FUNCTION site.est_equipe() RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM site.equipe WHERE user_id = auth.uid());
$$;
CREATE FUNCTION site.est_admin() RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM site.equipe WHERE user_id = auth.uid() AND role IN ('super_admin', 'admin'));
$$;
CREATE FUNCTION site.est_super_admin() RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM site.equipe WHERE user_id = auth.uid() AND role = 'super_admin');
$$;

-- Ajouter un membre par son adresse : le compte doit déjà exister. Un admin donne la rédaction, le super admin donne aussi « admin ».
CREATE FUNCTION site.ajouter_membre(p_email TEXT, p_nom TEXT, p_role TEXT) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE cible UUID;
BEGIN
  IF NOT site.est_admin() THEN RAISE EXCEPTION 'Réservé à un admin.' USING ERRCODE = '42501'; END IF;
  SELECT id INTO cible FROM auth.users WHERE lower(email) = lower(btrim(p_email));
  IF cible IS NULL THEN RAISE EXCEPTION 'Aucun compte Cultiso avec cette adresse.' USING ERRCODE = 'P0002'; END IF;
  IF cible = auth.uid() THEN RAISE EXCEPTION 'Tu ne peux pas changer ton propre accès.' USING ERRCODE = 'P0001'; END IF;
  IF p_role IS NULL OR p_role NOT IN ('admin', 'redaction') THEN RAISE EXCEPTION 'Ce rôle ne se donne pas ici.' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM site.equipe WHERE user_id = cible AND role = 'super_admin')
    OR (NOT site.est_super_admin() AND (p_role = 'admin' OR EXISTS (SELECT 1 FROM site.equipe WHERE user_id = cible AND role = 'admin')))
  THEN RAISE EXCEPTION 'Réservé au super admin.' USING ERRCODE = '42501'; END IF;
  INSERT INTO site.equipe (user_id, role, nom) VALUES (cible, p_role, p_nom)
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, nom = EXCLUDED.nom;
END $$;

-- 2. Journal : qui a fait quoi dans l'administration. Personne ne peut l'écrire ni l'effacer depuis l'application.
CREATE TABLE site.journal (
  id BIGSERIAL PRIMARY KEY,
  le TIMESTAMPTZ NOT NULL DEFAULT now(),
  par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  objet TEXT NOT NULL,
  cible TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_journal_le ON site.journal (le DESC);

CREATE FUNCTION site.noter(p_action TEXT, p_objet TEXT, p_cible TEXT, p_detail TEXT DEFAULT '') RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO site.journal (par, action, objet, cible, detail)
  VALUES (auth.uid(), p_action, p_objet, left(COALESCE(p_cible, ''), 200), left(COALESCE(p_detail, ''), 500));
$$;

CREATE FUNCTION site.journaliser() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  n JSONB := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END;
  a JSONB := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END;
  v_action TEXT := CASE TG_OP WHEN 'INSERT' THEN 'cree' WHEN 'UPDATE' THEN 'modifie' ELSE 'supprime' END;
  v_detail TEXT := '';
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF n = a THEN RETURN NULL; END IF;
    IF n ->> 'statut' IS DISTINCT FROM a ->> 'statut' THEN
      v_action := 'statut';
      v_detail := (a ->> 'statut') || ' -> ' || (n ->> 'statut');
    END IF;
  END IF;
  PERFORM site.noter(v_action, TG_TABLE_NAME, COALESCE(n, a) ->> 'nom', v_detail);
  RETURN NULL;
END;
$$;
CREATE TRIGGER journaliser AFTER INSERT OR UPDATE OR DELETE ON site.equipe FOR EACH ROW EXECUTE FUNCTION site.journaliser();
CREATE TRIGGER journaliser AFTER UPDATE OF statut ON compte.demandes_demo FOR EACH ROW EXECUTE FUNCTION site.journaliser();

-- 3. Les demandes de démo deviennent lisibles par l'équipe du site
ALTER TABLE compte.demandes_demo ADD COLUMN note_interne TEXT NOT NULL DEFAULT '' CHECK (length(note_interne) <= 2000);
CREATE POLICY equipe_lit ON compte.demandes_demo FOR SELECT TO authenticated USING ((SELECT site.est_equipe()));
CREATE POLICY equipe_suit ON compte.demandes_demo FOR UPDATE TO authenticated
  USING ((SELECT site.est_equipe())) WITH CHECK ((SELECT site.est_equipe()));
GRANT SELECT ON compte.demandes_demo TO authenticated;
GRANT UPDATE (statut, note_interne) ON compte.demandes_demo TO authenticated;

-- 4. Accès
ALTER TABLE site.equipe ENABLE ROW LEVEL SECURITY;
ALTER TABLE site.journal ENABLE ROW LEVEL SECURITY;
CREATE POLICY equipe_lit ON site.equipe FOR SELECT TO authenticated USING ((SELECT site.est_equipe()));
CREATE POLICY admin_modifie ON site.equipe FOR UPDATE TO authenticated
  USING (user_id <> (SELECT auth.uid()) AND role <> 'super_admin' AND ((SELECT site.est_super_admin()) OR ((SELECT site.est_admin()) AND role = 'redaction')))
  WITH CHECK (role <> 'super_admin' AND ((SELECT site.est_super_admin()) OR ((SELECT site.est_admin()) AND role = 'redaction')));
CREATE POLICY admin_retire ON site.equipe FOR DELETE TO authenticated
  USING (user_id <> (SELECT auth.uid()) AND role <> 'super_admin' AND ((SELECT site.est_super_admin()) OR ((SELECT site.est_admin()) AND role = 'redaction')));
CREATE POLICY admin_lit ON site.journal FOR SELECT TO authenticated USING ((SELECT site.est_admin()));

GRANT USAGE ON SCHEMA site TO authenticated, service_role;
GRANT SELECT ON site.equipe, site.journal TO authenticated;
GRANT UPDATE (role, nom), DELETE ON site.equipe TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA site TO service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA site TO service_role;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA site FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION site.role_courant(), site.est_equipe(), site.est_admin(), site.est_super_admin(), site.ajouter_membre(TEXT, TEXT, TEXT) TO authenticated, service_role;

-- 5. Le schéma devient joignable par l'API (même liste que supabase/config.toml)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
    EXECUTE format($s$ALTER ROLE authenticator IN DATABASE %I SET pgrst.db_schemas =
      'public, graphql_public, socle, ref, org, exploitation, prix, plan, ops, terrain, conseil, compte, ia, site'$s$, current_database());
  END IF;
END $$;
NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
