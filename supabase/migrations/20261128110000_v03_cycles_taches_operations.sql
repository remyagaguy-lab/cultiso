-- Cultiso v0.3, tables 2/2 : cycles, tâches, fiches de tâche, opérations, lancement d'un plan.
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§5.2 à §5.4). Dépend de 20261128100000_v03_socle_core.sql.
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga.
-- Retour arrière : supabase/en-ligne/20261128_v03_retour_arriere.sql.
--
-- Zéro colonne métier : les mesures propres à un métier d'une observation vont dans « donnees » (JSONB).
-- Dates absolues. Le prévu vient du plan lancé (plan_lignes), le réel des opérations ; aucun calcul financier ici.

-- 1. Cycles : l'instance datée d'une activité. Le plan lancé est son budget de référence.
CREATE TABLE core.cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES public.cultisos(id) ON DELETE CASCADE,
  activite_id UUID NOT NULL,
  plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
  cycle_precedent_id UUID REFERENCES core.cycles(id) ON DELETE SET NULL,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  statut TEXT NOT NULL DEFAULT 'prevu' CHECK (statut IN ('prevu', 'en_cours', 'cloture', 'annule')),
  debut DATE NOT NULL,
  fin_prevue DATE,
  fin_reelle DATE,
  taille_valeur NUMERIC CHECK (taille_valeur > 0),
  taille_unite TEXT CHECK (taille_unite IS NULL OR length(taille_unite) BETWEEN 1 AND 30),
  bilan JSONB CHECK (bilan IS NULL OR jsonb_typeof(bilan) = 'object'),
  lance_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, entreprise_id),
  FOREIGN KEY (activite_id, entreprise_id) REFERENCES public.ateliers(id, cultiso_id) ON DELETE CASCADE,
  CHECK (fin_prevue IS NULL OR fin_prevue >= debut),
  CHECK (fin_reelle IS NULL OR fin_reelle >= debut),
  CHECK (statut <> 'cloture' OR fin_reelle IS NOT NULL),
  CHECK ((taille_valeur IS NULL) = (taille_unite IS NULL))
);
CREATE INDEX idx_cycles_entreprise_statut ON core.cycles(entreprise_id, statut);
CREATE INDEX idx_cycles_activite ON core.cycles(activite_id, debut DESC);
CREATE INDEX idx_cycles_plan ON core.cycles(plan_id);
CREATE TRIGGER update_cycles_modtime BEFORE UPDATE ON core.cycles
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

ALTER TABLE core.cycles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Les cycles de ses activités" ON core.cycles FOR SELECT USING (core.voit_activite(entreprise_id, activite_id));
CREATE POLICY "Propriétaire et gérant créent des cycles" ON core.cycles FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant modifient les cycles" ON core.cycles FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant suppriment des cycles" ON core.cycles FOR DELETE USING (core.peut_gerer(entreprise_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON core.cycles TO authenticated;
GRANT ALL ON core.cycles TO service_role;

-- 2. Tâches : le prévu (étapes types du calendrier).
CREATE TABLE ops.taches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  cycle_id UUID NOT NULL,
  activite_id UUID NOT NULL,
  ordre INTEGER NOT NULL DEFAULT 0 CHECK (ordre >= 0),
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 2 AND 200),
  categorie TEXT NOT NULL CHECK (categorie ~ '^[a-z0-9_]+$'),
  debut DATE NOT NULL,
  duree_jours INTEGER NOT NULL DEFAULT 1 CHECK (duree_jours >= 1),
  etat TEXT NOT NULL DEFAULT 'a_faire' CHECK (etat IN ('a_faire', 'en_cours', 'terminee', 'annulee')),
  terminee_le TIMESTAMPTZ,
  criticite TEXT NOT NULL DEFAULT 'normale' CHECK (criticite IN ('critique', 'important', 'normale')),
  assigne_a UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  plan_ligne_id UUID REFERENCES public.plan_lignes(id) ON DELETE SET NULL,
  -- Trace vers l'étape type du référentiel, sans clé étrangère : la tâche survit à la révision du référentiel.
  etape_ref_id UUID,
  recurrence JSONB CHECK (recurrence IS NULL OR jsonb_typeof(recurrence) = 'object'),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, entreprise_id),
  FOREIGN KEY (cycle_id, entreprise_id) REFERENCES core.cycles(id, entreprise_id) ON DELETE CASCADE,
  CHECK (etat <> 'terminee' OR terminee_le IS NOT NULL)
);
CREATE INDEX idx_taches_cycle ON ops.taches(cycle_id, ordre);
CREATE INDEX idx_taches_assigne ON ops.taches(assigne_a, debut);
CREATE INDEX idx_taches_entreprise_etat ON ops.taches(entreprise_id, etat, debut);
CREATE INDEX idx_taches_ligne ON ops.taches(plan_ligne_id);
CREATE TRIGGER update_taches_modtime BEFORE UPDATE ON ops.taches
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- Recopie l'activité du cycle, vérifie l'assigné, et limite l'ouvrier à l'état de ses tâches.
CREATE OR REPLACE FUNCTION ops.garder_tache()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, ops
AS $$
DECLARE
  v_activite UUID;
BEGIN
  SELECT activite_id INTO v_activite FROM core.cycles WHERE id = NEW.cycle_id AND entreprise_id = NEW.entreprise_id;
  IF v_activite IS NULL THEN
    RAISE EXCEPTION 'Cycle introuvable pour cette entreprise.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  NEW.activite_id := v_activite;
  IF NEW.assigne_a IS NOT NULL AND NOT core.est_membre_de(NEW.entreprise_id, NEW.assigne_a) THEN
    RAISE EXCEPTION 'La tâche ne peut être assignée qu''à un membre de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  -- Un ouvrier (clé de service exclue : auth.uid() est alors nul) ne change que l'état de ses tâches.
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL AND core.role_effectif(NEW.entreprise_id) = 'ouvrier' THEN
    IF OLD.assigne_a IS DISTINCT FROM auth.uid()
       OR (to_jsonb(NEW) - 'etat' - 'terminee_le' - 'updated_at') <> (to_jsonb(OLD) - 'etat' - 'terminee_le' - 'updated_at') THEN
      RAISE EXCEPTION 'Un ouvrier ne change que l''état de ses propres tâches.' USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER taches_garde BEFORE INSERT OR UPDATE ON ops.taches
  FOR EACH ROW EXECUTE PROCEDURE ops.garder_tache();

ALTER TABLE ops.taches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Les tâches de ses activités" ON ops.taches FOR SELECT USING (core.voit_activite(entreprise_id, activite_id));
CREATE POLICY "Tâches créées par ceux qui gèrent l'activité" ON ops.taches FOR INSERT
  WITH CHECK (core.peut_saisir(entreprise_id, (SELECT c.activite_id FROM core.cycles c WHERE c.id = cycle_id)));
CREATE POLICY "Tâches modifiées par la gestion ou l'ouvrier assigné" ON ops.taches FOR UPDATE
  USING (core.peut_saisir(entreprise_id, activite_id) OR (core.role_effectif(entreprise_id) = 'ouvrier' AND assigne_a = auth.uid()))
  WITH CHECK (core.peut_saisir(entreprise_id, activite_id) OR (core.role_effectif(entreprise_id) = 'ouvrier' AND assigne_a = auth.uid()));
CREATE POLICY "Tâches supprimées par ceux qui gèrent l'activité" ON ops.taches FOR DELETE USING (core.peut_saisir(entreprise_id, activite_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON ops.taches TO authenticated;
GRANT ALL ON ops.taches TO service_role;

-- 3. Fiches de tâche : le contenu qui guide (quoi, pourquoi, erreurs, réussite, matériel), avec son statut.
CREATE TABLE ops.fiches_tache (
  tache_id UUID PRIMARY KEY REFERENCES ops.taches(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL,
  statut_contenu TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut_contenu IN ('brouillon_ia', 'a_valider_par_expert', 'validee')),
  produit_et_dose_bloques BOOLEAN NOT NULL DEFAULT false,
  action TEXT,
  interet TEXT,
  erreurs TEXT,
  indicateur TEXT,
  materiel TEXT,
  fiche_ref_id UUID,
  source TEXT,
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (tache_id, entreprise_id) REFERENCES ops.taches(id, entreprise_id) ON DELETE CASCADE,
  -- Un produit ou une dose ne se débloque qu'avec un contenu validé par un expert.
  CHECK (NOT produit_et_dose_bloques OR statut_contenu <> 'validee'),
  CHECK (statut_contenu <> 'validee' OR (source IS NOT NULL AND valide_le IS NOT NULL))
);
CREATE INDEX idx_fiches_tache_entreprise ON ops.fiches_tache(entreprise_id, statut_contenu);
CREATE TRIGGER update_fiches_tache_modtime BEFORE UPDATE ON ops.fiches_tache
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- Un membre ne valide jamais une fiche : la validation vient du serveur (clé de service) ou de la future file des experts.
CREATE OR REPLACE FUNCTION ops.garder_fiche()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (NEW.statut_contenu = 'validee' OR NEW.valide_par IS NOT NULL OR NEW.valide_le IS NOT NULL)
     AND (TG_OP = 'INSERT' OR OLD.statut_contenu <> 'validee' OR NEW.statut_contenu <> 'validee') THEN
    RAISE EXCEPTION 'Seul un expert valide une fiche : un membre ne peut pas la marquer validée.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- Une fiche validée ne se réécrit pas depuis l'application : on repasse par la validation.
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL AND OLD.statut_contenu = 'validee' THEN
    RAISE EXCEPTION 'Une fiche validée ne se modifie pas : demande une nouvelle validation.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER fiches_tache_garde BEFORE INSERT OR UPDATE ON ops.fiches_tache
  FOR EACH ROW EXECUTE PROCEDURE ops.garder_fiche();

ALTER TABLE ops.fiches_tache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Les fiches des tâches visibles" ON ops.fiches_tache FOR SELECT
  USING (EXISTS (SELECT 1 FROM ops.taches t WHERE t.id = tache_id AND core.voit_activite(t.entreprise_id, t.activite_id)));
CREATE POLICY "Propriétaire et gérant écrivent les fiches" ON ops.fiches_tache FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant modifient les fiches" ON ops.fiches_tache FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant suppriment les fiches" ON ops.fiches_tache FOR DELETE USING (core.peut_gerer(entreprise_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON ops.fiches_tache TO authenticated;
GRANT ALL ON ops.fiches_tache TO service_role;

-- 4. Opérations : le réel (dépense, recette, transfert interne sans sortie d'argent, observation).
CREATE TABLE ops.operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES public.cultisos(id) ON DELETE CASCADE,
  cycle_id UUID,
  activite_id UUID,
  type TEXT NOT NULL CHECK (type IN ('depense', 'recette', 'transfert_interne', 'observation')),
  date_operation DATE NOT NULL DEFAULT CURRENT_DATE,
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 200),
  montant NUMERIC CHECK (montant >= 0),
  quantite NUMERIC CHECK (quantite >= 0),
  unite TEXT CHECK (unite IS NULL OR length(unite) BETWEEN 1 AND 30),
  plan_ligne_id UUID REFERENCES public.plan_lignes(id) ON DELETE SET NULL,
  tache_id UUID REFERENCES ops.taches(id) ON DELETE SET NULL,
  saisi_par UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  source TEXT NOT NULL DEFAULT 'saisie' CHECK (source IN ('saisie', 'voix', 'import', 'cultisia', 'transactions')),
  donnees JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(donnees) = 'object'),
  rapprochee_le TIMESTAMPTZ,
  transaction_id UUID UNIQUE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (cycle_id, entreprise_id) REFERENCES core.cycles(id, entreprise_id) ON DELETE CASCADE,
  CHECK (type = 'observation' OR montant IS NOT NULL)
);
CREATE INDEX idx_operations_date ON ops.operations(entreprise_id, date_operation DESC);
CREATE INDEX idx_operations_ligne ON ops.operations(plan_ligne_id);
CREATE INDEX idx_operations_cycle ON ops.operations(cycle_id, type);
CREATE TRIGGER update_operations_modtime BEFORE UPDATE ON ops.operations
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

CREATE OR REPLACE FUNCTION ops.garder_operation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, ops
AS $$
BEGIN
  IF NEW.cycle_id IS NOT NULL THEN
    SELECT activite_id INTO NEW.activite_id FROM core.cycles WHERE id = NEW.cycle_id AND entreprise_id = NEW.entreprise_id;
  END IF;
  -- La ligne du plan doit appartenir à un plan de la même entreprise.
  IF NEW.plan_ligne_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.plan_lignes l JOIN public.plans p ON p.id = l.plan_id
    WHERE l.id = NEW.plan_ligne_id AND p.cultiso_id = NEW.entreprise_id) THEN
    RAISE EXCEPTION 'Cette ligne de budget n''appartient pas à cette entreprise.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF NEW.tache_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ops.taches t WHERE t.id = NEW.tache_id AND t.entreprise_id = NEW.entreprise_id) THEN
    RAISE EXCEPTION 'Cette tâche n''appartient pas à cette entreprise.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  -- Le rapprochement est le travail du comptable (via le serveur) : un membre ne l'écrit pas lui-même.
  IF auth.uid() IS NOT NULL AND (TG_OP = 'INSERT' AND NEW.rapprochee_le IS NOT NULL
      OR TG_OP = 'UPDATE' AND NEW.rapprochee_le IS DISTINCT FROM OLD.rapprochee_le) THEN
    RAISE EXCEPTION 'Le rapprochement est réservé au serveur.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER operations_garde BEFORE INSERT OR UPDATE ON ops.operations
  FOR EACH ROW EXECUTE PROCEDURE ops.garder_operation();

ALTER TABLE ops.operations ENABLE ROW LEVEL SECURITY;
-- Lecture : gestion complète, ou activités ouvertes au chef d'équipe. L'ouvrier ne voit aucune opération.
CREATE POLICY "Les opérations visibles" ON ops.operations FOR SELECT
  USING (core.peut_voir_gestion(entreprise_id) OR (core.role_effectif(entreprise_id) = 'chef_equipe' AND core.voit_activite(entreprise_id, activite_id)));
CREATE POLICY "Opérations saisies par ceux qui gèrent l'activité" ON ops.operations FOR INSERT
  WITH CHECK (core.peut_saisir(entreprise_id, (SELECT c.activite_id FROM core.cycles c WHERE c.id = cycle_id)));
CREATE POLICY "Opérations modifiées par ceux qui gèrent l'activité" ON ops.operations FOR UPDATE
  USING (core.peut_saisir(entreprise_id, activite_id)) WITH CHECK (core.peut_saisir(entreprise_id, activite_id));
CREATE POLICY "Propriétaire et gérant suppriment des opérations" ON ops.operations FOR DELETE USING (core.peut_gerer(entreprise_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON ops.operations TO authenticated;
GRANT ALL ON ops.operations TO service_role;

-- 5. Miroir de l'ancienne table « transactions » jusqu'à ce que l'API écrive dans ops.operations.
INSERT INTO ops.operations (entreprise_id, type, date_operation, libelle, montant, source, transaction_id, created_at)
SELECT t.cultiso_id, CASE t.type WHEN 'income' THEN 'recette' ELSE 'depense' END, t.date,
       left(COALESCE(NULLIF(trim(t.description), ''), t.category, 'Opération'), 200),
       t.amount, 'transactions', t.id, t.created_at
FROM public.transactions t
WHERE t.amount >= 0
ON CONFLICT (transaction_id) DO NOTHING;

CREATE OR REPLACE FUNCTION ops.refleter_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, ops
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM ops.operations WHERE transaction_id = OLD.id;
    RETURN OLD;
  END IF;
  IF NEW.amount < 0 THEN
    RETURN NEW;
  END IF;
  INSERT INTO ops.operations (entreprise_id, type, date_operation, libelle, montant, source, transaction_id, saisi_par)
  VALUES (NEW.cultiso_id, CASE NEW.type WHEN 'income' THEN 'recette' ELSE 'depense' END, NEW.date,
          left(COALESCE(NULLIF(trim(NEW.description), ''), NEW.category, 'Opération'), 200), NEW.amount, 'transactions', NEW.id, NULL)
  ON CONFLICT (transaction_id) DO UPDATE
    SET type = EXCLUDED.type, date_operation = EXCLUDED.date_operation, libelle = EXCLUDED.libelle, montant = EXCLUDED.montant;
  RETURN NEW;
END;
$$;
CREATE TRIGGER transactions_miroir AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE PROCEDURE ops.refleter_transaction();

-- 6. Lancer un plan : il devient la référence, un cycle naît par activité du plan.
--    Appelée avec les droits de l'utilisateur : la RLS décide (propriétaire ou gérant). Le calendrier (tâches)
--    est ensuite généré par le moteur de calendrier, pas ici.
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
         p_debut, a.taille, a.unite, now()
  FROM public.ateliers a
  WHERE a.id IN (SELECT DISTINCT atelier_id FROM public.plan_lignes WHERE plan_id = p_plan_id AND atelier_id IS NOT NULL)
  RETURNING *;
END;
$$;
REVOKE ALL ON FUNCTION plan.lancer(UUID, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION plan.lancer(UUID, DATE) TO authenticated, service_role;

-- 7. Plan contre réel : le réel par ligne du budget de référence. Le prévu et l'écart viennent du moteur.
CREATE VIEW plan.reel_par_ligne WITH (security_invoker = true) AS
  SELECT l.id AS plan_ligne_id, l.plan_id, c.id AS cycle_id,
         COALESCE(SUM(o.montant) FILTER (WHERE o.type = 'depense'), 0) AS depenses_reelles,
         COALESCE(SUM(o.montant) FILTER (WHERE o.type = 'recette'), 0) AS recettes_reelles,
         COALESCE(SUM(o.montant) FILTER (WHERE o.type = 'transfert_interne'), 0) AS transferts_internes,
         COUNT(o.id) AS nombre_operations
  FROM public.plan_lignes l
  JOIN public.plans p ON p.id = l.plan_id AND p.statut <> 'brouillon'
  LEFT JOIN core.cycles c ON c.plan_id = l.plan_id AND c.activite_id = l.atelier_id
  LEFT JOIN ops.operations o ON o.plan_ligne_id = l.id
  GROUP BY l.id, l.plan_id, c.id;
GRANT SELECT ON plan.reel_par_ligne TO authenticated, service_role;
