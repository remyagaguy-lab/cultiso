-- Cultiso, schéma socle v1 : 0001, le socle technique.
-- Conception : 2_Pilotage/03_Produit-et-technologie/ARCHITECTURE-SOCLE.md (§8.2, §8.3) et SCHEMA-SOCLE.md.
-- Brouillon testé sur une base isolée (scripts/socle/tester-socle.mjs). Rien n'est appliqué en ligne.
--
-- Contenu : extensions, fonctions communes, paramètres, drapeaux, événements (outbox), journal d'audit.

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

CREATE SCHEMA socle;
GRANT USAGE ON SCHEMA socle TO authenticated, service_role, anon;

-- 1. Horodatage de mise à jour, commun à toutes les tables.
CREATE FUNCTION socle.horodater()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.maj_le := now();
  RETURN NEW;
END;
$$;

-- 2. Paramètres de la plateforme (quotas, seuils), modifiables sans déploiement.
CREATE TABLE socle.parametres (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_]+$'),
  valeur JSONB NOT NULL,
  note TEXT,
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON socle.parametres FOR EACH ROW EXECUTE FUNCTION socle.horodater();
ALTER TABLE socle.parametres ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON socle.parametres FOR SELECT TO authenticated USING (true);
GRANT SELECT ON socle.parametres TO authenticated;
GRANT ALL ON socle.parametres TO service_role;

INSERT INTO socle.parametres (cle, valeur, note) VALUES
  ('quota_projets_gratuits', '1', 'Décision du 07/12/2026 : une seule simulation gratuite par compte, à relever quand les fonds le permettront'),
  ('alertes_max_par_jour', '3', 'Garde-fou de la proactivité (v0.3 §6.5)');

CREATE FUNCTION socle.parametre_entier(p_cle TEXT, p_defaut INT)
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = socle
AS $$
  SELECT COALESCE((SELECT (valeur #>> '{}')::INT FROM socle.parametres WHERE cle = p_cle), p_defaut);
$$;

-- 3. Drapeaux : ce qui est montré, par pays et par rôle (« on ne montre que ce qui marche »).
CREATE TABLE socle.drapeaux (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_.]+$'),
  actif BOOLEAN NOT NULL DEFAULT false,
  pays TEXT[],
  roles TEXT[],
  note TEXT,
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON socle.drapeaux FOR EACH ROW EXECUTE FUNCTION socle.horodater();
ALTER TABLE socle.drapeaux ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON socle.drapeaux FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON socle.drapeaux TO anon, authenticated;
GRANT ALL ON socle.drapeaux TO service_role;

INSERT INTO socle.drapeaux (cle, actif, note) VALUES
  ('marche.prix', true, 'Cours des prix'),
  ('marche.vendre', false, 'Vitrine qui lit le stock de Gestion'),
  ('marche.acheter', false, 'Offres d''intrants, devis'),
  ('marche.annuaire', false, 'Annuaire professionnel'),
  ('commerce.transactionnel', false, 'Paiement, séquestre, livraison : gelé (décision du 07/12)');

-- 4. Événements (outbox) : écrits dans la même transaction que la donnée, distribués par un relais Cloudflare.
CREATE TABLE socle.evenements (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type ~ '^[a-z_]+\.[a-z_]+$'),
  entreprise_id UUID,
  objet_type TEXT,
  objet_id UUID,
  donnees JSONB NOT NULL DEFAULT '{}',
  auteur UUID,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  traite_le TIMESTAMPTZ,
  essais INT NOT NULL DEFAULT 0,
  erreur TEXT
);
CREATE INDEX idx_evenements_a_traiter ON socle.evenements (id) WHERE traite_le IS NULL;
CREATE INDEX idx_evenements_entreprise ON socle.evenements (entreprise_id, cree_le DESC);
ALTER TABLE socle.evenements ENABLE ROW LEVEL SECURITY;
-- Aucune politique : seuls la clé de service (relais) et les fonctions ci-dessous y touchent.
GRANT ALL ON socle.evenements TO service_role;
GRANT USAGE ON SEQUENCE socle.evenements_id_seq TO service_role;

CREATE FUNCTION socle.publier(p_type TEXT, p_entreprise UUID, p_objet_type TEXT, p_objet_id UUID, p_donnees JSONB DEFAULT '{}')
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = socle
AS $$
  INSERT INTO socle.evenements (type, entreprise_id, objet_type, objet_id, donnees, auteur)
  VALUES (p_type, p_entreprise, p_objet_type, p_objet_id, COALESCE(p_donnees, '{}'), auth.uid());
$$;
REVOKE ALL ON FUNCTION socle.publier(TEXT, UUID, TEXT, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION socle.publier(TEXT, UUID, TEXT, UUID, JSONB) TO service_role;

-- Déclencheur générique : publie « <objet>.cree », « <objet>.modifie », « <objet>.supprime ».
-- Argument : le nom d'objet (ex. 'operation'). La table doit avoir id et entreprise_id.
CREATE FUNCTION socle.publier_changement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = socle
AS $$
DECLARE
  ligne JSONB := to_jsonb(COALESCE(NEW, OLD));
  verbe TEXT := CASE TG_OP WHEN 'INSERT' THEN 'cree' WHEN 'UPDATE' THEN 'modifie' ELSE 'supprime' END;
BEGIN
  PERFORM socle.publier(TG_ARGV[0] || '.' || verbe, (ligne ->> 'entreprise_id')::UUID, TG_ARGV[0], (ligne ->> 'id')::UUID, '{}');
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 5. Journal d'audit : qui a changé quoi, sur les tables sensibles (argent, droits, plans figés).
CREATE TABLE socle.journal_audit (
  id BIGSERIAL PRIMARY KEY,
  table_nom TEXT NOT NULL,
  operation TEXT NOT NULL,
  entreprise_id UUID,
  ligne_id UUID,
  avant JSONB,
  apres JSONB,
  auteur UUID,
  le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_entreprise ON socle.journal_audit (entreprise_id, le DESC);
ALTER TABLE socle.journal_audit ENABLE ROW LEVEL SECURITY;
GRANT ALL ON socle.journal_audit TO service_role;

CREATE FUNCTION socle.auditer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = socle
AS $$
DECLARE
  ligne JSONB := to_jsonb(COALESCE(NEW, OLD));
BEGIN
  INSERT INTO socle.journal_audit (table_nom, operation, entreprise_id, ligne_id, avant, apres, auteur)
  VALUES (TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME, TG_OP, (ligne ->> 'entreprise_id')::UUID, (ligne ->> 'id')::UUID,
          CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
          CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
          auth.uid());
  RETURN COALESCE(NEW, OLD);
END;
$$;
