-- Retour arrière des migrations Cultiso v0.3 (20261128100000 et 20261128110000).
-- Remet la base dans l'état d'avant : supprime les objets ajoutés, rend aux fonctions, politiques et contraintes
-- leur définition d'origine. À lancer sur la base locale, ou en ligne UNIQUEMENT avec le feu vert de Remyaga.
--
-- DONNÉES PERDUES par ce retour arrière : sites, accès par activité, cycles, tâches, fiches, opérations,
-- activités libres (sans spéculation), rôles v0.3 (les membres chef_equipe, ouvrier, comptable, conseiller,
-- proprietaire, gerant redeviennent owner, collaborator ou viewer). Les données des anciennes tables
-- (cultisos, ateliers avec spéculation, plans, plan_lignes, transactions) sont conservées.
-- Sauvegarder avant de l'exécuter en ligne. Rejouable sans erreur.

BEGIN;

-- Miroir et opérations, puis tâches, cycles.
DROP TRIGGER IF EXISTS transactions_miroir ON public.transactions;
DROP FUNCTION IF EXISTS ops.refleter_transaction();
DROP VIEW IF EXISTS plan.reel_par_ligne;
DROP FUNCTION IF EXISTS plan.lancer(UUID, DATE);
DROP TABLE IF EXISTS ops.operations;
DROP TABLE IF EXISTS ops.fiches_tache;
DROP TABLE IF EXISTS ops.taches;
DROP TABLE IF EXISTS core.cycles;
DROP FUNCTION IF EXISTS ops.garder_operation();
DROP FUNCTION IF EXISTS ops.garder_fiche();
DROP FUNCTION IF EXISTS ops.garder_tache();

-- Vues aux noms v0.3.
DROP VIEW IF EXISTS core.activites;
DROP VIEW IF EXISTS core.membres;
DROP VIEW IF EXISTS core.entreprises;

-- Gel des plans.
DROP TRIGGER IF EXISTS plan_lignes_gel ON public.plan_lignes;
DROP TRIGGER IF EXISTS plans_statut ON public.plans;
DROP FUNCTION IF EXISTS plan.geler_lignes();
DROP FUNCTION IF EXISTS plan.suivre_statut_plan();
-- Les lignes « ajoutee_terrain » n'existent plus dans le CHECK d'origine : on les range sous « ajustee_terrain ».
UPDATE public.plan_lignes SET origine = 'ajustee_terrain' WHERE origine = 'ajoutee_terrain';
ALTER TABLE public.plan_lignes DROP CONSTRAINT IF EXISTS plan_lignes_origine_check;
ALTER TABLE public.plan_lignes ADD CONSTRAINT plan_lignes_origine_check CHECK (origine IN
  ('reference', 'estimation', 'ajustee_terrain', 'prix_marche', 'utilisateur', 'cultisia'));
ALTER TABLE public.plans DROP COLUMN IF EXISTS lance_le;

-- Politiques de lecture d'origine.
DROP POLICY IF EXISTS "Les membres voient les plans" ON public.plans;
CREATE POLICY "Les membres voient les plans"
  ON public.plans FOR SELECT USING (cultiso_id IN (SELECT public.mes_exploitations()));
DROP POLICY IF EXISTS "Les membres voient les lignes des plans" ON public.plan_lignes;
CREATE POLICY "Les membres voient les lignes des plans"
  ON public.plan_lignes FOR SELECT
  USING (plan_id IN (SELECT id FROM public.plans WHERE cultiso_id IN (SELECT public.mes_exploitations())));
DROP POLICY IF EXISTS "Members can view transactions" ON public.transactions;
CREATE POLICY "Members can view transactions"
  ON public.transactions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.cultiso_members WHERE cultiso_id = transactions.cultiso_id AND user_id = auth.uid()));

-- Activités : retour aux ateliers d'origine.
DELETE FROM public.ateliers WHERE speculation_code IS NULL;
DROP TABLE IF EXISTS core.acces_activites;
DROP POLICY IF EXISTS "Les membres voient les ateliers" ON public.ateliers;
CREATE POLICY "Les membres voient les ateliers"
  ON public.ateliers FOR SELECT USING (cultiso_id IN (SELECT public.mes_exploitations()));
DROP TRIGGER IF EXISTS ateliers_type_activite ON public.ateliers;
DROP FUNCTION IF EXISTS core.remplir_type_activite();
ALTER TABLE public.ateliers DROP CONSTRAINT IF EXISTS ateliers_libre_coherent;
ALTER TABLE public.ateliers DROP CONSTRAINT IF EXISTS ateliers_site_fkey;
ALTER TABLE public.ateliers DROP CONSTRAINT IF EXISTS ateliers_id_entreprise_key;
DROP INDEX IF EXISTS public.idx_ateliers_site;
ALTER TABLE public.ateliers
  DROP COLUMN IF EXISTS libre, DROP COLUMN IF EXISTS type_activite, DROP COLUMN IF EXISTS niveau_accompagnement,
  DROP COLUMN IF EXISTS statut, DROP COLUMN IF EXISTS site_id, DROP COLUMN IF EXISTS libelle_cycle,
  DROP COLUMN IF EXISTS responsable_id;
ALTER TABLE public.ateliers ALTER COLUMN speculation_code SET NOT NULL;

DROP TABLE IF EXISTS core.sites;
DROP FUNCTION IF EXISTS core.refuser_boucle_site();

-- Entreprise.
ALTER TABLE public.cultisos
  DROP COLUMN IF EXISTS pays, DROP COLUMN IF EXISTS region, DROP COLUMN IF EXISTS ville, DROP COLUMN IF EXISTS devise,
  DROP COLUMN IF EXISTS forme, DROP COLUMN IF EXISTS date_creation, DROP COLUMN IF EXISTS effectif_permanents,
  DROP COLUMN IF EXISTS effectif_saisonniers;

-- Membres : rôles d'origine.
DROP TRIGGER IF EXISTS cultiso_members_dernier_proprietaire ON public.cultiso_members;
DROP FUNCTION IF EXISTS core.garder_un_proprietaire();
DROP POLICY IF EXISTS "Le propriétaire modifie les rôles" ON public.cultiso_members;
DROP POLICY IF EXISTS "Le propriétaire retire un membre, chacun peut partir" ON public.cultiso_members;
UPDATE public.cultiso_members SET role = CASE role
  WHEN 'proprietaire' THEN 'owner' WHEN 'gerant' THEN 'collaborator' ELSE 'viewer' END
  WHERE role NOT IN ('owner', 'collaborator', 'viewer');
ALTER TABLE public.cultiso_members DROP CONSTRAINT IF EXISTS cultiso_members_role_check;
ALTER TABLE public.cultiso_members ADD CONSTRAINT cultiso_members_role_check CHECK (role IN ('owner', 'collaborator', 'viewer'));
ALTER TABLE public.cultiso_members DROP COLUMN IF EXISTS poste;

-- Fonctions d'origine (définitions des migrations 20260917174600 / 20261126120100 / 20261126130000).
CREATE OR REPLACE FUNCTION public.est_proprietaire(p_cultiso_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role = 'owner'
  );
$$;
CREATE OR REPLACE FUNCTION public.peut_modifier(p_cultiso_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cultiso_members
    WHERE cultiso_id = p_cultiso_id AND user_id = auth.uid() AND role IN ('owner', 'collaborator')
  );
$$;

-- Fonctions d'appui du schéma core, puis schémas.
DROP FUNCTION IF EXISTS core.peut_saisir(UUID, UUID);
DROP FUNCTION IF EXISTS core.voit_activite(UUID, UUID);
DROP FUNCTION IF EXISTS core.est_membre_de(UUID, UUID);
DROP FUNCTION IF EXISTS core.peut_voir_gestion(UUID);
DROP FUNCTION IF EXISTS core.peut_gerer(UUID);
DROP FUNCTION IF EXISTS core.est_equipe(UUID);
DROP FUNCTION IF EXISTS core.role_effectif(UUID);
DROP FUNCTION IF EXISTS core.role_v03(TEXT);
DROP SCHEMA IF EXISTS ops;
DROP SCHEMA IF EXISTS plan;
DROP SCHEMA IF EXISTS core;

COMMIT;
