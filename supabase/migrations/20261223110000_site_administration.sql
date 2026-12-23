-- Administration des comptes : chiffres, comptes, entreprises, expertises, crédits, réglages.
-- Suite de 20261223100000_site_equipe.sql. À appliquer APRÈS 20261222130000_socle_commun.sql, qui crée compte.profils.
-- Règle de confidentialité : l'équipe voit des comptes et des usages (dates, nombres, crédits), jamais les dépenses, les
-- ventes, les marges ni les échanges avec Cultisia. Les fonctions ci-dessous ne renvoient aucun de ces montants.

-- 1. Lecture des comptes : réservée aux administrateurs, vérifiée dans chaque fonction.
CREATE FUNCTION site.exiger_admin() RETURNS VOID LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT COALESCE(site.est_admin(), false) THEN RAISE EXCEPTION 'Réservé aux administrateurs.' USING ERRCODE = '42501'; END IF;
END;
$$;

CREATE FUNCTION site.admin_chiffres() RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM site.exiger_admin();
  RETURN jsonb_build_object(
    'comptes', (SELECT count(*) FROM auth.users),
    'comptes_30j', (SELECT count(*) FROM auth.users WHERE created_at > now() - interval '30 days'),
    'actifs_30j', (SELECT count(*) FROM auth.users WHERE last_sign_in_at > now() - interval '30 days'),
    'entreprises', (SELECT count(*) FROM org.entreprises WHERE statut IN ('en_projet', 'active')),
    'projets', (SELECT count(*) FROM plan.projets p JOIN org.entreprises e ON e.id = p.entreprise_id WHERE e.statut <> 'demo'),
    'expertises_en_cours', (SELECT count(*) FROM conseil.demandes WHERE statut IN ('envoyee', 'acceptee', 'en_cours')),
    'par_semaine', (SELECT jsonb_agg(jsonb_build_object('semaine', s.d::DATE, 'comptes',
        (SELECT count(*) FROM auth.users u WHERE u.created_at >= s.d AND u.created_at < s.d + interval '7 days')) ORDER BY s.d)
      FROM generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '7 days') AS s(d)));
END;
$$;

CREATE FUNCTION site.admin_comptes(p_recherche TEXT DEFAULT '', p_filtre TEXT DEFAULT 'tous', p_limite INT DEFAULT 25, p_decalage INT DEFAULT 0)
RETURNS TABLE (id UUID, email TEXT, nom TEXT, pays TEXT, region TEXT, cree_le TIMESTAMPTZ, vu_le TIMESTAMPTZ, suspendu BOOLEAN, conseiller BOOLEAN, entreprises BIGINT, total BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  -- Les caractères spéciaux de LIKE sont neutralisés : on cherche ce qui est écrit.
  v_mot TEXT := '%' || replace(replace(replace(lower(btrim(COALESCE(p_recherche, ''))), '\', '\\'), '%', '\%'), '_', '\_') || '%';
BEGIN
  PERFORM site.exiger_admin();
  RETURN QUERY
  WITH c AS (
    SELECT u.id, u.email::TEXT AS email, p.nom, p.pays::TEXT AS pays, p.region, u.created_at, u.last_sign_in_at,
      COALESCE(u.banned_until > now(), false) AS suspendu,
      EXISTS (SELECT 1 FROM org.membres m WHERE m.user_id = u.id AND m.role = 'conseiller') AS conseiller,
      (SELECT count(*) FROM org.membres m WHERE m.user_id = u.id) AS entreprises
    FROM auth.users u LEFT JOIN compte.profils p ON p.user_id = u.id
    WHERE lower(COALESCE(u.email, '') || ' ' || COALESCE(p.nom, '')) LIKE v_mot
  ), f AS (
    SELECT * FROM c WHERE CASE p_filtre WHEN 'suspendus' THEN c.suspendu WHEN 'conseillers' THEN c.conseiller
      WHEN 'sans_entreprise' THEN c.entreprises = 0 WHEN 'nouveaux' THEN c.created_at > now() - interval '7 days' ELSE true END
  )
  SELECT f.id, f.email, f.nom, f.pays, f.region, f.created_at, f.last_sign_in_at, f.suspendu, f.conseiller, f.entreprises, count(*) OVER ()
  FROM f ORDER BY f.created_at DESC, f.id LIMIT least(greatest(p_limite, 1), 100) OFFSET greatest(p_decalage, 0);
END;
$$;

CREATE FUNCTION site.admin_compte(p_id UUID) RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM site.exiger_admin();
  RETURN (SELECT jsonb_build_object(
    'id', u.id, 'email', u.email, 'nom', p.nom, 'pays', p.pays, 'region', p.region, 'ville', p.ville, 'intentions', COALESCE(to_jsonb(p.intentions), '[]'),
    'cree_le', u.created_at, 'vu_le', u.last_sign_in_at, 'configuration_le', p.configuration_le, 'suspendu', COALESCE(u.banned_until > now(), false),
    'equipe', (SELECT e.role FROM site.equipe e WHERE e.user_id = u.id),
    'entreprises', COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'id', e.id, 'nom', e.nom, 'statut', e.statut, 'role', m.role, 'cree_le', e.cree_le,
        'membres', (SELECT count(*) FROM org.membres x WHERE x.entreprise_id = e.id),
        'activites', (SELECT count(*) FROM exploitation.activites x WHERE x.entreprise_id = e.id),
        'projets', (SELECT count(*) FROM plan.projets x WHERE x.entreprise_id = e.id),
        'credits', COALESCE((SELECT w.solde FROM compte.portefeuilles w WHERE w.entreprise_id = e.id), 0),
        'abonnement', (SELECT jsonb_build_object('formule', a.formule, 'statut', a.statut, 'renouvellement', a.renouvellement) FROM compte.abonnements a WHERE a.entreprise_id = e.id AND a.statut <> 'resilie')
      ) ORDER BY e.cree_le) FROM org.membres m JOIN org.entreprises e ON e.id = m.entreprise_id WHERE m.user_id = u.id), '[]'))
    FROM auth.users u LEFT JOIN compte.profils p ON p.user_id = u.id WHERE u.id = p_id);
END;
$$;

CREATE FUNCTION site.admin_entreprises(p_recherche TEXT DEFAULT '', p_statut TEXT DEFAULT 'toutes', p_limite INT DEFAULT 25, p_decalage INT DEFAULT 0)
RETURNS TABLE (id UUID, nom TEXT, statut TEXT, pays TEXT, region TEXT, cree_le TIMESTAMPTZ, proprietaire_id UUID, proprietaire TEXT, membres BIGINT, activites BIGINT, projets BIGINT, credits INT, abonnement TEXT, total BIGINT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_mot TEXT := '%' || replace(replace(replace(lower(btrim(COALESCE(p_recherche, ''))), '\', '\\'), '%', '\%'), '_', '\_') || '%';
BEGIN
  PERFORM site.exiger_admin();
  RETURN QUERY
  SELECT e.id, e.nom, e.statut, e.pays::TEXT, e.region, e.cree_le, pr.user_id, COALESCE(pf.nom, u.email::TEXT),
    (SELECT count(*) FROM org.membres x WHERE x.entreprise_id = e.id), (SELECT count(*) FROM exploitation.activites x WHERE x.entreprise_id = e.id),
    (SELECT count(*) FROM plan.projets x WHERE x.entreprise_id = e.id), COALESCE((SELECT w.solde FROM compte.portefeuilles w WHERE w.entreprise_id = e.id), 0),
    (SELECT a.formule || ' (' || a.statut || ')' FROM compte.abonnements a WHERE a.entreprise_id = e.id AND a.statut <> 'resilie'), count(*) OVER ()
  FROM org.entreprises e
  LEFT JOIN LATERAL (SELECT m.user_id FROM org.membres m WHERE m.entreprise_id = e.id AND m.role = 'proprietaire' ORDER BY m.cree_le LIMIT 1) pr ON true
  LEFT JOIN auth.users u ON u.id = pr.user_id LEFT JOIN compte.profils pf ON pf.user_id = pr.user_id
  WHERE lower(e.nom || ' ' || COALESCE(pf.nom, '') || ' ' || COALESCE(u.email, '')) LIKE v_mot AND (p_statut = 'toutes' OR e.statut = p_statut)
  ORDER BY e.cree_le DESC, e.id LIMIT least(greatest(p_limite, 1), 100) OFFSET greatest(p_decalage, 0);
END;
$$;

-- Demandes d'expertise : le suivi, sans le message ni les pièces, qui restent entre l'entreprise et son conseiller.
CREATE FUNCTION site.admin_expertises() RETURNS TABLE (id UUID, objet TEXT, type_expertise TEXT, statut TEXT, entreprise TEXT, conseiller TEXT, envoyee_le TIMESTAMPTZ, repondue_le TIMESTAMPTZ, cree_le TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM site.exiger_admin();
  RETURN QUERY SELECT d.id, d.objet, d.type_expertise, d.statut, e.nom, COALESCE(p.nom, u.email::TEXT), d.envoyee_le, d.repondue_le, d.created_at
  FROM conseil.demandes d JOIN org.entreprises e ON e.id = d.entreprise_id LEFT JOIN auth.users u ON u.id = d.conseiller_id LEFT JOIN compte.profils p ON p.user_id = d.conseiller_id
  WHERE d.statut <> 'brouillon' ORDER BY d.created_at DESC LIMIT 200;
END;
$$;

-- 2. Actions d'administration, chacune inscrite au journal
CREATE FUNCTION site.admin_crediter(p_entreprise UUID, p_montant INT, p_raison TEXT) RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_solde INT; v_nom TEXT;
BEGIN
  PERFORM site.exiger_admin();
  IF p_montant IS NULL OR p_montant NOT BETWEEN 1 AND 1000000 THEN RAISE EXCEPTION 'Choisis entre 1 et 1 000 000 crédits.' USING ERRCODE = 'P0001'; END IF;
  IF length(btrim(COALESCE(p_raison, ''))) < 3 THEN RAISE EXCEPTION 'Écris la raison.' USING ERRCODE = 'P0001'; END IF;
  SELECT nom INTO v_nom FROM org.entreprises WHERE id = p_entreprise;
  v_solde := compte.crediter(p_entreprise, p_montant, 'offert', left('admin: ' || btrim(p_raison), 200), auth.uid());
  PERFORM site.noter('credits', 'entreprises', v_nom, p_montant || ' crédits : ' || btrim(p_raison));
  RETURN v_solde;
END;
$$;

CREATE FUNCTION site.admin_suspendre(p_id UUID, p_suspendre BOOLEAN) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_email TEXT;
BEGIN
  PERFORM site.exiger_admin();
  IF p_id = auth.uid() THEN RAISE EXCEPTION 'Tu ne peux pas suspendre ton propre compte.' USING ERRCODE = 'P0001'; END IF;
  IF p_suspendre AND EXISTS (SELECT 1 FROM site.equipe WHERE user_id = p_id) THEN RAISE EXCEPTION 'Retire d''abord cette personne de l''équipe.' USING ERRCODE = 'P0001'; END IF;
  UPDATE auth.users SET banned_until = CASE WHEN p_suspendre THEN now() + interval '100 years' END WHERE id = p_id RETURNING email INTO v_email;
  IF v_email IS NULL THEN RAISE EXCEPTION 'Compte introuvable.' USING ERRCODE = 'P0001'; END IF;
  PERFORM site.noter(CASE WHEN p_suspendre THEN 'suspend' ELSE 'retablit' END, 'comptes', v_email);
END;
$$;

CREATE FUNCTION site.admin_regler_drapeau(p_cle TEXT, p_actif BOOLEAN) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM site.exiger_admin();
  UPDATE socle.drapeaux SET actif = p_actif WHERE cle = p_cle;
  IF NOT FOUND THEN RAISE EXCEPTION 'Réglage inconnu.' USING ERRCODE = 'P0001'; END IF;
  PERFORM site.noter('regle', 'drapeaux', p_cle, CASE WHEN p_actif THEN 'ouvert' ELSE 'ferme' END);
END;
$$;

-- Seuls les nombres simples se règlent ici : les barèmes et structures restent dans les migrations.
CREATE FUNCTION site.admin_regler_parametre(p_cle TEXT, p_valeur INT) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_avant JSONB;
BEGIN
  PERFORM site.exiger_admin();
  IF p_valeur IS NULL OR p_valeur NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION 'Valeur hors limites (0 à 100 000).' USING ERRCODE = 'P0001'; END IF;
  SELECT valeur INTO v_avant FROM socle.parametres WHERE cle = p_cle FOR UPDATE;
  IF v_avant IS NULL OR jsonb_typeof(v_avant) <> 'number' THEN RAISE EXCEPTION 'Ce réglage ne se change pas ici.' USING ERRCODE = 'P0001'; END IF;
  UPDATE socle.parametres SET valeur = to_jsonb(p_valeur) WHERE cle = p_cle;
  PERFORM site.noter('regle', 'parametres', p_cle, (v_avant #>> '{}') || ' -> ' || p_valeur);
END;
$$;

-- Personne n'appelle une fonction par défaut : on ouvre une par une.
REVOKE ALL ON FUNCTION site.exiger_admin(), site.admin_chiffres(), site.admin_comptes(TEXT, TEXT, INT, INT),
  site.admin_compte(UUID), site.admin_entreprises(TEXT, TEXT, INT, INT), site.admin_expertises(), site.admin_crediter(UUID, INT, TEXT), site.admin_suspendre(UUID, BOOLEAN),
  site.admin_regler_drapeau(TEXT, BOOLEAN), site.admin_regler_parametre(TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION site.admin_chiffres(), site.admin_comptes(TEXT, TEXT, INT, INT), site.admin_compte(UUID), site.admin_entreprises(TEXT, TEXT, INT, INT),
  site.admin_expertises(), site.admin_crediter(UUID, INT, TEXT), site.admin_suspendre(UUID, BOOLEAN), site.admin_regler_drapeau(TEXT, BOOLEAN), site.admin_regler_parametre(TEXT, INT) TO authenticated;

NOTIFY pgrst, 'reload schema';

-- Le schéma partage (20261222130000_socle_commun.sql) devient joignable par l'API, comme dans supabase/config.toml
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
    EXECUTE format($s$ALTER ROLE authenticator IN DATABASE %I SET pgrst.db_schemas =
      'public, graphql_public, socle, ref, org, exploitation, prix, plan, ops, terrain, conseil, compte, ia, site, partage'$s$, current_database());
  END IF;
END $$;
NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
