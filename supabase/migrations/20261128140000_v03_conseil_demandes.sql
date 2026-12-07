-- Cultiso v0.3, phase A : schéma « conseil » (demandes d'expertise avec dossier joint, statuts, accès du conseiller invité).
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§4.1 rôle conseiller, §6, §13 ARCHITECTURE-CIBLE). Dépend de T3 (20261128130000).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga ; exposer aussi le schéma « conseil » (Settings > API).
-- Retour arrière : supabase/en-ligne/20261128_v03_conseil_retour_arriere.sql.
--
-- Principe : le conseiller invité est un membre au rôle « conseiller » (ajouté par le propriétaire). Il ne voit RIEN de l'entreprise
-- tant qu'une demande ne lui est pas adressée ; la demande ouvre en lecture seule les seules pièces jointes (plan, cycle, activité).
-- La règle passe par core.role_effectif() : un membre qui n'est plus conseiller (ou n'est plus membre) perd l'accès aussitôt.

CREATE SCHEMA IF NOT EXISTS conseil;
GRANT USAGE ON SCHEMA conseil TO authenticated, service_role;

-- 1. Un conseiller n'est plus « membre » au sens des politiques existantes (business_plans, contexte terrain, profils, écritures...).
--    Toutes ces politiques passent par mes_exploitations() : on corrige à la source.
CREATE OR REPLACE FUNCTION public.mes_exploitations()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT entreprise_id FROM core.membres WHERE user_id = auth.uid() AND role_v03 <> 'conseiller';
$$;

-- La politique de lecture des anciens plans d'affaires interrogeait la table des membres sans exclure le conseiller.
DROP POLICY IF EXISTS "Members can view business_plans" ON public.business_plans;
CREATE POLICY "Members can view business_plans" ON public.business_plans FOR SELECT
  USING (auth.uid() = user_id OR cultiso_id IN (SELECT public.mes_exploitations()));

-- 2. Demandes d'expertise.
CREATE TABLE conseil.demandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  demandeur_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  conseiller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  objet TEXT NOT NULL CHECK (length(objet) BETWEEN 3 AND 200),
  -- Liste ouverte (projet_verifie, diagnostic, avis_technique...) : une nouvelle expertise ne demande pas de migration.
  type_expertise TEXT NOT NULL CHECK (type_expertise ~ '^[a-z0-9_]+$'),
  message TEXT CHECK (message IS NULL OR length(message) <= 4000),
  statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN
    ('brouillon', 'envoyee', 'acceptee', 'en_cours', 'repondue', 'cloturee', 'refusee', 'annulee')),
  reponse TEXT CHECK (reponse IS NULL OR length(reponse) <= 20000),
  envoyee_le TIMESTAMPTZ,
  repondue_le TIMESTAMPTZ,
  cloturee_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, entreprise_id),
  CHECK (statut IN ('brouillon', 'annulee') OR envoyee_le IS NOT NULL),
  CHECK (statut <> 'repondue' OR (reponse IS NOT NULL AND repondue_le IS NOT NULL)),
  CHECK (statut NOT IN ('acceptee', 'en_cours', 'repondue') OR conseiller_id IS NOT NULL)
);
CREATE INDEX idx_demandes_entreprise ON conseil.demandes(entreprise_id, statut);
CREATE INDEX idx_demandes_conseiller ON conseil.demandes(conseiller_id, statut);
CREATE TRIGGER update_demandes_modtime BEFORE UPDATE ON conseil.demandes
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 3. Dossier joint : ce que le conseiller a le droit de lire, pièce par pièce.
CREATE TABLE conseil.pieces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  demande_id UUID NOT NULL,
  entreprise_id UUID NOT NULL,
  nature TEXT NOT NULL CHECK (nature IN ('plan', 'cycle', 'activite')),
  plan_id UUID REFERENCES public.plans(id) ON DELETE CASCADE,
  cycle_id UUID,
  activite_id UUID,
  libelle TEXT CHECK (libelle IS NULL OR length(libelle) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (demande_id, entreprise_id) REFERENCES conseil.demandes(id, entreprise_id) ON DELETE CASCADE,
  FOREIGN KEY (cycle_id, entreprise_id) REFERENCES core.cycles(id, entreprise_id) ON DELETE CASCADE,
  FOREIGN KEY (activite_id, entreprise_id) REFERENCES core.activites(id, entreprise_id) ON DELETE CASCADE,
  CHECK ((nature = 'plan' AND plan_id IS NOT NULL AND cycle_id IS NULL AND activite_id IS NULL)
      OR (nature = 'cycle' AND cycle_id IS NOT NULL AND plan_id IS NULL AND activite_id IS NULL)
      OR (nature = 'activite' AND activite_id IS NOT NULL AND plan_id IS NULL AND cycle_id IS NULL))
);
CREATE INDEX idx_pieces_demande ON conseil.pieces(demande_id);
CREATE INDEX idx_pieces_plan ON conseil.pieces(plan_id);
CREATE INDEX idx_pieces_cycle ON conseil.pieces(cycle_id);
CREATE INDEX idx_pieces_activite ON conseil.pieces(activite_id);
CREATE UNIQUE INDEX uq_pieces_objet ON conseil.pieces(demande_id, nature, COALESCE(plan_id, cycle_id, activite_id));

-- 4. Fonctions d'appui (SECURITY DEFINER : pas de récursion de RLS).
-- Vrai quand une demande adressée à l'utilisateur courant, encore ouverte, joint cet objet (et que l'utilisateur est bien conseiller de l'entreprise).
CREATE OR REPLACE FUNCTION conseil.piece_ouverte(p_entreprise UUID, p_nature TEXT, p_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core, conseil
AS $$
  SELECT p_id IS NOT NULL AND core.role_effectif(p_entreprise) = 'conseiller' AND EXISTS (
    SELECT 1
    FROM conseil.demandes d
    JOIN conseil.pieces pc ON pc.demande_id = d.id AND pc.entreprise_id = d.entreprise_id
    WHERE d.entreprise_id = p_entreprise
      AND d.conseiller_id = auth.uid()
      AND d.statut IN ('envoyee', 'acceptee', 'en_cours', 'repondue')
      AND pc.nature = p_nature
      AND COALESCE(pc.plan_id, pc.cycle_id, pc.activite_id) = p_id);
$$;

-- Vrai quand une demande ouverte est adressée à l'utilisateur courant pour cette entreprise (pour lire son nom).
CREATE OR REPLACE FUNCTION conseil.demande_ouverte(p_entreprise UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core, conseil
AS $$
  SELECT core.role_effectif(p_entreprise) = 'conseiller' AND EXISTS (
    SELECT 1 FROM conseil.demandes d
    WHERE d.entreprise_id = p_entreprise AND d.conseiller_id = auth.uid()
      AND d.statut IN ('envoyee', 'acceptee', 'en_cours', 'repondue'));
$$;

-- Les lignes d'un plan ouvert, les tâches et opérations d'un cycle ouvert : lecture seule.
CREATE OR REPLACE FUNCTION conseil.plan_de_ligne_ouvert(p_plan UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core, conseil
AS $$
  SELECT EXISTS (SELECT 1 FROM public.plans p WHERE p.id = p_plan AND conseil.piece_ouverte(p.cultiso_id, 'plan', p.id));
$$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['conseil.piece_ouverte(uuid, text, uuid)', 'conseil.demande_ouverte(uuid)', 'conseil.plan_de_ligne_ouvert(uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;

-- 5. Règles de la demande : qui change quoi.
--    Demandeur (propriétaire ou gérant) : brouillon -> envoyee, envoyee/acceptee/en_cours -> annulee, repondue -> cloturee,
--    brouillon modifiable. Conseiller assigné : envoyee -> acceptee ou refusee, acceptee -> en_cours -> repondue, avec sa réponse.
--    La clé de service (auth.uid() nul) n'a aucune restriction de transition : c'est le serveur de Cultiso (affectation, arbitrage).
CREATE OR REPLACE FUNCTION conseil.garder_demande()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, conseil
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF NEW.conseiller_id IS NOT NULL AND core.role_effectif_de(NEW.entreprise_id, NEW.conseiller_id) IS DISTINCT FROM 'conseiller' THEN
    RAISE EXCEPTION 'Le conseiller d''une demande doit être invité dans l''entreprise avec le rôle conseiller.' USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      IF NEW.statut NOT IN ('brouillon', 'envoyee') OR NEW.reponse IS NOT NULL THEN
        RAISE EXCEPTION 'Une demande commence en brouillon ou envoyée, sans réponse.' USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.demandeur_id <> auth.uid() THEN
        RAISE EXCEPTION 'Tu ne peux faire une demande qu''en ton propre nom.' USING ERRCODE = 'insufficient_privilege';
      END IF;
    END IF;
    IF NEW.statut = 'envoyee' AND NEW.envoyee_le IS NULL THEN NEW.envoyee_le := now(); END IF;
    RETURN NEW;
  END IF;

  -- Mise à jour.
  IF NEW.entreprise_id <> OLD.entreprise_id OR NEW.demandeur_id <> OLD.demandeur_id THEN
    RAISE EXCEPTION 'L''entreprise et le demandeur d''une demande ne changent pas.' USING ERRCODE = 'check_violation';
  END IF;
  IF auth.uid() IS NOT NULL THEN
    v_role := core.role_effectif(OLD.entreprise_id);
    IF OLD.conseiller_id = auth.uid() AND v_role = 'conseiller' THEN
      -- Le conseiller ne touche qu'au statut et à sa réponse.
      IF NEW.objet <> OLD.objet OR NEW.type_expertise <> OLD.type_expertise OR NEW.message IS DISTINCT FROM OLD.message
         OR NEW.conseiller_id IS DISTINCT FROM OLD.conseiller_id THEN
        RAISE EXCEPTION 'Le conseiller ne modifie que le statut et la réponse.' USING ERRCODE = 'insufficient_privilege';
      END IF;
      IF NOT ((OLD.statut = 'envoyee' AND NEW.statut IN ('acceptee', 'refusee'))
           OR (OLD.statut = 'acceptee' AND NEW.statut = 'en_cours')
           OR (OLD.statut IN ('acceptee', 'en_cours') AND NEW.statut = 'repondue')
           OR (OLD.statut = NEW.statut AND OLD.statut IN ('en_cours', 'repondue'))) THEN
        RAISE EXCEPTION 'Transition non permise pour le conseiller : % vers %.', OLD.statut, NEW.statut USING ERRCODE = 'check_violation';
      END IF;
    ELSIF core.peut_gerer(OLD.entreprise_id) THEN
      IF NEW.reponse IS DISTINCT FROM OLD.reponse OR NEW.repondue_le IS DISTINCT FROM OLD.repondue_le THEN
        RAISE EXCEPTION 'La réponse est écrite par le conseiller.' USING ERRCODE = 'insufficient_privilege';
      END IF;
      IF OLD.statut <> 'brouillon' AND (NEW.objet <> OLD.objet OR NEW.type_expertise <> OLD.type_expertise
         OR NEW.message IS DISTINCT FROM OLD.message OR NEW.conseiller_id IS DISTINCT FROM OLD.conseiller_id) THEN
        RAISE EXCEPTION 'Une demande envoyée ne se réécrit pas : annule-la et fais-en une autre.' USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.statut <> OLD.statut AND NOT ((OLD.statut = 'brouillon' AND NEW.statut IN ('envoyee', 'annulee'))
           OR (OLD.statut IN ('envoyee', 'acceptee', 'en_cours') AND NEW.statut = 'annulee')
           OR (OLD.statut = 'repondue' AND NEW.statut = 'cloturee')) THEN
        RAISE EXCEPTION 'Transition non permise pour le demandeur : % vers %.', OLD.statut, NEW.statut USING ERRCODE = 'check_violation';
      END IF;
    ELSE
      RAISE EXCEPTION 'Tu ne peux pas modifier cette demande.' USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  IF NEW.statut = 'envoyee' AND OLD.statut <> 'envoyee' THEN NEW.envoyee_le := now(); END IF;
  IF NEW.statut = 'repondue' AND OLD.statut <> 'repondue' THEN NEW.repondue_le := COALESCE(NEW.repondue_le, now()); END IF;
  IF NEW.statut = 'cloturee' AND OLD.statut <> 'cloturee' THEN NEW.cloturee_le := now(); END IF;
  RETURN NEW;
END;
$$;

-- Rôle v0.3 d'un utilisateur donné (le rôle de l'utilisateur courant est core.role_effectif).
CREATE OR REPLACE FUNCTION core.role_effectif_de(p_entreprise UUID, p_user UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT role_v03 FROM core.membres WHERE entreprise_id = p_entreprise AND user_id = p_user;
$$;
REVOKE ALL ON FUNCTION core.role_effectif_de(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION core.role_effectif_de(UUID, UUID) TO authenticated, service_role;

CREATE TRIGGER demandes_garde BEFORE INSERT OR UPDATE ON conseil.demandes
  FOR EACH ROW EXECUTE PROCEDURE conseil.garder_demande();

-- Pièces : seulement tant que la demande est un brouillon ; l'objet joint doit appartenir à la même entreprise.
CREATE OR REPLACE FUNCTION conseil.garder_piece()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, conseil
AS $$
DECLARE
  v_statut TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT statut INTO v_statut FROM conseil.demandes WHERE id = OLD.demande_id;
    -- Suppression en cascade avec la demande : v_statut est alors nul.
    IF v_statut IS NOT NULL AND v_statut <> 'brouillon' AND auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION 'Le dossier d''une demande envoyée ne change plus.' USING ERRCODE = 'check_violation';
    END IF;
    RETURN OLD;
  END IF;
  SELECT statut INTO v_statut FROM conseil.demandes WHERE id = NEW.demande_id AND entreprise_id = NEW.entreprise_id;
  IF v_statut IS NULL THEN
    RAISE EXCEPTION 'Demande introuvable pour cette entreprise.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_statut <> 'brouillon' AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Le dossier d''une demande envoyée ne change plus.' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.plan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.plans WHERE id = NEW.plan_id AND cultiso_id = NEW.entreprise_id) THEN
    RAISE EXCEPTION 'Ce plan n''appartient pas à cette entreprise.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER pieces_garde BEFORE INSERT OR UPDATE OR DELETE ON conseil.pieces
  FOR EACH ROW EXECUTE PROCEDURE conseil.garder_piece();

-- 6. Sécurité par ligne.
ALTER TABLE conseil.demandes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Demandeur, gestion et conseiller assigné lisent" ON conseil.demandes FOR SELECT
  USING (core.peut_gerer(entreprise_id) OR demandeur_id = auth.uid()
         OR (conseiller_id = auth.uid() AND statut <> 'brouillon' AND core.role_effectif(entreprise_id) = 'conseiller'));
CREATE POLICY "Propriétaire et gérant demandent" ON conseil.demandes FOR INSERT
  WITH CHECK (core.peut_gerer(entreprise_id) AND demandeur_id = auth.uid());
CREATE POLICY "Gestion et conseiller assigné font avancer la demande" ON conseil.demandes FOR UPDATE
  USING (core.peut_gerer(entreprise_id) OR (conseiller_id = auth.uid() AND core.role_effectif(entreprise_id) = 'conseiller'))
  WITH CHECK (core.peut_gerer(entreprise_id) OR (conseiller_id = auth.uid() AND core.role_effectif(entreprise_id) = 'conseiller'));
CREATE POLICY "Le propriétaire supprime un brouillon" ON conseil.demandes FOR DELETE
  USING (core.role_effectif(entreprise_id) = 'proprietaire' AND statut = 'brouillon');
GRANT SELECT, INSERT, UPDATE, DELETE ON conseil.demandes TO authenticated;
GRANT ALL ON conseil.demandes TO service_role;

ALTER TABLE conseil.pieces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Les pièces des demandes visibles" ON conseil.pieces FOR SELECT
  USING (EXISTS (SELECT 1 FROM conseil.demandes d WHERE d.id = demande_id));
CREATE POLICY "La gestion joint des pièces" ON conseil.pieces FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "La gestion retire des pièces" ON conseil.pieces FOR DELETE USING (core.peut_gerer(entreprise_id));
GRANT SELECT, INSERT, DELETE ON conseil.pieces TO authenticated;
GRANT ALL ON conseil.pieces TO service_role;

-- 7. Ce que la demande ouvre au conseiller, en lecture seule : politiques ajoutées (elles s'ajoutent aux existantes).
CREATE POLICY "Le conseiller lit l'entreprise d'une demande ouverte" ON core.entreprises FOR SELECT
  USING (conseil.demande_ouverte(id));
CREATE POLICY "Le conseiller lit le plan joint" ON public.plans FOR SELECT
  USING (conseil.piece_ouverte(cultiso_id, 'plan', id));
CREATE POLICY "Le conseiller lit les lignes du plan joint" ON public.plan_lignes FOR SELECT
  USING (conseil.plan_de_ligne_ouvert(plan_id));
CREATE POLICY "Le conseiller lit l'activité jointe" ON core.activites FOR SELECT
  USING (conseil.piece_ouverte(entreprise_id, 'activite', id));
CREATE POLICY "Le conseiller lit le cycle joint" ON core.cycles FOR SELECT
  USING (conseil.piece_ouverte(entreprise_id, 'cycle', id));
CREATE POLICY "Le conseiller lit les tâches du cycle joint" ON ops.taches FOR SELECT
  USING (conseil.piece_ouverte(entreprise_id, 'cycle', cycle_id));
CREATE POLICY "Le conseiller lit les opérations du cycle joint" ON ops.operations FOR SELECT
  USING (conseil.piece_ouverte(entreprise_id, 'cycle', cycle_id));
