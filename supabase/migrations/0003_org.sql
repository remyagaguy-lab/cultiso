-- Cultiso, schéma socle v1 : 0003, l'organisation (entreprises, membres, rôles, accès).
-- Remplace public.cultisos, public.cultiso_members et core.acces_activites.
-- Les invitations et les postes délégués (v0.3, 29/11) sont repris au lot suivant, sur ces tables.

CREATE SCHEMA org;
GRANT USAGE ON SCHEMA org TO authenticated, service_role;

-- 1. L'entreprise. « demo » : une entreprise comme les autres, vue et modifiée par ses seuls membres (compte démo à part).
--    Le statut ne sert qu'à l'exempter du quota de simulations et à autoriser sa remise à zéro par script (décision du 07/12).
CREATE TABLE org.entreprises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 160),
  statut TEXT NOT NULL DEFAULT 'en_projet' CHECK (statut IN ('en_projet', 'active', 'demo', 'archivee')),
  forme TEXT,
  pays CHAR(2) NOT NULL DEFAULT 'TG' REFERENCES ref.pays(code),
  region TEXT,
  ville TEXT,
  devise CHAR(3) NOT NULL DEFAULT 'XOF',
  date_creation DATE,
  effectif_permanents INT CHECK (effectif_permanents IS NULL OR effectif_permanents >= 0),
  effectif_saisonniers INT CHECK (effectif_saisonniers IS NULL OR effectif_saisonniers >= 0),
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON org.entreprises FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE INDEX idx_entreprises_statut ON org.entreprises (statut);

-- 2. Les membres et leur rôle (les six rôles de la v0.3).
CREATE TABLE org.membres (
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('proprietaire', 'gerant', 'chef_equipe', 'ouvrier', 'comptable', 'conseiller')),
  poste TEXT CHECK (poste IS NULL OR length(poste) <= 120),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entreprise_id, user_id)
);
CREATE INDEX idx_membres_user ON org.membres (user_id);

-- Accès par activité pour les chefs d'équipe et les ouvriers (clé étrangère vers les activités posée en 0004).
CREATE TABLE org.acces_activites (
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  activite_id UUID NOT NULL,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, activite_id)
);
CREATE INDEX idx_acces_activites_entreprise ON org.acces_activites (entreprise_id);

-- 3. Fonctions de droits (propriétaire de la fonction, sans RLS : pas de récursion).
CREATE FUNCTION org.role_effectif(p_entreprise UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT role FROM org.membres WHERE entreprise_id = p_entreprise AND user_id = auth.uid();
$$;

CREATE FUNCTION org.est_membre(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT EXISTS (SELECT 1 FROM org.membres WHERE entreprise_id = p_entreprise AND user_id = auth.uid());
$$;

CREATE FUNCTION org.peut_gerer(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT COALESCE(org.role_effectif(p_entreprise) IN ('proprietaire', 'gerant'), false);
$$;

CREATE FUNCTION org.peut_voir_gestion(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT COALESCE(org.role_effectif(p_entreprise) IN ('proprietaire', 'gerant', 'comptable'), false);
$$;

CREATE FUNCTION org.voit_activite(p_entreprise UUID, p_activite UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT org.peut_voir_gestion(p_entreprise)
      OR (org.role_effectif(p_entreprise) IN ('chef_equipe', 'ouvrier') AND p_activite IS NOT NULL AND EXISTS (
            SELECT 1 FROM org.acces_activites a
            WHERE a.user_id = auth.uid() AND a.activite_id = p_activite AND a.entreprise_id = p_entreprise));
$$;

CREATE FUNCTION org.peut_saisir(p_entreprise UUID, p_activite UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT org.peut_gerer(p_entreprise)
      OR (org.role_effectif(p_entreprise) = 'chef_equipe' AND org.voit_activite(p_entreprise, p_activite));
$$;

-- Lecture large de l'entreprise (fiche, lieux, activités) : membres, y compris conseiller.
CREATE FUNCTION org.peut_lire(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT org.est_membre(p_entreprise);
$$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['org.role_effectif(uuid)', 'org.est_membre(uuid)', 'org.peut_gerer(uuid)',
    'org.peut_voir_gestion(uuid)', 'org.voit_activite(uuid, uuid)', 'org.peut_saisir(uuid, uuid)', 'org.peut_lire(uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;

-- 4. Le créateur d'une entreprise en devient propriétaire ; un compte ne crée pas de démo.
CREATE FUNCTION org.apres_creation_entreprise()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO org.membres (entreprise_id, user_id, role) VALUES (NEW.id, auth.uid(), 'proprietaire');
  END IF;
  PERFORM socle.publier('entreprise.cree', NEW.id, 'entreprise', NEW.id, jsonb_build_object('statut', NEW.statut));
  RETURN NEW;
END;
$$;
CREATE TRIGGER apres_creation AFTER INSERT ON org.entreprises FOR EACH ROW EXECUTE FUNCTION org.apres_creation_entreprise();

-- Un compte ne transforme pas une entreprise en démo (elle échapperait au quota), ni l'inverse : clé de service seulement.
CREATE FUNCTION org.proteger_statut_demo()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND OLD.statut IS DISTINCT FROM NEW.statut AND 'demo' IN (OLD.statut, NEW.statut) THEN
    RAISE EXCEPTION 'STATUT_DEMO: ce statut ne se change pas depuis un compte.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER proteger_statut_demo BEFORE UPDATE OF statut ON org.entreprises
  FOR EACH ROW EXECUTE FUNCTION org.proteger_statut_demo();

-- Une entreprise garde toujours au moins un propriétaire (sauf suppression de l'entreprise elle-même).
CREATE FUNCTION org.garder_un_proprietaire()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
BEGIN
  IF OLD.role = 'proprietaire'
     AND (TG_OP = 'DELETE' OR NEW.role <> 'proprietaire')
     AND EXISTS (SELECT 1 FROM org.entreprises WHERE id = OLD.entreprise_id)
     AND NOT EXISTS (SELECT 1 FROM org.membres WHERE entreprise_id = OLD.entreprise_id AND role = 'proprietaire'
                     AND user_id <> OLD.user_id) THEN
    RAISE EXCEPTION 'Une entreprise doit garder au moins un propriétaire.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER garder_un_proprietaire BEFORE UPDATE OR DELETE ON org.membres
  FOR EACH ROW EXECUTE FUNCTION org.garder_un_proprietaire();
CREATE TRIGGER auditer AFTER INSERT OR UPDATE OR DELETE ON org.membres FOR EACH ROW EXECUTE FUNCTION socle.auditer();

-- 5. Sécurité par ligne.
ALTER TABLE org.entreprises ENABLE ROW LEVEL SECURITY;
-- « cree_par » : le créateur relit sa ligne dans le même INSERT … RETURNING, avant que son rôle soit posé.
CREATE POLICY lecture ON org.entreprises FOR SELECT TO authenticated USING (org.peut_lire(id) OR cree_par = auth.uid());
CREATE POLICY creation ON org.entreprises FOR INSERT TO authenticated
  WITH CHECK (statut IN ('en_projet', 'active') AND cree_par = auth.uid());
CREATE POLICY modification ON org.entreprises FOR UPDATE TO authenticated
  USING (org.peut_gerer(id)) WITH CHECK (org.peut_gerer(id) AND statut IN ('en_projet', 'active', 'demo', 'archivee'));
CREATE POLICY suppression ON org.entreprises FOR DELETE TO authenticated
  USING (org.role_effectif(id) = 'proprietaire');

ALTER TABLE org.membres ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON org.membres FOR SELECT TO authenticated USING (org.est_membre(entreprise_id));
CREATE POLICY gestion ON org.membres FOR ALL TO authenticated
  USING (org.role_effectif(entreprise_id) = 'proprietaire')
  WITH CHECK (org.role_effectif(entreprise_id) = 'proprietaire');

ALTER TABLE org.acces_activites ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON org.acces_activites FOR SELECT TO authenticated
  USING (org.peut_voir_gestion(entreprise_id) OR user_id = auth.uid());
CREATE POLICY gestion ON org.acces_activites FOR ALL TO authenticated
  USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON org.entreprises, org.membres, org.acces_activites TO authenticated;
GRANT ALL ON org.entreprises, org.membres, org.acces_activites TO service_role;
