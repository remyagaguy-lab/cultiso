-- Cultiso v0.3, tables 1/2 : socle (rôles, sites, activités étendues, gel des plans lancés).
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§4 et §5.1, §5.2).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga ;
-- en ligne, exposer aussi les schémas « core », « plan » et « ops » (tableau de bord Supabase, Settings > API).
-- Retour arrière : supabase/en-ligne/20261128_v03_retour_arriere.sql.
--
-- On étend sans casser : cultisos, cultiso_members, ateliers, plans et plan_lignes restent les tables physiques.
-- Toutes les colonnes ajoutées ont une valeur par défaut ou sont nulles ; l'API Cultiplan n'est pas touchée.
-- Zéro colonne métier : le type d'activité est copié depuis ref.speculations.secteur (lecture seule du référentiel).

CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS plan;
CREATE SCHEMA IF NOT EXISTS ops;
GRANT USAGE ON SCHEMA core, plan, ops TO authenticated, service_role;

-- 1. Rôles : les six rôles de la v0.3 et les trois anciens.
ALTER TABLE public.cultiso_members DROP CONSTRAINT IF EXISTS cultiso_members_role_check;
ALTER TABLE public.cultiso_members ADD CONSTRAINT cultiso_members_role_check CHECK (role IN
  ('proprietaire', 'gerant', 'chef_equipe', 'ouvrier', 'comptable', 'conseiller', 'owner', 'collaborator', 'viewer'));
ALTER TABLE public.cultiso_members ADD COLUMN IF NOT EXISTS poste TEXT CHECK (poste IS NULL OR length(poste) <= 120);

-- 2. Fonctions d'appui, exécutées avec les droits du propriétaire (pas de RLS, donc pas de récursion).
CREATE OR REPLACE FUNCTION core.role_v03(p_role TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role WHEN 'owner' THEN 'proprietaire' WHEN 'collaborator' THEN 'gerant' WHEN 'viewer' THEN 'comptable' ELSE p_role END;
$$;

CREATE OR REPLACE FUNCTION core.role_effectif(p_entreprise UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT core.role_v03(role) FROM public.cultiso_members WHERE cultiso_id = p_entreprise AND user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION core.est_equipe(p_entreprise UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT COALESCE(core.role_effectif(p_entreprise) <> 'conseiller', false);
$$;

CREATE OR REPLACE FUNCTION core.peut_gerer(p_entreprise UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT COALESCE(core.role_effectif(p_entreprise) IN ('proprietaire', 'gerant'), false);
$$;

CREATE OR REPLACE FUNCTION core.peut_voir_gestion(p_entreprise UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT COALESCE(core.role_effectif(p_entreprise) IN ('proprietaire', 'gerant', 'comptable'), false);
$$;

-- Table des accès par activité, pour les chefs d'équipe et les ouvriers.
-- (Créée avant la fonction qui la lit ; ses clés étrangères sont ajoutées plus bas, après l'unicité des activités.)
CREATE TABLE core.acces_activites (
  entreprise_id UUID NOT NULL,
  user_id UUID NOT NULL,
  activite_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, activite_id)
);
CREATE INDEX idx_acces_activites_entreprise ON core.acces_activites(entreprise_id);

CREATE OR REPLACE FUNCTION core.voit_activite(p_entreprise UUID, p_activite UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT core.peut_voir_gestion(p_entreprise)
      OR (core.role_effectif(p_entreprise) IN ('chef_equipe', 'ouvrier') AND p_activite IS NOT NULL AND EXISTS (
            SELECT 1 FROM core.acces_activites a
            WHERE a.user_id = auth.uid() AND a.activite_id = p_activite AND a.entreprise_id = p_entreprise));
$$;

CREATE OR REPLACE FUNCTION core.peut_saisir(p_entreprise UUID, p_activite UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT core.peut_gerer(p_entreprise)
      OR (core.role_effectif(p_entreprise) = 'chef_equipe' AND core.voit_activite(p_entreprise, p_activite));
$$;

CREATE OR REPLACE FUNCTION core.est_membre_de(p_entreprise UUID, p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.cultiso_members WHERE cultiso_id = p_entreprise AND user_id = p_user);
$$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'core.est_equipe(uuid)', 'core.peut_gerer(uuid)', 'core.peut_voir_gestion(uuid)', 'core.role_effectif(uuid)',
    'core.voit_activite(uuid, uuid)', 'core.peut_saisir(uuid, uuid)', 'core.est_membre_de(uuid, uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION core.role_v03(TEXT) TO authenticated, service_role;

-- 3. Les fonctions existantes acceptent aussi les nouveaux rôles ; leurs politiques restent valables.
CREATE OR REPLACE FUNCTION public.est_proprietaire(p_cultiso_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'proprietaire')
  );
$$;

CREATE OR REPLACE FUNCTION public.peut_modifier(p_cultiso_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'collaborator', 'proprietaire', 'gerant')
  );
$$;

-- 4. Membres : le propriétaire change les rôles et retire des membres ; jamais le dernier propriétaire.
CREATE POLICY "Le propriétaire modifie les rôles"
  ON public.cultiso_members FOR UPDATE
  USING (public.est_proprietaire(cultiso_id)) WITH CHECK (public.est_proprietaire(cultiso_id));
CREATE POLICY "Le propriétaire retire un membre, chacun peut partir"
  ON public.cultiso_members FOR DELETE
  USING (public.est_proprietaire(cultiso_id) OR user_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cultiso_members TO authenticated;

CREATE OR REPLACE FUNCTION core.garder_un_proprietaire()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  -- Suppression en cascade (entreprise ou compte supprimé) : pas de contrôle.
  IF pg_trigger_depth() > 1 THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  IF core.role_v03(OLD.role) = 'proprietaire'
     AND (TG_OP = 'DELETE' OR core.role_v03(NEW.role) <> 'proprietaire')
     AND NOT EXISTS (
       SELECT 1 FROM public.cultiso_members m
       WHERE m.cultiso_id = OLD.cultiso_id AND m.id <> OLD.id AND core.role_v03(m.role) = 'proprietaire') THEN
    RAISE EXCEPTION 'Une entreprise garde toujours au moins un propriétaire.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER cultiso_members_dernier_proprietaire
  BEFORE UPDATE OF role OR DELETE ON public.cultiso_members
  FOR EACH ROW EXECUTE PROCEDURE core.garder_un_proprietaire();

-- 5. Entreprise : colonnes de la v0.3 (les anciennes restent).
ALTER TABLE public.cultisos
  ADD COLUMN IF NOT EXISTS pays TEXT CHECK (pays IS NULL OR length(pays) <= 80),
  ADD COLUMN IF NOT EXISTS region TEXT CHECK (region IS NULL OR length(region) <= 120),
  ADD COLUMN IF NOT EXISTS ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  ADD COLUMN IF NOT EXISTS devise TEXT NOT NULL DEFAULT 'FCFA' CHECK (length(devise) BETWEEN 1 AND 10),
  ADD COLUMN IF NOT EXISTS forme TEXT CHECK (forme IS NULL OR length(forme) <= 120),
  ADD COLUMN IF NOT EXISTS date_creation DATE,
  ADD COLUMN IF NOT EXISTS effectif_permanents INTEGER CHECK (effectif_permanents IS NULL OR effectif_permanents >= 0),
  ADD COLUMN IF NOT EXISTS effectif_saisonniers INTEGER CHECK (effectif_saisonniers IS NULL OR effectif_saisonniers >= 0);

-- 6. Sites, emboîtables : un site peut en contenir un autre (ferme, puis parcelle).
CREATE TABLE core.sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES public.cultisos(id) ON DELETE CASCADE,
  parent_id UUID,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  type_site TEXT NOT NULL CHECK (type_site ~ '^[a-z0-9_]+$'),
  surface_ha NUMERIC CHECK (surface_ha >= 0),
  capacite_valeur NUMERIC CHECK (capacite_valeur >= 0),
  capacite_unite TEXT CHECK (capacite_unite IS NULL OR length(capacite_unite) BETWEEN 1 AND 30),
  ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  latitude NUMERIC CHECK (latitude BETWEEN -90 AND 90),
  longitude NUMERIC CHECK (longitude BETWEEN -180 AND 180),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, entreprise_id),
  FOREIGN KEY (parent_id, entreprise_id) REFERENCES core.sites(id, entreprise_id),
  CHECK ((capacite_valeur IS NULL) = (capacite_unite IS NULL)),
  CHECK (parent_id IS DISTINCT FROM id)
);
CREATE INDEX idx_sites_entreprise ON core.sites(entreprise_id);
CREATE INDEX idx_sites_parent ON core.sites(parent_id);
CREATE TRIGGER update_sites_modtime BEFORE UPDATE ON core.sites
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

CREATE OR REPLACE FUNCTION core.refuser_boucle_site()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL AND EXISTS (
    WITH RECURSIVE anc AS (
      SELECT id, parent_id FROM core.sites WHERE id = NEW.parent_id
      UNION
      SELECT s.id, s.parent_id FROM core.sites s JOIN anc ON s.id = anc.parent_id
    )
    SELECT 1 FROM anc WHERE id = NEW.id
  ) THEN
    RAISE EXCEPTION 'Un site ne peut pas être placé dans l''un de ses propres sous-sites.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER sites_sans_boucle BEFORE INSERT OR UPDATE OF parent_id ON core.sites
  FOR EACH ROW EXECUTE PROCEDURE core.refuser_boucle_site();

ALTER TABLE core.sites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les sites" ON core.sites FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "Propriétaire et gérant créent des sites" ON core.sites FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant modifient les sites" ON core.sites FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant suppriment des sites" ON core.sites FOR DELETE USING (core.peut_gerer(entreprise_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON core.sites TO authenticated;
GRANT ALL ON core.sites TO service_role;

-- 7. Activités : les ateliers existants, étendus (type, niveau d'accompagnement, site, activité libre).
ALTER TABLE public.ateliers ALTER COLUMN speculation_code DROP NOT NULL;
ALTER TABLE public.ateliers
  ADD COLUMN IF NOT EXISTS libre BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS type_activite TEXT CHECK (type_activite IS NULL OR type_activite IN
    ('vegetal', 'animal', 'halieutique', 'transformation', 'services', 'negoce')),
  ADD COLUMN IF NOT EXISTS niveau_accompagnement TEXT NOT NULL DEFAULT 'assiste' CHECK (niveau_accompagnement IN ('guide', 'assiste', 'autonome')),
  ADD COLUMN IF NOT EXISTS statut TEXT NOT NULL DEFAULT 'active' CHECK (statut IN ('en_preparation', 'active', 'en_pause', 'terminee')),
  ADD COLUMN IF NOT EXISTS site_id UUID,
  ADD COLUMN IF NOT EXISTS libelle_cycle TEXT CHECK (libelle_cycle IS NULL OR length(libelle_cycle) BETWEEN 2 AND 40),
  ADD COLUMN IF NOT EXISTS responsable_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.ateliers ADD CONSTRAINT ateliers_libre_coherent CHECK (
  libre = (speculation_code IS NULL) AND (NOT libre OR (libelle IS NOT NULL AND type_activite IS NOT NULL)) AND (libre OR libelle_cycle IS NULL));
ALTER TABLE public.ateliers ADD CONSTRAINT ateliers_id_entreprise_key UNIQUE (id, cultiso_id);
ALTER TABLE public.ateliers ADD CONSTRAINT ateliers_site_fkey
  FOREIGN KEY (site_id, cultiso_id) REFERENCES core.sites(id, entreprise_id) ON DELETE SET NULL (site_id);
CREATE INDEX IF NOT EXISTS idx_ateliers_site ON public.ateliers(site_id);

-- Le type vient du référentiel (secteur de la spéculation) ; l'activité libre le donne elle-même.
CREATE OR REPLACE FUNCTION core.remplir_type_activite()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, ref
AS $$
BEGIN
  IF NEW.speculation_code IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.speculation_code IS DISTINCT FROM OLD.speculation_code OR NEW.type_activite IS NULL) THEN
    SELECT secteur INTO NEW.type_activite FROM ref.speculations WHERE code = NEW.speculation_code;
  END IF;
  IF NEW.responsable_id IS NOT NULL AND NOT core.est_membre_de(NEW.cultiso_id, NEW.responsable_id) THEN
    RAISE EXCEPTION 'Le responsable d''une activité doit être membre de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER ateliers_type_activite BEFORE INSERT OR UPDATE ON public.ateliers
  FOR EACH ROW EXECUTE PROCEDURE core.remplir_type_activite();

UPDATE public.ateliers a SET type_activite = s.secteur FROM ref.speculations s
  WHERE a.speculation_code = s.code AND a.type_activite IS NULL;

-- Accès par activité : clés étrangères, puis sécurité.
ALTER TABLE core.acces_activites
  ADD CONSTRAINT acces_activites_membre_fkey FOREIGN KEY (entreprise_id, user_id)
    REFERENCES public.cultiso_members(cultiso_id, user_id) ON DELETE CASCADE,
  ADD CONSTRAINT acces_activites_activite_fkey FOREIGN KEY (activite_id, entreprise_id)
    REFERENCES public.ateliers(id, cultiso_id) ON DELETE CASCADE;
ALTER TABLE core.acces_activites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Chacun voit ses accès, le propriétaire et le gérant tous" ON core.acces_activites FOR SELECT
  USING (user_id = auth.uid() OR core.peut_gerer(entreprise_id));
CREATE POLICY "Le propriétaire donne un accès" ON core.acces_activites FOR INSERT WITH CHECK (core.role_effectif(entreprise_id) = 'proprietaire');
CREATE POLICY "Le propriétaire retire un accès" ON core.acces_activites FOR DELETE USING (core.role_effectif(entreprise_id) = 'proprietaire');
GRANT SELECT, INSERT, DELETE ON core.acces_activites TO authenticated;
GRANT ALL ON core.acces_activites TO service_role;

-- Lecture des activités : toute la gestion, ou seulement les siennes (chef d'équipe, ouvrier).
DROP POLICY IF EXISTS "Les membres voient les ateliers" ON public.ateliers;
CREATE POLICY "Les membres voient les ateliers"
  ON public.ateliers FOR SELECT USING (core.voit_activite(cultiso_id, id));

-- 8. Plans : seule la gestion lit les plans et leurs lignes (finances) ; un plan lancé est figé en base.
DROP POLICY IF EXISTS "Les membres voient les plans" ON public.plans;
CREATE POLICY "Les membres voient les plans"
  ON public.plans FOR SELECT USING (core.peut_voir_gestion(cultiso_id));
DROP POLICY IF EXISTS "Les membres voient les lignes des plans" ON public.plan_lignes;
CREATE POLICY "Les membres voient les lignes des plans"
  ON public.plan_lignes FOR SELECT
  USING (plan_id IN (SELECT id FROM public.plans WHERE core.peut_voir_gestion(cultiso_id)));

-- Même règle pour l'ancienne table des écritures : les finances ne sont pas pour tout le monde.
DROP POLICY IF EXISTS "Members can view transactions" ON public.transactions;
CREATE POLICY "Members can view transactions"
  ON public.transactions FOR SELECT USING (core.peut_voir_gestion(cultiso_id));

ALTER TABLE public.plans ADD COLUMN IF NOT EXISTS lance_le TIMESTAMPTZ;
ALTER TABLE public.plan_lignes DROP CONSTRAINT IF EXISTS plan_lignes_origine_check;
ALTER TABLE public.plan_lignes ADD CONSTRAINT plan_lignes_origine_check CHECK (origine IN
  ('reference', 'estimation', 'ajustee_terrain', 'ajoutee_terrain', 'prix_marche', 'utilisateur', 'cultisia'));

-- Passage à « lancé » : date du lancement ; jamais de retour en arrière.
CREATE OR REPLACE FUNCTION plan.suivre_statut_plan()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.statut <> 'brouillon' AND NEW.statut = 'brouillon' THEN
    RAISE EXCEPTION 'Un plan lancé ou archivé ne redevient pas un brouillon : fais-en une variante.' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.statut = 'brouillon' AND NEW.statut <> 'brouillon' AND NEW.lance_le IS NULL THEN
    NEW.lance_le := now();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER plans_statut BEFORE UPDATE OF statut ON public.plans
  FOR EACH ROW EXECUTE PROCEDURE plan.suivre_statut_plan();

-- Gel des lignes : refus pour tous, y compris la clé de service. 42501 comme la politique RLS.
-- Déclencheur AFTER : les contraintes CHECK (23514) passent avant, ce qui garde les erreurs d'origine du service.
-- Exceptions : suppression en cascade avec le plan, et mise à null de atelier_id quand l'activité est supprimée.
CREATE OR REPLACE FUNCTION plan.geler_lignes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_statut TEXT;
  v_plan UUID := COALESCE(NEW.plan_id, OLD.plan_id);
BEGIN
  SELECT statut INTO v_statut FROM public.plans WHERE id = v_plan;
  IF v_statut IS NULL OR v_statut = 'brouillon' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.atelier_id IS NULL AND OLD.atelier_id IS NOT NULL
     AND (to_jsonb(NEW) - 'atelier_id' - 'updated_at') = (to_jsonb(OLD) - 'atelier_id' - 'updated_at') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Ce plan est lancé : son budget est la référence du plan contre réel et ne bouge plus.' USING ERRCODE = 'insufficient_privilege';
END;
$$;
CREATE TRIGGER plan_lignes_gel AFTER INSERT OR UPDATE OR DELETE ON public.plan_lignes
  FOR EACH ROW EXECUTE PROCEDURE plan.geler_lignes();

-- 9. Vues aux noms de la v0.3. Les droits de l'utilisateur s'appliquent (security_invoker).
CREATE VIEW core.entreprises WITH (security_invoker = true) AS
  SELECT id, name AS nom, location AS lieu, status AS statut, user_id AS proprietaire_id,
         pays, region, ville, devise, forme, date_creation, effectif_permanents, effectif_saisonniers,
         created_at, updated_at
  FROM public.cultisos;

CREATE VIEW core.membres WITH (security_invoker = true) AS
  SELECT id, cultiso_id AS entreprise_id, user_id, role, core.role_v03(role) AS role_v03, poste, created_at
  FROM public.cultiso_members;

CREATE VIEW core.activites WITH (security_invoker = true) AS
  SELECT id, cultiso_id AS entreprise_id, speculation_code, libelle AS nom, libre, type_activite,
         niveau_accompagnement, statut, site_id, taille, unite AS taille_unite, date_demarrage,
         libelle_cycle, responsable_id, created_at, updated_at
  FROM public.ateliers;

GRANT SELECT, INSERT, UPDATE, DELETE ON core.entreprises, core.membres, core.activites TO authenticated;
GRANT ALL ON core.entreprises, core.membres, core.activites TO service_role;
