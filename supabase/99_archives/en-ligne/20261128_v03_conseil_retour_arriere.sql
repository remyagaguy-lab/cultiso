-- Retour arrière du schéma « conseil » (20261128140000) : supprime les demandes d'expertise et leurs pièces, retire les politiques
-- de lecture du conseiller, remet mes_exploitations() telle qu'elle était après T3.
-- DONNÉES PERDUES : toutes les demandes d'expertise et leurs dossiers joints. Sauvegarder avant tout usage en ligne.
-- Rejouable. À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $$
DECLARE
  d TEXT[];
BEGIN
  FOREACH d SLICE 1 IN ARRAY ARRAY[
    ARRAY['ops.operations', 'Le conseiller lit les opérations du cycle joint'],
    ARRAY['ops.taches', 'Le conseiller lit les tâches du cycle joint'],
    ARRAY['core.cycles', 'Le conseiller lit le cycle joint'],
    ARRAY['core.activites', 'Le conseiller lit l''activité jointe'],
    ARRAY['public.plan_lignes', 'Le conseiller lit les lignes du plan joint'],
    ARRAY['public.plans', 'Le conseiller lit le plan joint'],
    ARRAY['core.entreprises', 'Le conseiller lit l''entreprise d''une demande ouverte']] LOOP
    IF to_regclass(d[1]) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON %s', d[2], d[1]);
    END IF;
  END LOOP;
END $$;

DROP SCHEMA IF EXISTS conseil CASCADE;
DROP FUNCTION IF EXISTS core.role_effectif_de(UUID, UUID);

DO $$
BEGIN
  IF to_regclass('core.membres') IS NOT NULL THEN
    EXECUTE $f$CREATE OR REPLACE FUNCTION public.mes_exploitations() RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = public, core AS $b$ SELECT entreprise_id FROM core.membres WHERE user_id = auth.uid(); $b$
    $f$;
  ELSE
    EXECUTE $f$CREATE OR REPLACE FUNCTION public.mes_exploitations() RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER
      SET search_path = public AS $b$ SELECT cultiso_id FROM public.cultiso_members WHERE user_id = auth.uid(); $b$
    $f$;
  END IF;
END $$;

-- Politique d'origine des anciens plans d'affaires (la table des membres porte le nom de l'état de la base : core.membres après T3).
DROP POLICY IF EXISTS "Members can view business_plans" ON public.business_plans;
DO $$
BEGIN
  IF to_regclass('core.membres') IS NOT NULL THEN
    EXECUTE $q$CREATE POLICY "Members can view business_plans" ON public.business_plans FOR SELECT
      USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM core.membres WHERE membres.entreprise_id = business_plans.cultiso_id AND membres.user_id = auth.uid()))$q$;
  ELSE
    EXECUTE $q$CREATE POLICY "Members can view business_plans" ON public.business_plans FOR SELECT
      USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.cultiso_members WHERE cultiso_members.cultiso_id = business_plans.cultiso_id AND cultiso_members.user_id = auth.uid()))$q$;
  END IF;
END $$;

COMMIT;
