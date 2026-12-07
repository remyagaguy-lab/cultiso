-- Retour arrière de l'étape T3 (20261128130000) : remet cultisos, cultiso_members et ateliers dans « public » avec leurs noms et colonnes d'origine,
-- les fonctions et les vues core.* telles qu'elles étaient après T2. Aucune donnée perdue (les lignes suivent les tables). Rejouable.
-- Ordre des retours arrière, du plus récent au plus ancien : compte, conseil, T3 (ce fichier), T2, socle v0.3.
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

-- Les vues de compatibilité cèdent la place aux tables.
DO $$
DECLARE n TEXT;
BEGIN
  FOREACH n IN ARRAY ARRAY['ateliers', 'cultiso_members', 'cultisos'] LOOP
    IF EXISTS (SELECT 1 FROM pg_class WHERE oid = to_regclass('public.' || n) AND relkind = 'v') THEN
      EXECUTE format('DROP VIEW public.%I', n);
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF (SELECT relkind FROM pg_class WHERE oid = to_regclass('core.entreprises')) = 'r' THEN
    ALTER TABLE core.entreprises SET SCHEMA public;
    ALTER TABLE core.membres SET SCHEMA public;
    ALTER TABLE core.activites SET SCHEMA public;
    ALTER TABLE public.entreprises RENAME TO cultisos;
    ALTER TABLE public.membres RENAME TO cultiso_members;
    ALTER TABLE public.activites RENAME TO ateliers;
    ALTER TABLE public.cultiso_members DROP COLUMN role_v03;
    ALTER TABLE public.cultisos RENAME COLUMN nom TO name;
    ALTER TABLE public.cultisos RENAME COLUMN lieu TO location;
    ALTER TABLE public.cultisos RENAME COLUMN statut TO status;
    ALTER TABLE public.cultisos RENAME COLUMN proprietaire_id TO user_id;
    ALTER TABLE public.cultisos RENAME COLUMN domaine TO domain;
    ALTER TABLE public.cultisos RENAME COLUMN surface TO surface_area;
    ALTER TABLE public.cultisos RENAME COLUMN surface_unite TO surface_unit;
    ALTER TABLE public.cultiso_members RENAME COLUMN entreprise_id TO cultiso_id;
    ALTER TABLE public.ateliers RENAME COLUMN entreprise_id TO cultiso_id;
    ALTER TABLE public.ateliers RENAME COLUMN nom TO libelle;
    ALTER TABLE public.ateliers RENAME COLUMN taille_unite TO unite;
    GRANT ALL ON public.cultisos, public.cultiso_members, public.ateliers TO anon, authenticated, service_role;
  END IF;
END $$;

-- Fonctions telles qu'elles étaient avant T3 (relevées dans la base avant l'application), puis vues core.* de T1 et T2.
-- Le bloc ne fait rien si le schéma core a disparu (retour arrière déjà joué).
DO $garde$
BEGIN
  IF to_regnamespace('core') IS NULL OR to_regnamespace('plan') IS NULL OR to_regnamespace('ops') IS NULL THEN
    RAISE NOTICE 'Retour arrière T3 : schémas absents, fonctions et vues non recréées.';
    RETURN;
  END IF;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION public.handle_new_cultiso()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.cultiso_members (cultiso_id, user_id, role)
  VALUES (NEW.id, NEW.user_id, 'owner');
  RETURN NEW;
END;
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION public.mes_exploitations()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT cultiso_id FROM public.cultiso_members WHERE user_id = auth.uid();
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION public.est_proprietaire(p_cultiso_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'proprietaire')
  );
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION public.peut_modifier(p_cultiso_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'collaborator', 'proprietaire', 'gerant')
  );
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION core.role_effectif(p_entreprise uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
  SELECT core.role_v03(role) FROM public.cultiso_members WHERE cultiso_id = p_entreprise AND user_id = auth.uid();
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION core.est_membre_de(p_entreprise uuid, p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.cultiso_members WHERE cultiso_id = p_entreprise AND user_id = p_user);
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION core.garder_un_proprietaire()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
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
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION core.remplir_type_activite()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'ref'
AS $function$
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
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE FUNCTION plan.lancer(p_plan_id uuid, p_debut date)
 RETURNS SETOF core.cycles
 LANGUAGE plpgsql
 SET search_path TO 'public', 'core', 'plan'
AS $function$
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
         p_debut, a.taille, a.unite, now()
  FROM public.ateliers a
  WHERE a.id IN (SELECT DISTINCT atelier_id FROM public.plan_lignes WHERE plan_id = p_plan_id AND atelier_id IS NOT NULL)
  RETURNING *;
END;
$function$
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE VIEW core.entreprises WITH (security_invoker = true) AS
  SELECT id, name AS nom, location AS lieu, status AS statut, user_id AS proprietaire_id,
         pays, region, ville, devise, forme, date_creation, effectif_permanents, effectif_saisonniers,
         created_at, updated_at,
         domain AS domaine, surface_area AS surface, surface_unit AS surface_unite
  FROM public.cultisos
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE VIEW core.membres WITH (security_invoker = true) AS
  SELECT id, cultiso_id AS entreprise_id, user_id, role, core.role_v03(role) AS role_v03, poste, created_at
  FROM public.cultiso_members
$ex$;
  EXECUTE $ex$
CREATE OR REPLACE VIEW core.activites WITH (security_invoker = true) AS
  SELECT id, cultiso_id AS entreprise_id, speculation_code, libelle AS nom, libre, type_activite,
         niveau_accompagnement, statut, site_id, taille, unite AS taille_unite, date_demarrage,
         libelle_cycle, responsable_id, created_at, updated_at
  FROM public.ateliers
$ex$;
  EXECUTE $ex$
GRANT SELECT, INSERT, UPDATE, DELETE ON core.entreprises, core.membres, core.activites TO authenticated
$ex$;
  EXECUTE $ex$
GRANT ALL ON core.entreprises, core.membres, core.activites TO service_role
$ex$;
END $garde$;

COMMIT;
