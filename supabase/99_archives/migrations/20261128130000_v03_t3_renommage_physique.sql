-- Cultiso v0.3, étape T3 : renommage physique de cultisos, cultiso_members et ateliers vers le schéma core.
--   public.cultisos         -> core.entreprises   (colonnes : nom, lieu, statut, proprietaire_id, domaine, surface, surface_unite)
--   public.cultiso_members  -> core.membres       (colonne : entreprise_id ; colonne calculée role_v03)
--   public.ateliers         -> core.activites     (colonnes : entreprise_id, nom, taille_unite)
-- Les anciens noms restent en vue dans « public » (security_invoker, modifiables, mêmes colonnes qu'avant) : l'API Cultiplan,
-- le front et les 140 tests continuent de fonctionner. Les clés étrangères, politiques RLS, déclencheurs, index suivent la table.
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§3, T3). Décision de Remyaga du 28/11/2026.
-- Les vues core.* de T1 et T2 avaient déjà la forme finale : le code écrit pour T2 n'a rien à changer.
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga (voir le plan de bascule dans TABLES-V03.md).
-- Retour arrière : supabase/en-ligne/20261128_v03_t3_retour_arriere.sql.
-- À exécuter dans UNE transaction (psql --single-transaction) : un verrou exclusif bref est pris sur les trois tables.

-- 1. Les vues core.* de T1 et T2 cèdent la place aux tables.
DROP VIEW IF EXISTS core.activites;
DROP VIEW IF EXISTS core.membres;
DROP VIEW IF EXISTS core.entreprises;

-- 2. Colonnes aux noms de la v0.3.
ALTER TABLE public.cultisos RENAME COLUMN name TO nom;
ALTER TABLE public.cultisos RENAME COLUMN location TO lieu;
ALTER TABLE public.cultisos RENAME COLUMN status TO statut;
ALTER TABLE public.cultisos RENAME COLUMN user_id TO proprietaire_id;
ALTER TABLE public.cultisos RENAME COLUMN domain TO domaine;
ALTER TABLE public.cultisos RENAME COLUMN surface_area TO surface;
ALTER TABLE public.cultisos RENAME COLUMN surface_unit TO surface_unite;
ALTER TABLE public.cultiso_members RENAME COLUMN cultiso_id TO entreprise_id;
ALTER TABLE public.ateliers RENAME COLUMN cultiso_id TO entreprise_id;
ALTER TABLE public.ateliers RENAME COLUMN libelle TO nom;
ALTER TABLE public.ateliers RENAME COLUMN unite TO taille_unite;
-- Le rôle v0.3 devient une colonne (calculée, jamais écrite) : la valeur stockée reste « role ».
ALTER TABLE public.cultiso_members ADD COLUMN role_v03 TEXT GENERATED ALWAYS AS (
  CASE role WHEN 'owner' THEN 'proprietaire' WHEN 'collaborator' THEN 'gerant' WHEN 'viewer' THEN 'comptable' ELSE role END) STORED;

-- 3. Déplacement et noms.
ALTER TABLE public.cultisos RENAME TO entreprises;
ALTER TABLE public.cultiso_members RENAME TO membres;
ALTER TABLE public.ateliers RENAME TO activites;
ALTER TABLE public.entreprises SET SCHEMA core;
ALTER TABLE public.membres SET SCHEMA core;
ALTER TABLE public.activites SET SCHEMA core;
REVOKE ALL ON core.entreprises, core.membres, core.activites FROM anon;

-- 4. Fonctions : réécrites pour les nouveaux noms (le texte SQL d'une fonction ne suit pas un renommage tout seul).
CREATE OR REPLACE FUNCTION public.handle_new_cultiso()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  INSERT INTO core.membres (entreprise_id, user_id, role)
  VALUES (NEW.id, NEW.proprietaire_id, 'owner');
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.mes_exploitations()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT entreprise_id FROM core.membres WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.est_proprietaire(p_cultiso_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT EXISTS (
    SELECT 1 FROM core.membres
    WHERE entreprise_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'proprietaire')
  );
$$;

CREATE OR REPLACE FUNCTION public.peut_modifier(p_cultiso_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT EXISTS (
    SELECT 1 FROM core.membres
    WHERE entreprise_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'collaborator', 'proprietaire', 'gerant')
  );
$$;

CREATE OR REPLACE FUNCTION core.role_effectif(p_entreprise UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT role_v03 FROM core.membres WHERE entreprise_id = p_entreprise AND user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION core.est_membre_de(p_entreprise UUID, p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT EXISTS (SELECT 1 FROM core.membres WHERE entreprise_id = p_entreprise AND user_id = p_user);
$$;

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
       SELECT 1 FROM core.membres m
       WHERE m.entreprise_id = OLD.entreprise_id AND m.id <> OLD.id AND m.role_v03 = 'proprietaire') THEN
    RAISE EXCEPTION 'Une entreprise garde toujours au moins un propriétaire.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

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
  IF NEW.responsable_id IS NOT NULL AND NOT core.est_membre_de(NEW.entreprise_id, NEW.responsable_id) THEN
    RAISE EXCEPTION 'Le responsable d''une activité doit être membre de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION plan.lancer(p_plan_id UUID, p_debut DATE)
RETURNS SETOF core.cycles
LANGUAGE plpgsql
SET search_path = public, core, plan
AS $$
DECLARE
  v_plan public.plans%ROWTYPE;
BEGIN
  SELECT * INTO v_plan FROM public.plans WHERE id = p_plan_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plan introuvable.' USING ERRCODE = 'no_data_found';
  END IF;
  IF NOT core.peut_gerer(v_plan.cultiso_id) THEN
    RAISE EXCEPTION 'Seuls le propriétaire et le gérant lancent un plan.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_plan.statut <> 'brouillon' THEN
    RAISE EXCEPTION 'Ce plan est déjà lancé ou archivé.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_plan.resultats IS NULL THEN
    RAISE EXCEPTION 'Calcule le plan avant de le lancer.' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.plan_lignes WHERE plan_id = p_plan_id AND atelier_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Aucune ligne de ce plan n''est rattachée à une activité : rien à lancer.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.plans SET statut = 'lance', lance_le = now() WHERE id = p_plan_id;

  RETURN QUERY
  INSERT INTO core.cycles (entreprise_id, activite_id, plan_id, nom, statut, debut, taille_valeur, taille_unite, lance_le)
  SELECT v_plan.cultiso_id, a.id, p_plan_id, left(v_plan.titre, 120),
         CASE WHEN p_debut <= CURRENT_DATE THEN 'en_cours' ELSE 'prevu' END,
         p_debut, a.taille, a.taille_unite, now()
  FROM core.activites a
  WHERE a.id IN (SELECT DISTINCT atelier_id FROM public.plan_lignes WHERE plan_id = p_plan_id AND atelier_id IS NOT NULL)
  RETURNING *;
END;
$$;

-- 5. Anciens noms : vues de compatibilité dans « public », mêmes colonnes et mêmes droits d'usage qu'avant.
CREATE VIEW public.cultisos WITH (security_invoker = true) AS
  SELECT id, proprietaire_id AS user_id, nom AS name, domaine AS domain, statut AS status, surface AS surface_area,
         surface_unite AS surface_unit, lieu AS location, created_at, updated_at,
         pays, region, ville, devise, forme, date_creation, effectif_permanents, effectif_saisonniers
  FROM core.entreprises;

CREATE VIEW public.cultiso_members WITH (security_invoker = true) AS
  SELECT id, entreprise_id AS cultiso_id, user_id, role, created_at, poste
  FROM core.membres;

CREATE VIEW public.ateliers WITH (security_invoker = true) AS
  SELECT id, entreprise_id AS cultiso_id, speculation_code, taille, taille_unite AS unite, date_demarrage, nom AS libelle,
         created_at, updated_at, libre, type_activite, niveau_accompagnement, statut, site_id, libelle_cycle, responsable_id
  FROM core.activites;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cultisos, public.cultiso_members, public.ateliers TO authenticated;
GRANT ALL ON public.cultisos, public.cultiso_members, public.ateliers TO service_role;
