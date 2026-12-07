-- Cultiso, schéma socle v1 : 0012, le compte (crédits, abonnements, demandes de démo).
-- Repris de : 20261128150000_v03_compte_credits, cultisia_noyau (anciennes migrations, voir supabase/99_archives/).

CREATE SCHEMA IF NOT EXISTS compte;
GRANT USAGE ON SCHEMA compte TO authenticated, service_role;

-- 1. Portefeuille : un par entreprise.
CREATE TABLE compte.portefeuilles (
  entreprise_id UUID PRIMARY KEY REFERENCES org.entreprises(id) ON DELETE CASCADE,
  -- Comme avant, le solde peut passer sous zéro : le débit se fait APRÈS l'appel au modèle, selon la consommation réelle.
  solde INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER update_portefeuilles_modtime BEFORE UPDATE ON compte.portefeuilles
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

-- 2. Mouvements : le grand livre, jamais modifié ni effacé.
CREATE TABLE compte.mouvements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  delta INTEGER NOT NULL CHECK (delta <> 0),
  motif TEXT NOT NULL CHECK (motif IN ('conversation', 'export_pdf', 'achat', 'recompense_prix', 'offert', 'migration', 'ajustement')),
  reference TEXT CHECK (reference IS NULL OR length(reference) <= 200),
  solde_apres INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mouvements_entreprise ON compte.mouvements(entreprise_id, created_at DESC);
CREATE INDEX idx_mouvements_user ON compte.mouvements(user_id, motif);

-- 3. Abonnements.
CREATE TABLE compte.abonnements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  formule TEXT NOT NULL CHECK (formule ~ '^[a-z0-9_]+$'),
  statut TEXT NOT NULL DEFAULT 'actif' CHECK (statut IN ('essai', 'actif', 'en_retard', 'resilie')),
  debut DATE NOT NULL DEFAULT CURRENT_DATE,
  renouvellement DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (renouvellement IS NULL OR renouvellement >= debut)
);
-- Un seul abonnement non résilié par entreprise.
CREATE UNIQUE INDEX uq_abonnement_en_cours ON compte.abonnements(entreprise_id) WHERE statut <> 'resilie';
CREATE TRIGGER update_abonnements_modtime BEFORE UPDATE ON compte.abonnements
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

-- 4. Garde-fous : seules les fonctions ci-dessous écrivent le solde et les mouvements (elles lèvent un drapeau le temps de l'écriture).
CREATE OR REPLACE FUNCTION compte.garder_ecriture()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Suppression en cascade avec l'entreprise : permise.
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  -- Compte d'utilisateur supprimé : la clé étrangère met user_id à nul (anonymisation), rien d'autre ne change.
  IF TG_TABLE_NAME = 'mouvements' AND TG_OP = 'UPDATE' AND pg_trigger_depth() > 1 THEN
    IF (to_jsonb(NEW) ->> 'user_id') IS NULL AND (to_jsonb(NEW) - 'user_id') = (to_jsonb(OLD) - 'user_id') THEN
      RETURN NEW;
    END IF;
  END IF;
  IF COALESCE(current_setting('compte.ecriture', true), '') <> 'oui' THEN
    RAISE EXCEPTION 'Le solde et les mouvements ne s''écrivent que par les fonctions du schéma compte.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF TG_TABLE_NAME = 'mouvements' AND TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'Un mouvement ne se modifie pas et ne s''efface pas.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER portefeuilles_garde BEFORE INSERT OR UPDATE OR DELETE ON compte.portefeuilles
  FOR EACH ROW EXECUTE PROCEDURE compte.garder_ecriture();
CREATE TRIGGER mouvements_garde BEFORE INSERT OR UPDATE OR DELETE ON compte.mouvements
  FOR EACH ROW EXECUTE PROCEDURE compte.garder_ecriture();

-- 5. Sécurité par ligne : le propriétaire et le gérant lisent ; le propriétaire seul voit l'abonnement ; personne n'écrit depuis l'application.
ALTER TABLE compte.portefeuilles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Propriétaire et gérant lisent le portefeuille" ON compte.portefeuilles FOR SELECT USING (org.peut_gerer(entreprise_id));
ALTER TABLE compte.mouvements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Propriétaire et gérant lisent les mouvements" ON compte.mouvements FOR SELECT USING (org.peut_gerer(entreprise_id));
ALTER TABLE compte.abonnements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Le propriétaire lit l'abonnement" ON compte.abonnements FOR SELECT USING (org.role_effectif(entreprise_id) = 'proprietaire');
GRANT SELECT ON compte.portefeuilles, compte.mouvements, compte.abonnements TO authenticated;
GRANT ALL ON compte.portefeuilles, compte.mouvements, compte.abonnements TO service_role;

-- 6. Fonctions serveur (SECURITY DEFINER, réservées au rôle serveur).
-- Écrit un mouvement et met le solde à jour ; renvoie le nouveau solde. Interne.
CREATE OR REPLACE FUNCTION compte.appliquer(p_entreprise UUID, p_delta INTEGER, p_motif TEXT, p_reference TEXT, p_user UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_solde INTEGER;
BEGIN
  PERFORM set_config('compte.ecriture', 'oui', true);
  -- Le portefeuille est créé au premier usage si l'entreprise n'en a pas encore (entreprises d'avant la migration).
  INSERT INTO compte.portefeuilles (entreprise_id) VALUES (p_entreprise) ON CONFLICT (entreprise_id) DO NOTHING;
  -- Verrou de ligne : deux débits simultanés se suivent, aucun n'est perdu.
  SELECT solde INTO v_solde FROM compte.portefeuilles WHERE entreprise_id = p_entreprise FOR UPDATE;
  v_solde := v_solde + p_delta;
  UPDATE compte.portefeuilles SET solde = v_solde WHERE entreprise_id = p_entreprise;
  IF p_delta <> 0 THEN
    INSERT INTO compte.mouvements (entreprise_id, user_id, delta, motif, reference, solde_apres)
    VALUES (p_entreprise, p_user, p_delta, p_motif, p_reference, v_solde);
  END IF;
  PERFORM set_config('compte.ecriture', '', true);
  RETURN v_solde;
END;
$$;

-- Quelle entreprise paie : celle qui est demandée si l'utilisateur en est membre (hors conseiller), sinon la première dont il est propriétaire.
-- Sans entreprise : null (repli sur le solde personnel d'avant).
CREATE OR REPLACE FUNCTION compte.entreprise_payeuse(p_user UUID, p_entreprise UUID DEFAULT NULL)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
  SELECT COALESCE(
    (SELECT m.entreprise_id FROM org.membres m
      WHERE m.user_id = p_user AND m.entreprise_id = p_entreprise AND m.role <> 'conseiller'),
    (SELECT e.id FROM org.entreprises e
      JOIN org.membres m ON m.entreprise_id = e.id AND m.user_id = p_user AND m.role = 'proprietaire'
      ORDER BY e.cree_le, e.id LIMIT 1));
$$;

CREATE OR REPLACE FUNCTION compte.debiter_personnel(p_user_id UUID, p_montant INT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = compte
AS $$
DECLARE
  metadonnees JSONB;
  solde INT;
BEGIN
  IF p_montant IS NULL OR p_montant < 0 THEN
    RAISE EXCEPTION 'Montant de débit invalide : %', p_montant;
  END IF;

  SELECT raw_app_meta_data INTO metadonnees
  FROM auth.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utilisateur introuvable : %', p_user_id;
  END IF;

  solde := COALESCE((metadonnees->>'tokens_balance')::INT, 20000) - p_montant;

  UPDATE auth.users
  SET raw_app_meta_data = jsonb_set(COALESCE(metadonnees, '{}'::jsonb), '{tokens_balance}', to_jsonb(solde))
  WHERE id = p_user_id;

  RETURN solde;
END;
$$;

REVOKE ALL ON FUNCTION compte.debiter_personnel(UUID, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION compte.debiter_personnel(UUID, INT) TO service_role;


CREATE OR REPLACE FUNCTION compte.solde(p_user UUID, p_entreprise UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_entreprise UUID := compte.entreprise_payeuse(p_user, p_entreprise);
  v_solde INTEGER;
BEGIN
  IF v_entreprise IS NULL THEN
    -- Repli : solde personnel d'avant ; absent = 20 000 jetons offerts, jamais débités.
    SELECT COALESCE((raw_app_meta_data->>'tokens_balance')::INTEGER, 20000) INTO v_solde FROM auth.users WHERE id = p_user;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Utilisateur introuvable : %', p_user;
    END IF;
    RETURN v_solde;
  END IF;
  SELECT solde INTO v_solde FROM compte.portefeuilles WHERE entreprise_id = v_entreprise;
  RETURN COALESCE(v_solde, 0);
END;
$$;

CREATE OR REPLACE FUNCTION compte.debiter(
  p_user UUID, p_montant INTEGER, p_entreprise UUID DEFAULT NULL, p_motif TEXT DEFAULT 'conversation', p_reference TEXT DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_entreprise UUID;
BEGIN
  IF p_montant IS NULL OR p_montant < 0 THEN
    RAISE EXCEPTION 'Montant de débit invalide : %', p_montant;
  END IF;
  v_entreprise := compte.entreprise_payeuse(p_user, p_entreprise);
  IF v_entreprise IS NULL THEN
    RETURN compte.debiter_personnel(p_user, p_montant);
  END IF;
  RETURN compte.appliquer(v_entreprise, -p_montant, p_motif, p_reference, p_user);
END;
$$;

CREATE OR REPLACE FUNCTION compte.crediter(
  p_entreprise UUID, p_montant INTEGER, p_motif TEXT, p_reference TEXT DEFAULT NULL, p_user UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
BEGIN
  IF p_montant IS NULL OR p_montant <= 0 THEN
    RAISE EXCEPTION 'Montant de crédit invalide : %', p_montant;
  END IF;
  IF p_motif NOT IN ('achat', 'recompense_prix', 'offert', 'ajustement') THEN
    RAISE EXCEPTION 'Motif de crédit invalide : %', p_motif;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM org.entreprises WHERE id = p_entreprise) THEN
    RAISE EXCEPTION 'Entreprise introuvable : %', p_entreprise;
  END IF;
  RETURN compte.appliquer(p_entreprise, p_montant, p_motif, p_reference, p_user);
END;
$$;

-- Solde offert une fois par utilisateur : son solde personnel d'avant (20 000 jetons si jamais débité), versé à sa première entreprise.
CREATE OR REPLACE FUNCTION compte.offrir_a_la_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_montant INTEGER;
BEGIN
  PERFORM set_config('compte.ecriture', 'oui', true);
  INSERT INTO compte.portefeuilles (entreprise_id) VALUES (NEW.id) ON CONFLICT (entreprise_id) DO NOTHING;
  PERFORM set_config('compte.ecriture', '', true);
  IF NEW.cree_par IS NOT NULL AND NEW.statut <> 'demo' AND NOT EXISTS (SELECT 1 FROM compte.mouvements WHERE user_id = NEW.cree_par AND motif IN ('offert', 'migration')) THEN
    SELECT COALESCE((raw_app_meta_data->>'tokens_balance')::INTEGER, 20000) INTO v_montant FROM auth.users WHERE id = NEW.cree_par;
    IF COALESCE(v_montant, 0) > 0 THEN
      PERFORM compte.appliquer(NEW.id, v_montant, 'offert', 'solde-initial', NEW.cree_par);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER entreprises_portefeuille AFTER INSERT ON org.entreprises
  FOR EACH ROW EXECUTE PROCEDURE compte.offrir_a_la_creation();

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'compte.appliquer(uuid, integer, text, text, uuid)', 'compte.entreprise_payeuse(uuid, uuid)', 'compte.solde(uuid, uuid)',
    'compte.debiter(uuid, integer, uuid, text, text)', 'compte.crediter(uuid, integer, text, text, uuid)', 'compte.offrir_a_la_creation()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END $$;


-- 7. Quota de simulations : un abonnement en cours peut ouvrir un quota plus large (paramètre
--    « quota_projets_abonnes », non fixé à ce jour : l'abonné garde alors le quota gratuit).
CREATE OR REPLACE FUNCTION plan.quota_projets(p_user UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = plan, org, compte AS $$
  SELECT CASE WHEN EXISTS (
      SELECT 1 FROM compte.abonnements a
      JOIN org.membres m ON m.entreprise_id = a.entreprise_id AND m.user_id = p_user AND m.role = 'proprietaire'
      WHERE a.statut IN ('essai', 'actif'))
    THEN socle.parametre_entier('quota_projets_abonnes', socle.parametre_entier('quota_projets_gratuits', 1))
    ELSE socle.parametre_entier('quota_projets_gratuits', 1)
  END;
$$;

-- 8. « Demander une démo » : la demande s'enregistre, la réunion de présentation se tient ensuite.
--    Aucun envoi. Écriture ouverte (visiteur ou compte) ; lecture par le Studio (clé de service) seulement.
CREATE TABLE compte.demandes_demo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  contact TEXT NOT NULL CHECK (length(btrim(contact)) BETWEEN 6 AND 160),
  entreprise TEXT CHECK (entreprise IS NULL OR length(entreprise) <= 160),
  message TEXT CHECK (message IS NULL OR length(message) <= 2000),
  user_id UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  statut TEXT NOT NULL DEFAULT 'nouvelle' CHECK (statut IN ('nouvelle', 'planifiee', 'tenue', 'annulee')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_demandes_demo_statut ON compte.demandes_demo (statut, cree_le);
ALTER TABLE compte.demandes_demo ENABLE ROW LEVEL SECURITY;
CREATE POLICY demander ON compte.demandes_demo FOR INSERT TO anon, authenticated
  WITH CHECK (statut = 'nouvelle' AND user_id IS NOT DISTINCT FROM auth.uid());
GRANT USAGE ON SCHEMA compte TO anon;
GRANT INSERT (nom, contact, entreprise, message) ON compte.demandes_demo TO anon, authenticated;
GRANT ALL ON compte.demandes_demo TO service_role;
