-- Cultiso, Phase 2 « socle commun » : 0017, la personne, la filière et le partage.
-- Références : ARCHITECTURE-ESPACES.md §3, §4, §7.9 ; PLAN-REFONTE-2027.md §3 ; CASQUETTES-ET-PASSAGES.md §2-3 ;
-- ROLES-ET-POSTES.md §6.1 ; PHASE-2-SOCLE-COMMUN.md.
-- Migration LOCALE, rien n'est appliqué en ligne : elle attend le feu vert de Remyaga (règle 02).
--
-- Contenu :
--   1. la personne : compte.profils (profil personnel) et compte.modules_personnels (casquette « Moi ») ;
--   2. la famille d'organisation : org.entreprises.famille (entreprise, partenaire, cultiso) ;
--   3. la filière : exploitation.activites.etat (en_cours, en_projet) et son lancement ;
--   4. le rôle Observateur (financeur, Associé) : invitation, poste actif, lecture seule ;
--   5. les partages au financeur : partage.autorisations et partage.consultations (journal des lectures).

-- ============================================================================
-- 1. LA PERSONNE ET LA CASQUETTE « MOI »
-- ============================================================================

-- Le profil personnel : ce que la personne est, hors de toute entreprise.
-- « intention » est un tableau de codes I1 à I10 (NAVIGATION-ET-INSCRIPTION-PAR-PROFIL.md §1).
CREATE TABLE compte.profils (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT CHECK (nom IS NULL OR length(nom) <= 120),
  pays CHAR(2) NOT NULL DEFAULT 'TG' REFERENCES ref.pays(code),
  region TEXT CHECK (region IS NULL OR length(region) <= 120),
  ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  quartier TEXT CHECK (quartier IS NULL OR length(quartier) <= 120),
  intentions TEXT[] NOT NULL DEFAULT '{}'
    CHECK (intentions <@ ARRAY['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8', 'I9', 'I10']::TEXT[]),
  -- Date à laquelle la configuration post-inscription a été terminée pour la première fois.
  configuration_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON compte.profils FOR EACH ROW EXECUTE FUNCTION socle.horodater();
ALTER TABLE compte.profils ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Chacun lit son profil personnel" ON compte.profils FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Chacun crée son profil personnel" ON compte.profils FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Chacun modifie son profil personnel" ON compte.profils FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Les modules personnels allumés. La casquette « Moi » existe toujours ; elle ne compte dans le
-- sélecteur qu'à partir de son premier usage : un module allumé, ou un achat personnel.
CREATE TABLE compte.modules_personnels (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module TEXT NOT NULL CHECK (module IN ('acheter', 'cuisine', 'foyer', 'formations', 'missions', 'releves_prix')),
  allume_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module)
);
ALTER TABLE compte.modules_personnels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Chacun lit ses modules personnels" ON compte.modules_personnels FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Chacun allume ses modules personnels" ON compte.modules_personnels FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Chacun éteint ses modules personnels" ON compte.modules_personnels FOR DELETE TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON compte.profils, compte.modules_personnels FROM anon;
GRANT SELECT, INSERT, UPDATE ON compte.profils TO authenticated;
GRANT SELECT, INSERT, DELETE ON compte.modules_personnels TO authenticated;
GRANT ALL ON compte.profils, compte.modules_personnels TO service_role;

-- ============================================================================
-- 2. LA FAMILLE D'ORGANISATION
-- ============================================================================
-- Trois familles (décision C1, 20/12/2026) : Entreprise, Partenaire, Cultiso.
-- Un compte ne crée lui-même que des entreprises ; Partenaire et Cultiso passent par le service.
ALTER TABLE org.entreprises
  ADD COLUMN famille TEXT NOT NULL DEFAULT 'entreprise' CHECK (famille IN ('entreprise', 'partenaire', 'cultiso'));
CREATE INDEX idx_entreprises_famille ON org.entreprises (famille);

DROP POLICY creation ON org.entreprises;
CREATE POLICY creation ON org.entreprises FOR INSERT TO authenticated
  WITH CHECK (statut IN ('en_projet', 'active') AND cree_par = auth.uid() AND famille = 'entreprise');

-- ============================================================================
-- 3. LA FILIÈRE ET SON ÉTAT
-- ============================================================================
-- L'état appartient à la filière (ARCHITECTURE-ESPACES.md §3) :
--   en_cours → vit dans Gestion (cycles, tâches, opérations) ;
--   en_projet → vit dans Projets (simulation) jusqu'au lancement.
-- Les filières existantes restent en cours (défaut).
ALTER TABLE exploitation.activites
  ADD COLUMN etat TEXT NOT NULL DEFAULT 'en_cours' CHECK (etat IN ('en_cours', 'en_projet'));
CREATE INDEX idx_activites_etat ON exploitation.activites (entreprise_id, etat);

-- Lancer une filière en projet : elle passe en cours, sans ressaisie.
-- Le passage Projets → Gestion est réservé à ceux qui gèrent l'entreprise.
CREATE OR REPLACE FUNCTION exploitation.lancer_filiere(p_activite UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation
AS $$
DECLARE
  v exploitation.activites;
BEGIN
  SELECT * INTO v FROM exploitation.activites WHERE id = p_activite FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT org.peut_gerer(v.entreprise_id) THEN
    RAISE EXCEPTION 'Filière introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.etat = 'en_cours' THEN
    RAISE EXCEPTION 'Cette filière est déjà en cours.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE exploitation.activites SET etat = 'en_cours' WHERE id = p_activite;
  PERFORM socle.publier('filiere.lancee', v.entreprise_id, 'activite', v.id, jsonb_build_object('libelle', v.libelle));
END;
$$;
REVOKE ALL ON FUNCTION exploitation.lancer_filiere(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION exploitation.lancer_filiere(UUID) TO authenticated, service_role;

-- ============================================================================
-- 4. LE RÔLE OBSERVATEUR (FINANCEUR, ASSOCIÉ)
-- ============================================================================
-- Septième rôle d'accès, en lecture seule. Il n'est pas un poste de l'entreprise :
-- on l'invite par un partage (partage.inviter_observateur), pas par org.inviter.
ALTER TABLE org.membres DROP CONSTRAINT IF EXISTS org.membres_role_check;
ALTER TABLE org.membres ADD CONSTRAINT org.membres_role_check
  CHECK (role IN ('proprietaire', 'gerant', 'chef_equipe', 'ouvrier', 'comptable', 'conseiller', 'observateur'));

ALTER TABLE org.invitations DROP CONSTRAINT IF EXISTS org.invitations_poste_check;
ALTER TABLE org.invitations ADD CONSTRAINT org.invitations_poste_check
  CHECK (poste IN ('gerant', 'responsable_activite', 'operateur', 'commercial_achats', 'stock_materiel', 'administration', 'observateur'));
ALTER TABLE org.invitations DROP CONSTRAINT IF EXISTS org.invitations_role_acces_check;
ALTER TABLE org.invitations ADD CONSTRAINT org.invitations_role_acces_check
  CHECK (role_acces IN ('gerant', 'chef_equipe', 'ouvrier', 'comptable', 'observateur'));

ALTER TABLE org.postes_actifs DROP CONSTRAINT IF EXISTS org.postes_actifs_poste_check;
ALTER TABLE org.postes_actifs ADD CONSTRAINT org.postes_actifs_poste_check
  CHECK (poste IN ('gerant', 'responsable_activite', 'operateur', 'commercial_achats', 'stock_materiel', 'administration', 'observateur'));
ALTER TABLE org.postes_actifs DROP CONSTRAINT IF EXISTS org.postes_actifs_role_acces_check;
ALTER TABLE org.postes_actifs ADD CONSTRAINT org.postes_actifs_role_acces_check
  CHECK (role_acces IN ('gerant', 'chef_equipe', 'ouvrier', 'comptable', 'observateur'));

-- L'observateur est le rang le plus bas : en acceptant un partage, il ne peut jamais
-- élever un rôle déjà détenu, ni en faire baisser un autre.
CREATE OR REPLACE FUNCTION org.rang_role(p_role TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_role
    WHEN 'proprietaire' THEN 7 WHEN 'gerant' THEN 6 WHEN 'chef_equipe' THEN 5 WHEN 'comptable' THEN 4
    WHEN 'ouvrier' THEN 3 WHEN 'conseiller' THEN 2 WHEN 'observateur' THEN 1 ELSE 0 END;
$$;
GRANT EXECUTE ON FUNCTION org.rang_role(TEXT) TO authenticated, service_role;

-- L'équipe exclut l'observateur, comme le conseiller : il ne voit pas le terrain par défaut,
-- seulement ce que le partage lui ouvre (partage.peut_voir).
CREATE OR REPLACE FUNCTION org.est_equipe(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT COALESCE(org.role_effectif(p_entreprise) NOT IN ('conseiller', 'observateur'), false);
$$;
REVOKE ALL ON FUNCTION org.est_equipe(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION org.est_equipe(UUID) TO authenticated, service_role;

-- ============================================================================
-- 5. LES PARTAGES AU FINANCEUR
-- ============================================================================
CREATE SCHEMA partage;
GRANT USAGE ON SCHEMA partage TO authenticated, service_role;

-- Ce que l'entrepreneur a ouvert à une personne (en pratique un observateur), pour
-- toute l'entreprise (activite_id NULL) ou pour une filière seulement.
CREATE TABLE partage.autorisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  beneficiaire_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- NULL : tout le dossier de l'entreprise. Sinon : une seule filière.
  activite_id UUID,
  portees TEXT[] NOT NULL,
  accorde_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  debut TIMESTAMPTZ NOT NULL DEFAULT now(),
  fin TIMESTAMPTZ,
  retire_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (cardinality(portees) > 0),
  CHECK (portees <@ ARRAY['plan_reference', 'plan_reel', 'avancement', 'echeances', 'alertes', 'export_dossier']::TEXT[]),
  CHECK (fin IS NULL OR fin >= debut),
  CHECK (retire_le IS NULL OR retire_le >= debut),
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES exploitation.activites(entreprise_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_partages_entreprise ON partage.autorisations (entreprise_id);
CREATE INDEX idx_partages_beneficiaire ON partage.autorisations (beneficiaire_id);
-- Un seul partage actif par couple (entreprise, bénéficiaire, filière).
CREATE UNIQUE INDEX uq_partage_actif ON partage.autorisations
  (entreprise_id, beneficiaire_id, COALESCE(activite_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE retire_le IS NULL;
CREATE TRIGGER horodater BEFORE UPDATE ON partage.autorisations FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- Le journal des consultations : une ligne à chaque fois qu'un financeur lit quelque chose
-- qu'on lui a partagé. Un compte authentifié n'écrit que par partage.noter_consultation.
CREATE TABLE partage.consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  autorisation_id UUID NOT NULL REFERENCES partage.autorisations(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portee TEXT NOT NULL CHECK (portee IN ('plan_reference', 'plan_reel', 'avancement', 'echeances', 'alertes', 'export_dossier')),
  lue_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_consultations_entreprise ON partage.consultations (entreprise_id, lue_le DESC);
CREATE INDEX idx_consultations_autorisation ON partage.consultations (autorisation_id);

ALTER TABLE partage.autorisations ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON partage.autorisations FOR SELECT TO authenticated
  USING (beneficiaire_id = auth.uid() OR org.role_effectif(entreprise_id) = 'proprietaire');
ALTER TABLE partage.consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON partage.consultations FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR org.role_effectif(entreprise_id) = 'proprietaire');
REVOKE ALL ON partage.autorisations, partage.consultations FROM anon, authenticated;
GRANT SELECT ON partage.autorisations, partage.consultations TO authenticated;
GRANT ALL ON partage.autorisations, partage.consultations TO service_role;

-- Le client de l'entrepreneur invite un financeur : l'invitation reste dans org.invitations
-- (même jeton, même lien /invitation/[jeton], même acceptation). Elle porte en plus les portées.
ALTER TABLE org.invitations
  ADD COLUMN portees TEXT[] NOT NULL DEFAULT '{}'
  CHECK (portees <@ ARRAY['plan_reference', 'plan_reel', 'avancement', 'echeances', 'alertes', 'export_dossier']::TEXT[]);

-- Le financeur a son propre compte : on le retrouve par son e-mail.
CREATE OR REPLACE FUNCTION partage.inviter_observateur(
  p_entreprise UUID, p_email TEXT, p_portees TEXT[], p_activite UUID DEFAULT NULL)
RETURNS TABLE (invitation_id UUID, jeton TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
DECLARE
  v_email TEXT := NULLIF(lower(btrim(COALESCE(p_email, ''))), '');
  v_compte UUID;
  v_id UUID;
  v_jeton TEXT := org.nouveau_jeton();
  v_activites UUID[] := CASE WHEN p_activite IS NULL THEN '{}'::UUID[] ELSE ARRAY[p_activite] END;
  v_portees TEXT[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connecte-toi pour inviter.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF org.role_effectif(p_entreprise) IS DISTINCT FROM 'proprietaire' THEN
    RAISE EXCEPTION 'Toi seul peux ouvrir un partage.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_email IS NULL OR position('@' IN v_email) <= 1 THEN
    RAISE EXCEPTION 'Indique l''adresse e-mail du financeur.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT COALESCE(array_agg(DISTINCT x), '{}') INTO v_portees FROM unnest(COALESCE(p_portees, '{}'::TEXT[])) AS x;
  IF cardinality(v_portees) = 0 THEN
    RAISE EXCEPTION 'Choisis au moins une information à partager.' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT v_portees <@ ARRAY['plan_reference', 'plan_reel', 'avancement', 'echeances', 'alertes', 'export_dossier']::TEXT[] THEN
    RAISE EXCEPTION 'Portée de partage inconnue.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_activite IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM exploitation.activites a WHERE a.id = p_activite AND a.entreprise_id = p_entreprise) THEN
    RAISE EXCEPTION 'Cette filière n''appartient pas à l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;

  SELECT u.id INTO v_compte FROM auth.users u WHERE lower(u.email) = v_email ORDER BY u.id LIMIT 1;
  IF v_compte IS NULL THEN
    RAISE EXCEPTION 'Cette personne n''a pas encore de compte Cultiso : demande-lui de le créer, puis recommence.' USING ERRCODE = 'no_data_found';
  END IF;
  IF EXISTS (SELECT 1 FROM org.membres m WHERE m.entreprise_id = p_entreprise AND m.user_id = v_compte AND m.role = 'proprietaire') THEN
    RAISE EXCEPTION 'Cette personne est déjà propriétaire de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM org.invitations i WHERE i.entreprise_id = p_entreprise AND i.poste = 'observateur'
              AND i.etat = 'en_attente' AND i.compte_id = v_compte) THEN
    RAISE EXCEPTION 'Un partage est déjà en attente pour cette personne : renvoie ou annule-le.' USING ERRCODE = 'unique_violation';
  END IF;

  INSERT INTO org.invitations (entreprise_id, invite_par, email, compte_id, poste, activite_ids, role_acces, delegations,
                                statut_travail, jeton_hash, jeton_expire_le, portees)
  VALUES (p_entreprise, auth.uid(), v_email, v_compte, 'observateur', v_activites, 'observateur', '{}', 'externe',
          org.hacher_jeton(v_jeton), now() + interval '7 days', v_portees)
  RETURNING id INTO v_id;
  RETURN QUERY SELECT v_id, v_jeton;
END;
$$;

-- À l'acceptation, le poste actif Observateur naît (org.accepter_invitation inchangée) :
-- ce déclencheur crée le partage correspondant, avec les portées de l'invitation.
CREATE OR REPLACE FUNCTION partage.autoriser_du_poste_observateur()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
DECLARE
  v_inv org.invitations;
  v_activite UUID;
BEGIN
  IF NEW.poste <> 'observateur' THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_inv FROM org.invitations WHERE id = NEW.invitation_id;
  IF NOT FOUND OR cardinality(v_inv.portees) = 0 THEN
    RETURN NEW;
  END IF;
  v_activite := CASE WHEN cardinality(v_inv.activite_ids) = 1 THEN v_inv.activite_ids[1] END;

  UPDATE partage.autorisations
     SET portees = v_inv.portees, debut = now(), retire_le = NULL, fin = NULL, accorde_par = v_inv.invite_par
   WHERE entreprise_id = NEW.entreprise_id AND beneficiaire_id = NEW.titulaire_id AND retire_le IS NULL
     AND activite_id IS NOT DISTINCT FROM v_activite;
  IF NOT FOUND THEN
    INSERT INTO partage.autorisations (entreprise_id, beneficiaire_id, activite_id, portees, accorde_par)
    VALUES (NEW.entreprise_id, NEW.titulaire_id, v_activite, v_inv.portees, v_inv.invite_par);
  END IF;
  PERFORM socle.publier('partage.ouvert', NEW.entreprise_id, 'partage', NEW.id,
                        jsonb_build_object('beneficiaire', NEW.titulaire_id, 'portees', v_inv.portees));
  RETURN NEW;
END;
$$;
CREATE TRIGGER postes_observateur_autorisation AFTER INSERT ON org.postes_actifs
  FOR EACH ROW EXECUTE FUNCTION partage.autoriser_du_poste_observateur();

-- Désactiver le poste Observateur (ou le supprimer) ferme le partage.
CREATE OR REPLACE FUNCTION partage.fermer_autorisation_du_poste()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
BEGIN
  IF OLD.poste <> 'observateur' OR NEW.fin IS NULL OR OLD.fin IS NOT NULL THEN
    RETURN NEW;
  END IF;
  UPDATE partage.autorisations
     SET retire_le = now()
   WHERE entreprise_id = NEW.entreprise_id AND beneficiaire_id = NEW.titulaire_id AND retire_le IS NULL
     AND (cardinality(NEW.activite_ids) = 0 OR activite_id IS NULL OR activite_id = ANY (NEW.activite_ids));
  RETURN NEW;
END;
$$;
CREATE TRIGGER postes_observateur_fin AFTER UPDATE OF fin ON org.postes_actifs
  FOR EACH ROW EXECUTE FUNCTION partage.fermer_autorisation_du_poste();

-- Peut-on lire une information partagée ? Le gérant/propriétaire lit toujours ;
-- un observateur lit ce que ses autorisations actives couvrent (entreprise ou filière).
CREATE OR REPLACE FUNCTION partage.peut_voir(p_entreprise UUID, p_portee TEXT, p_activite UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
  SELECT org.peut_gerer(p_entreprise)
      OR EXISTS (
        SELECT 1 FROM partage.autorisations a
         WHERE a.entreprise_id = p_entreprise AND a.beneficiaire_id = auth.uid()
           AND a.retire_le IS NULL AND (a.fin IS NULL OR a.fin > now())
           AND p_portee = ANY (a.portees)
           AND (a.activite_id IS NULL OR a.activite_id = p_activite));
$$;

-- L'observateur voit les filières et leurs cycles quand « avancement » lui est partagé
-- (la même fonction sert les politiques RLS des activités et des cycles).
CREATE OR REPLACE FUNCTION org.voit_activite(p_entreprise UUID, p_activite UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, org, exploitation, partage AS $$
  SELECT org.peut_voir_gestion(p_entreprise)
      OR (org.role_effectif(p_entreprise) = 'observateur' AND partage.peut_voir(p_entreprise, 'avancement', p_activite))
      OR (org.role_effectif(p_entreprise) IN ('chef_equipe', 'ouvrier') AND p_activite IS NOT NULL AND EXISTS (
            SELECT 1 FROM org.acces_activites a
            WHERE a.user_id = auth.uid() AND a.activite_id = p_activite AND a.entreprise_id = p_entreprise));
$$;
REVOKE ALL ON FUNCTION org.voit_activite(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION org.voit_activite(UUID, UUID) TO authenticated, service_role;

-- Modifier les portées d'un partage actif (le propriétaire seul).
CREATE OR REPLACE FUNCTION partage.autoriser(
  p_entreprise UUID, p_beneficiaire UUID, p_portees TEXT[], p_activite UUID DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
DECLARE
  v_portees TEXT[];
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL OR org.role_effectif(p_entreprise) IS DISTINCT FROM 'proprietaire' THEN
    RAISE EXCEPTION 'Toi seul peux ouvrir un partage.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT COALESCE(array_agg(DISTINCT x), '{}') INTO v_portees FROM unnest(COALESCE(p_portees, '{}'::TEXT[])) AS x;
  IF cardinality(v_portees) = 0
     OR NOT v_portees <@ ARRAY['plan_reference', 'plan_reel', 'avancement', 'echeances', 'alertes', 'export_dossier']::TEXT[] THEN
    RAISE EXCEPTION 'Choisis au moins une information à partager, dans la liste connue.' USING ERRCODE = 'check_violation';
  END IF;
  IF org.role_effectif_de(p_entreprise, p_beneficiaire) IS DISTINCT FROM 'observateur' THEN
    RAISE EXCEPTION 'Cette personne ne suit pas l''entreprise comme observateur.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_activite IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM exploitation.activites a WHERE a.id = p_activite AND a.entreprise_id = p_entreprise) THEN
    RAISE EXCEPTION 'Cette filière n''appartient pas à l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE partage.autorisations
     SET portees = v_portees
   WHERE entreprise_id = p_entreprise AND beneficiaire_id = p_beneficiaire AND retire_le IS NULL
     AND activite_id IS NOT DISTINCT FROM p_activite
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    INSERT INTO partage.autorisations (entreprise_id, beneficiaire_id, activite_id, portees, accorde_par)
    VALUES (p_entreprise, p_beneficiaire, p_activite, v_portees, auth.uid()) RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END;
$$;

-- Retirer un partage (le propriétaire seul) : le droit tombe tout de suite, la ligne reste.
CREATE OR REPLACE FUNCTION partage.retirer(p_autorisation UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
DECLARE
  v partage.autorisations;
BEGIN
  SELECT * INTO v FROM partage.autorisations WHERE id = p_autorisation FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR org.role_effectif(v.entreprise_id) IS DISTINCT FROM 'proprietaire' THEN
    RAISE EXCEPTION 'Partage introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.retire_le IS NOT NULL THEN
    RAISE EXCEPTION 'Ce partage est déjà retiré.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE partage.autorisations SET retire_le = now() WHERE id = v.id;
END;
$$;

-- Journaliser une lecture du financeur. Refusée dès que le partage est absent, retiré,
-- expiré, ou que la portée n'est pas couverte.
CREATE OR REPLACE FUNCTION partage.noter_consultation(p_autorisation UUID, p_portee TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, partage
AS $$
DECLARE
  v partage.autorisations;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connecte-toi.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v FROM partage.autorisations WHERE id = p_autorisation;
  IF NOT FOUND OR v.beneficiaire_id <> auth.uid()
     OR v.retire_le IS NOT NULL OR (v.fin IS NOT NULL AND v.fin <= now())
     OR NOT (p_portee = ANY (v.portees)) THEN
    RAISE EXCEPTION 'Ce partage ne te donne pas accès à cette information.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  INSERT INTO partage.consultations (autorisation_id, entreprise_id, user_id, portee)
  VALUES (v.id, v.entreprise_id, auth.uid(), p_portee);
END;
$$;

-- Droits d'exécution : jamais à anon ; les fonctions d'écriture sont réservées aux comptes.
DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'partage.inviter_observateur(uuid, text, text[], uuid)', 'partage.peut_voir(uuid, text, uuid)',
    'partage.autoriser(uuid, uuid, text[], uuid)', 'partage.retirer(uuid)',
    'partage.noter_consultation(uuid, text)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
  -- Internes : le rôle serveur seulement (déclencheurs).
  FOREACH f IN ARRAY ARRAY[
    'partage.autoriser_du_poste_observateur()', 'partage.fermer_autorisation_du_poste()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END $$;

-- ============================================================================
-- 6. BARÈME DES CRÉDITS (valeurs de travail, à confirmer)
-- ============================================================================
-- Décision du 20/12/2026 : des crédits simples remplacent les jetons, coût annoncé avant une
-- action chère ; les montants seront fixés plus tard. Ces paramètres permettent déjà de lire un coût.
INSERT INTO socle.parametres (cle, valeur, note) VALUES
  ('credit_question', '1', 'Barème indicatif du 20/12/2026 : une question, environ 1 crédit (valeur de travail)'),
  ('credit_analyse', '5', 'Barème indicatif : une analyse ou une simulation, environ 5 crédits (valeur de travail)'),
  ('credit_photo', '3', 'Barème indicatif : la lecture d''une photo, environ 3 crédits (valeur de travail)')
ON CONFLICT (cle) DO NOTHING;
