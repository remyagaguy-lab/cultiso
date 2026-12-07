-- Cultiso v0.3, phase A : schéma « compte » (crédits Cultisia par entreprise : portefeuille, mouvements, abonnements).
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§6, décision 4 : crédits par entreprise). Dépend de T3 (20261128130000).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga ; exposer aussi le schéma « compte » (Settings > API).
-- Retour arrière : supabase/en-ligne/20261128_v03_compte_retour_arriere.sql.
--
-- Remplace debiter_credits (solde par utilisateur dans auth.users.raw_app_meta_data.tokens_balance) par compte.debiter, atomique,
-- qui débite le portefeuille de l'ENTREPRISE et écrit un mouvement (insertion seule). Les soldes existants sont migrés.
-- debiter_credits n'est pas supprimée : elle sert encore aux utilisateurs sans entreprise (repli) et au retour arrière.
-- Le solde ne se modifie jamais directement : même la clé de service passe par les fonctions (garde-fou par déclencheur).

CREATE SCHEMA IF NOT EXISTS compte;
GRANT USAGE ON SCHEMA compte TO authenticated, service_role;

-- 1. Portefeuille : un par entreprise.
CREATE TABLE compte.portefeuilles (
  entreprise_id UUID PRIMARY KEY REFERENCES core.entreprises(id) ON DELETE CASCADE,
  -- Comme avant, le solde peut passer sous zéro : le débit se fait APRÈS l'appel au modèle, selon la consommation réelle.
  solde INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER update_portefeuilles_modtime BEFORE UPDATE ON compte.portefeuilles
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 2. Mouvements : le grand livre, jamais modifié ni effacé.
CREATE TABLE compte.mouvements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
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
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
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
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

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
CREATE POLICY "Propriétaire et gérant lisent le portefeuille" ON compte.portefeuilles FOR SELECT USING (core.peut_gerer(entreprise_id));
ALTER TABLE compte.mouvements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Propriétaire et gérant lisent les mouvements" ON compte.mouvements FOR SELECT USING (core.peut_gerer(entreprise_id));
ALTER TABLE compte.abonnements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Le propriétaire lit l'abonnement" ON compte.abonnements FOR SELECT USING (core.role_effectif(entreprise_id) = 'proprietaire');
GRANT SELECT ON compte.portefeuilles, compte.mouvements, compte.abonnements TO authenticated;
GRANT ALL ON compte.portefeuilles, compte.mouvements, compte.abonnements TO service_role;

-- 6. Fonctions serveur (SECURITY DEFINER, réservées au rôle serveur).
-- Écrit un mouvement et met le solde à jour ; renvoie le nouveau solde. Interne.
CREATE OR REPLACE FUNCTION compte.appliquer(p_entreprise UUID, p_delta INTEGER, p_motif TEXT, p_reference TEXT, p_user UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, compte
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
SET search_path = public, core, compte
AS $$
  SELECT COALESCE(
    (SELECT m.entreprise_id FROM core.membres m
      WHERE m.user_id = p_user AND m.entreprise_id = p_entreprise AND m.role_v03 <> 'conseiller'),
    (SELECT e.id FROM core.entreprises e
      JOIN core.membres m ON m.entreprise_id = e.id AND m.user_id = p_user AND m.role_v03 = 'proprietaire'
      WHERE e.proprietaire_id = p_user ORDER BY e.created_at, e.id LIMIT 1));
$$;

CREATE OR REPLACE FUNCTION compte.solde(p_user UUID, p_entreprise UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, core, compte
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
SET search_path = public, core, compte
AS $$
DECLARE
  v_entreprise UUID;
BEGIN
  IF p_montant IS NULL OR p_montant < 0 THEN
    RAISE EXCEPTION 'Montant de débit invalide : %', p_montant;
  END IF;
  v_entreprise := compte.entreprise_payeuse(p_user, p_entreprise);
  IF v_entreprise IS NULL THEN
    RETURN public.debiter_credits(p_user, p_montant);
  END IF;
  RETURN compte.appliquer(v_entreprise, -p_montant, p_motif, p_reference, p_user);
END;
$$;

CREATE OR REPLACE FUNCTION compte.crediter(
  p_entreprise UUID, p_montant INTEGER, p_motif TEXT, p_reference TEXT DEFAULT NULL, p_user UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, compte
AS $$
BEGIN
  IF p_montant IS NULL OR p_montant <= 0 THEN
    RAISE EXCEPTION 'Montant de crédit invalide : %', p_montant;
  END IF;
  IF p_motif NOT IN ('achat', 'recompense_prix', 'offert', 'ajustement') THEN
    RAISE EXCEPTION 'Motif de crédit invalide : %', p_motif;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM core.entreprises WHERE id = p_entreprise) THEN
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
SET search_path = public, core, compte
AS $$
DECLARE
  v_montant INTEGER;
BEGIN
  PERFORM set_config('compte.ecriture', 'oui', true);
  INSERT INTO compte.portefeuilles (entreprise_id) VALUES (NEW.id) ON CONFLICT (entreprise_id) DO NOTHING;
  PERFORM set_config('compte.ecriture', '', true);
  IF NOT EXISTS (SELECT 1 FROM compte.mouvements WHERE user_id = NEW.proprietaire_id AND motif IN ('offert', 'migration')) THEN
    SELECT COALESCE((raw_app_meta_data->>'tokens_balance')::INTEGER, 20000) INTO v_montant FROM auth.users WHERE id = NEW.proprietaire_id;
    IF COALESCE(v_montant, 0) > 0 THEN
      PERFORM compte.appliquer(NEW.id, v_montant, 'offert', 'solde-initial', NEW.proprietaire_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER entreprises_portefeuille AFTER INSERT ON core.entreprises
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

-- 7. Migration des soldes existants : le solde personnel de chaque propriétaire passe au portefeuille de sa première entreprise.
--    Les autres entreprises du même utilisateur démarrent à zéro ; les membres sans entreprise propre gardent leur solde personnel
--    (repli de compte.debiter). Rejouable : un utilisateur déjà migré (mouvement « migration » ou « offert ») est ignoré.
DO $$
DECLARE
  r RECORD;
BEGIN
  PERFORM set_config('compte.ecriture', 'oui', true);
  INSERT INTO compte.portefeuilles (entreprise_id) SELECT id FROM core.entreprises ON CONFLICT (entreprise_id) DO NOTHING;
  FOR r IN
    SELECT DISTINCT ON (e.proprietaire_id) e.proprietaire_id AS user_id, e.id AS entreprise_id,
           COALESCE((u.raw_app_meta_data->>'tokens_balance')::INTEGER, 20000) AS solde
    FROM core.entreprises e
    JOIN auth.users u ON u.id = e.proprietaire_id
    ORDER BY e.proprietaire_id, e.created_at, e.id
  LOOP
    IF r.solde <> 0 AND NOT EXISTS (SELECT 1 FROM compte.mouvements WHERE user_id = r.user_id AND motif IN ('offert', 'migration')) THEN
      PERFORM compte.appliquer(r.entreprise_id, r.solde, 'migration', 'solde-personnel-avant-v03', r.user_id);
    END IF;
  END LOOP;
  PERFORM set_config('compte.ecriture', '', true);
END $$;

COMMENT ON FUNCTION public.debiter_credits(UUID, INTEGER) IS
  'Ancien débit par utilisateur (auth.users.raw_app_meta_data.tokens_balance). Remplacé par compte.debiter ; gardé pour les utilisateurs sans entreprise.';
