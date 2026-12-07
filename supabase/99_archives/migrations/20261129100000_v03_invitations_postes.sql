-- Cultiso v0.3 : invitations et postes actifs (un seul type de compte ; l'exploitant porte tous les postes, un poste devient actif
-- quand quelqu'un d'autre l'a accepté par invitation).
-- Conception : 2_Pilotage/03_Produit-et-technologie/ROLES-ET-POSTES.md §4 bis (R1 à R7) ; TABLES-V03.md §13. Décision de Remyaga du 29/11/2026.
-- Dépend de T3 (20261128130000) et de ops.taches (20261128110000).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert séparé de Remyaga (la base en ligne n'a pas d'historique
-- de migrations : jamais « supabase db push » ; passer par un fichier supabase/en-ligne/).
-- Retour arrière : supabase/en-ligne/20261129_v03_invitations_retour_arriere.sql.
--
-- Rien n'est ajouté aux rôles de la base (le CHECK de core.membres ne change pas) ni à la facturation (compte gratuit, place payante,
-- rien de payant sans confirmation : à brancher plus tard, voir ROLES-ET-POSTES.md §4 bis.5). Ni interface, ni envoi d'e-mail ou de SMS.

-- 1. Colonnes ajoutées : délégations et statut de travail du membre, réglage « le gérant invite des opérateurs » de l'entreprise.
ALTER TABLE core.membres
  ADD COLUMN delegations TEXT[] NOT NULL DEFAULT '{}' CHECK (delegations <@ ARRAY['stocks', 'ventes', 'pointage']::TEXT[]),
  ADD COLUMN statut_travail TEXT CHECK (statut_travail IS NULL OR statut_travail IN ('famille', 'salarie', 'saisonnier', 'externe'));
ALTER TABLE core.entreprises
  ADD COLUMN gerant_invite_operateurs BOOLEAN NOT NULL DEFAULT false;

-- Le réglage est celui du propriétaire seul (le gérant peut modifier l'entreprise, pas cette permission).
CREATE OR REPLACE FUNCTION core.garder_reglage_invitation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  IF NEW.gerant_invite_operateurs IS DISTINCT FROM OLD.gerant_invite_operateurs
     AND auth.uid() IS NOT NULL AND COALESCE(core.role_effectif(OLD.id), '') <> 'proprietaire' THEN
    RAISE EXCEPTION 'Seul le propriétaire règle qui peut inviter.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER entreprises_reglage_invitation BEFORE UPDATE OF gerant_invite_operateurs ON core.entreprises
  FOR EACH ROW EXECUTE PROCEDURE core.garder_reglage_invitation();

-- 2. Postes : correspondance poste, rôle d'accès, délégation (R7). Fonctions pures.
CREATE OR REPLACE FUNCTION core.role_du_poste(p_poste TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_poste
    WHEN 'gerant' THEN 'gerant'
    WHEN 'responsable_activite' THEN 'chef_equipe'
    WHEN 'operateur' THEN 'ouvrier'
    WHEN 'commercial_achats' THEN 'ouvrier'
    WHEN 'stock_materiel' THEN 'ouvrier'
    WHEN 'administration' THEN 'comptable'
  END;
$$;

CREATE OR REPLACE FUNCTION core.delegations_du_poste(p_poste TEXT)
RETURNS TEXT[]
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_poste
    WHEN 'responsable_activite' THEN ARRAY['pointage']
    WHEN 'commercial_achats' THEN ARRAY['ventes']
    WHEN 'stock_materiel' THEN ARRAY['stocks']
    ELSE ARRAY[]::TEXT[]
  END;
$$;

-- Rang d'un rôle (pour ne jamais baisser ni élever un membre par cumul de postes ; le comptable passe avant l'ouvrier : il voit la gestion).
CREATE OR REPLACE FUNCTION core.rang_role(p_role TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE core.role_v03(p_role)
    WHEN 'proprietaire' THEN 6 WHEN 'gerant' THEN 5 WHEN 'chef_equipe' THEN 4 WHEN 'comptable' THEN 3 WHEN 'ouvrier' THEN 2 WHEN 'conseiller' THEN 1 ELSE 0 END;
$$;

-- 3. Invitations. Elle n'expire pas ; c'est le lien envoyé qui est de courte durée (jeton stocké haché, usage unique, renouvelable).
CREATE TABLE core.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  invite_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT CHECK (email IS NULL OR (email = lower(email) AND position('@' IN email) > 1 AND length(email) <= 254)),
  telephone TEXT CHECK (telephone IS NULL OR telephone ~ '^\+?[0-9]{6,20}$'),
  compte_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  poste TEXT NOT NULL CHECK (poste IN ('gerant', 'responsable_activite', 'operateur', 'commercial_achats', 'stock_materiel', 'administration')),
  activite_ids UUID[] NOT NULL DEFAULT '{}',
  role_acces TEXT NOT NULL CHECK (role_acces IN ('gerant', 'chef_equipe', 'ouvrier', 'comptable')),
  delegations TEXT[] NOT NULL DEFAULT '{}' CHECK (delegations <@ ARRAY['stocks', 'ventes', 'pointage']::TEXT[]),
  statut_travail TEXT CHECK (statut_travail IS NULL OR statut_travail IN ('famille', 'salarie', 'saisonnier', 'externe')),
  etat TEXT NOT NULL DEFAULT 'en_attente' CHECK (etat IN ('en_attente', 'acceptee', 'annulee', 'refusee')),
  jeton_hash TEXT,
  jeton_expire_le TIMESTAMPTZ,
  acceptee_le TIMESTAMPTZ,
  acceptee_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  cloturee_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (jeton_hash),
  CHECK (email IS NOT NULL OR telephone IS NOT NULL),
  -- Un lien n'existe que tant que l'invitation attend ; il est brûlé à l'acceptation, au refus, à l'annulation.
  CHECK ((etat = 'en_attente') = (jeton_hash IS NOT NULL AND jeton_expire_le IS NOT NULL)),
  CHECK ((etat = 'en_attente') = (cloturee_le IS NULL)),
  CHECK (etat <> 'acceptee' OR (acceptee_le IS NOT NULL AND compte_id IS NOT NULL))
);
CREATE INDEX idx_invitations_entreprise ON core.invitations(entreprise_id, etat);
CREATE INDEX idx_invitations_destinataire ON core.invitations(email) WHERE etat = 'en_attente';
-- Un seul gérant : une seule invitation de gérant en attente à la fois.
CREATE UNIQUE INDEX uq_invitation_gerant_en_attente ON core.invitations(entreprise_id) WHERE poste = 'gerant' AND etat = 'en_attente';
CREATE TRIGGER update_invitations_modtime BEFORE UPDATE ON core.invitations
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 4. Postes actifs : une ligne par poste tenu par quelqu'un d'autre. Pas de ligne = le poste reste à l'exploitant (R3 : « en attente »
-- ne crée aucune ligne). Désactiver ferme la ligne (fin renseignée) : l'historique reste.
CREATE TABLE core.postes_actifs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  poste TEXT NOT NULL CHECK (poste IN ('gerant', 'responsable_activite', 'operateur', 'commercial_achats', 'stock_materiel', 'administration')),
  activite_id UUID,
  titulaire_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invitation_id UUID REFERENCES core.invitations(id) ON DELETE SET NULL,
  role_acces TEXT NOT NULL CHECK (role_acces IN ('gerant', 'chef_equipe', 'ouvrier', 'comptable')),
  delegations TEXT[] NOT NULL DEFAULT '{}' CHECK (delegations <@ ARRAY['stocks', 'ventes', 'pointage']::TEXT[]),
  activite_ids UUID[] NOT NULL DEFAULT '{}',
  debut TIMESTAMPTZ NOT NULL DEFAULT now(),
  fin TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin IS NULL OR fin >= debut),
  -- Une activité n'est portée que par le responsable d'activité.
  CHECK ((poste = 'responsable_activite') = (activite_id IS NOT NULL)),
  FOREIGN KEY (activite_id, entreprise_id) REFERENCES core.activites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_postes_actifs_entreprise ON core.postes_actifs(entreprise_id) WHERE fin IS NULL;
CREATE INDEX idx_postes_actifs_titulaire ON core.postes_actifs(titulaire_id) WHERE fin IS NULL;
-- R4 : un gérant ; un responsable par activité ; une personne ne tient pas deux fois le même poste.
CREATE UNIQUE INDEX uq_poste_gerant ON core.postes_actifs(entreprise_id) WHERE poste = 'gerant' AND fin IS NULL;
CREATE UNIQUE INDEX uq_poste_responsable_activite ON core.postes_actifs(activite_id) WHERE poste = 'responsable_activite' AND fin IS NULL;
CREATE UNIQUE INDEX uq_poste_titulaire ON core.postes_actifs(entreprise_id, poste, titulaire_id, COALESCE(activite_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE fin IS NULL;

-- Un membre retiré par d'autres voies (le propriétaire le retire, il part) ferme ses postes.
CREATE OR REPLACE FUNCTION core.fermer_postes_du_membre()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  UPDATE core.postes_actifs SET fin = GREATEST(now(), debut)
   WHERE entreprise_id = OLD.entreprise_id AND titulaire_id = OLD.user_id AND fin IS NULL;
  UPDATE core.activites SET responsable_id = NULL WHERE entreprise_id = OLD.entreprise_id AND responsable_id = OLD.user_id;
  RETURN OLD;
END;
$$;
CREATE TRIGGER membres_fermer_postes AFTER DELETE ON core.membres
  FOR EACH ROW EXECUTE PROCEDURE core.fermer_postes_du_membre();

-- 5. Sécurité par ligne : lecture seulement ; toute écriture passe par les fonctions ci-dessous.
CREATE OR REPLACE FUNCTION core.peut_inviter(p_entreprise UUID, p_poste TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT CASE core.role_effectif(p_entreprise)
    WHEN 'proprietaire' THEN true
    WHEN 'gerant' THEN p_poste = 'operateur'
      AND COALESCE((SELECT e.gerant_invite_operateurs FROM core.entreprises e WHERE e.id = p_entreprise), false)
    ELSE false
  END;
$$;

ALTER TABLE core.invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ceux qui peuvent inviter voient les invitations" ON core.invitations FOR SELECT USING (core.peut_inviter(entreprise_id, poste));
ALTER TABLE core.postes_actifs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les postes actifs" ON core.postes_actifs FOR SELECT USING (core.est_equipe(entreprise_id));
GRANT SELECT ON core.invitations, core.postes_actifs TO authenticated;
GRANT ALL ON core.invitations, core.postes_actifs TO service_role;
REVOKE ALL ON core.invitations, core.postes_actifs FROM anon;

-- 6. Fonctions d'appui internes.
CREATE OR REPLACE FUNCTION core.hacher_jeton(p_jeton TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT encode(sha256(convert_to(COALESCE(p_jeton, ''), 'utf8')), 'hex');
$$;

CREATE OR REPLACE FUNCTION core.nouveau_jeton()
RETURNS TEXT
LANGUAGE sql
VOLATILE
AS $$
  SELECT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;

-- Le destinataire d'une invitation : le compte rattaché, ou le compte dont l'e-mail ou le téléphone correspond.
CREATE OR REPLACE FUNCTION core.est_destinataire(p_invitation UUID, p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT EXISTS (
    SELECT 1 FROM core.invitations i, auth.users u
     WHERE i.id = p_invitation AND u.id = p_user
       AND (i.compte_id = u.id
            OR (i.email IS NOT NULL AND lower(u.email) = i.email)
            OR (i.telephone IS NOT NULL AND regexp_replace(COALESCE(u.phone, ''), '\D', '', 'g') = regexp_replace(i.telephone, '\D', '', 'g')
                AND COALESCE(u.phone, '') <> '')));
$$;

-- 7. Inviter. Renvoie l'identifiant de l'invitation et le jeton EN CLAIR, une seule fois : l'envoi du lien est hors de cette migration.
CREATE OR REPLACE FUNCTION core.inviter(
  p_entreprise UUID, p_poste TEXT, p_email TEXT DEFAULT NULL, p_telephone TEXT DEFAULT NULL,
  p_activites UUID[] DEFAULT '{}', p_delegations TEXT[] DEFAULT NULL, p_statut_travail TEXT DEFAULT NULL)
RETURNS TABLE (invitation_id UUID, jeton TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v_email TEXT := NULLIF(lower(btrim(COALESCE(p_email, ''))), '');
  v_tel TEXT := NULLIF(regexp_replace(COALESCE(p_telephone, ''), '[\s.()-]', '', 'g'), '');
  v_activites UUID[];
  v_compte UUID;
  v_id UUID;
  v_jeton TEXT := core.nouveau_jeton();
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connecte-toi pour inviter.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF core.role_du_poste(p_poste) IS NULL THEN
    RAISE EXCEPTION 'Poste inconnu ou non activable : %.', p_poste USING ERRCODE = 'check_violation';
  END IF;
  IF NOT core.peut_inviter(p_entreprise, p_poste) THEN
    RAISE EXCEPTION 'Tu ne peux pas inviter sur ce poste.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v_email IS NULL AND v_tel IS NULL THEN
    RAISE EXCEPTION 'Indique un e-mail ou un numéro de téléphone.' USING ERRCODE = 'check_violation';
  END IF;

  -- Activités : de l'entreprise ; le gérant et l'administration couvrent tout (aucune liste).
  IF p_poste IN ('gerant', 'administration') THEN
    v_activites := '{}';
  ELSE
    v_activites := COALESCE(ARRAY(SELECT DISTINCT a FROM unnest(p_activites) AS a), '{}');
    IF cardinality(v_activites) = 0 THEN
      RAISE EXCEPTION 'Choisis au moins une activité pour ce poste.' USING ERRCODE = 'check_violation';
    END IF;
    IF (SELECT count(*) FROM core.activites WHERE entreprise_id = p_entreprise AND id = ANY (v_activites)) <> cardinality(v_activites) THEN
      RAISE EXCEPTION 'Une activité n''appartient pas à cette entreprise.' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF p_poste = 'responsable_activite' THEN
    IF cardinality(v_activites) <> 1 THEN
      RAISE EXCEPTION 'Un responsable d''activité conduit une seule activité.' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM core.postes_actifs WHERE poste = 'responsable_activite' AND activite_id = v_activites[1] AND fin IS NULL)
       OR EXISTS (SELECT 1 FROM core.invitations WHERE entreprise_id = p_entreprise AND poste = 'responsable_activite' AND etat = 'en_attente' AND activite_ids = v_activites) THEN
      RAISE EXCEPTION 'Cette activité a déjà un responsable (ou une invitation en attente).' USING ERRCODE = 'unique_violation';
    END IF;
  END IF;
  IF p_poste = 'gerant' AND (EXISTS (SELECT 1 FROM core.postes_actifs WHERE entreprise_id = p_entreprise AND poste = 'gerant' AND fin IS NULL)
       OR EXISTS (SELECT 1 FROM core.invitations WHERE entreprise_id = p_entreprise AND poste = 'gerant' AND etat = 'en_attente')) THEN
    RAISE EXCEPTION 'L''entreprise a déjà un gérant (ou une invitation de gérant en attente).' USING ERRCODE = 'unique_violation';
  END IF;

  -- Compte déjà existant ? Un propriétaire ne s'invite pas (un associé est un second propriétaire, par une autre voie).
  SELECT u.id INTO v_compte FROM auth.users u
   WHERE (v_email IS NOT NULL AND lower(u.email) = v_email)
      OR (v_tel IS NOT NULL AND COALESCE(u.phone, '') <> '' AND regexp_replace(u.phone, '\D', '', 'g') = regexp_replace(v_tel, '\D', '', 'g'))
   ORDER BY (lower(u.email) = v_email) DESC NULLS LAST LIMIT 1;
  IF v_compte IS NOT NULL AND EXISTS (SELECT 1 FROM core.membres WHERE entreprise_id = p_entreprise AND user_id = v_compte AND role_v03 = 'proprietaire') THEN
    RAISE EXCEPTION 'Cette personne est déjà propriétaire de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM core.invitations i WHERE i.entreprise_id = p_entreprise AND i.poste = p_poste AND i.etat = 'en_attente'
              AND i.activite_ids = v_activites AND (i.email IS NOT DISTINCT FROM v_email OR i.telephone IS NOT DISTINCT FROM v_tel)) THEN
    RAISE EXCEPTION 'Une invitation identique est déjà en attente : renvoie-la.' USING ERRCODE = 'unique_violation';
  END IF;

  INSERT INTO core.invitations (entreprise_id, invite_par, email, telephone, compte_id, poste, activite_ids, role_acces, delegations,
                                statut_travail, jeton_hash, jeton_expire_le)
  VALUES (p_entreprise, auth.uid(), v_email, v_tel, v_compte, p_poste, v_activites, core.role_du_poste(p_poste),
          COALESCE(p_delegations, core.delegations_du_poste(p_poste)), p_statut_travail, core.hacher_jeton(v_jeton), now() + interval '7 days')
  RETURNING id INTO v_id;
  RETURN QUERY SELECT v_id, v_jeton;
END;
$$;

-- Renvoyer : nouveau lien (l'ancien cesse de marcher), l'invitation reste telle quelle.
CREATE OR REPLACE FUNCTION core.renvoyer_invitation(p_invitation UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.invitations;
  v_jeton TEXT := core.nouveau_jeton();
BEGIN
  SELECT * INTO v FROM core.invitations WHERE id = p_invitation FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT core.peut_inviter(v.entreprise_id, v.poste) THEN
    RAISE EXCEPTION 'Invitation introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.etat <> 'en_attente' THEN
    RAISE EXCEPTION 'Cette invitation n''est plus en attente.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE core.invitations SET jeton_hash = core.hacher_jeton(v_jeton), jeton_expire_le = now() + interval '7 days' WHERE id = v.id;
  RETURN v_jeton;
END;
$$;

-- Annuler : tant qu'elle n'est pas acceptée. Le lien est brûlé.
CREATE OR REPLACE FUNCTION core.annuler_invitation(p_invitation UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.invitations;
BEGIN
  SELECT * INTO v FROM core.invitations WHERE id = p_invitation FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT core.peut_inviter(v.entreprise_id, v.poste) THEN
    RAISE EXCEPTION 'Invitation introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.etat <> 'en_attente' THEN
    RAISE EXCEPTION 'Cette invitation n''est plus en attente.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE core.invitations SET etat = 'annulee', jeton_hash = NULL, jeton_expire_le = NULL, cloturee_le = now() WHERE id = v.id;
END;
$$;

-- Ce que voit l'invité avec son lien : l'essentiel, rien d'autre. Même erreur si le lien est faux, périmé ou pour quelqu'un d'autre.
CREATE OR REPLACE FUNCTION core.voir_invitation(p_jeton TEXT)
RETURNS TABLE (invitation_id UUID, entreprise_nom TEXT, poste TEXT, activites TEXT[], lien_valide BOOLEAN)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.invitations;
BEGIN
  SELECT * INTO v FROM core.invitations i WHERE i.jeton_hash = core.hacher_jeton(p_jeton);
  IF NOT FOUND OR auth.uid() IS NULL OR NOT core.est_destinataire(v.id, auth.uid()) THEN
    RAISE EXCEPTION 'Lien d''invitation invalide ou déjà utilisé.' USING ERRCODE = 'no_data_found';
  END IF;
  RETURN QUERY SELECT v.id, (SELECT e.nom FROM core.entreprises e WHERE e.id = v.entreprise_id), v.poste,
    COALESCE(ARRAY(SELECT a.nom FROM core.activites a WHERE a.id = ANY (v.activite_ids) ORDER BY a.nom), '{}'),
    v.etat = 'en_attente' AND v.jeton_expire_le > now();
END;
$$;

CREATE OR REPLACE FUNCTION core.refuser_invitation(p_jeton TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.invitations;
BEGIN
  SELECT * INTO v FROM core.invitations i WHERE i.jeton_hash = core.hacher_jeton(p_jeton) FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT core.est_destinataire(v.id, auth.uid()) THEN
    RAISE EXCEPTION 'Lien d''invitation invalide ou déjà utilisé.' USING ERRCODE = 'no_data_found';
  END IF;
  UPDATE core.invitations SET etat = 'refusee', jeton_hash = NULL, jeton_expire_le = NULL, cloturee_le = now() WHERE id = v.id;
END;
$$;

-- 8. Accepter : crée (ou complète) l'appartenance, ouvre la ligne de poste actif, brûle le lien. Un compte connecté est exigé.
-- Jamais d'élévation : le rôle accordé est celui du poste ; un membre qui en a déjà un plus haut le garde ; un propriétaire est refusé.
CREATE OR REPLACE FUNCTION core.accepter_invitation(p_jeton TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.invitations;
  v_uid UUID := auth.uid();
  v_role_actuel TEXT;
  v_membre core.membres;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Connecte-toi pour accepter l''invitation.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v FROM core.invitations i WHERE i.jeton_hash = core.hacher_jeton(p_jeton) FOR UPDATE;
  IF NOT FOUND OR NOT core.est_destinataire(v.id, v_uid) THEN
    RAISE EXCEPTION 'Lien d''invitation invalide ou déjà utilisé.' USING ERRCODE = 'no_data_found';
  END IF;
  IF v.jeton_expire_le <= now() THEN
    RAISE EXCEPTION 'Ce lien a expiré : demande un nouvel envoi.' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_membre FROM core.membres WHERE entreprise_id = v.entreprise_id AND user_id = v_uid;
  IF FOUND AND v_membre.role_v03 = 'proprietaire' THEN
    RAISE EXCEPTION 'Tu es déjà propriétaire de cette entreprise.' USING ERRCODE = 'check_violation';
  END IF;
  IF v.poste = 'gerant' AND EXISTS (SELECT 1 FROM core.postes_actifs WHERE entreprise_id = v.entreprise_id AND poste = 'gerant' AND fin IS NULL) THEN
    RAISE EXCEPTION 'L''entreprise a déjà un gérant.' USING ERRCODE = 'unique_violation';
  END IF;
  IF v.poste = 'responsable_activite' AND EXISTS (SELECT 1 FROM core.postes_actifs WHERE poste = 'responsable_activite' AND activite_id = v.activite_ids[1] AND fin IS NULL) THEN
    RAISE EXCEPTION 'Cette activité a déjà un responsable.' USING ERRCODE = 'unique_violation';
  END IF;

  IF v_membre.id IS NULL THEN
    INSERT INTO core.membres (entreprise_id, user_id, role, delegations, statut_travail)
    VALUES (v.entreprise_id, v_uid, v.role_acces, v.delegations, v.statut_travail);
  ELSE
    UPDATE core.membres
       SET role = CASE WHEN core.rang_role(v.role_acces) > core.rang_role(v_membre.role) THEN v.role_acces ELSE v_membre.role END,
           delegations = ARRAY(SELECT DISTINCT d FROM unnest(v_membre.delegations || v.delegations) AS d),
           statut_travail = COALESCE(v_membre.statut_travail, v.statut_travail)
     WHERE id = v_membre.id;
  END IF;

  INSERT INTO core.postes_actifs (entreprise_id, poste, activite_id, titulaire_id, invitation_id, role_acces, delegations, activite_ids)
  VALUES (v.entreprise_id, v.poste, CASE WHEN v.poste = 'responsable_activite' THEN v.activite_ids[1] END, v_uid, v.id,
          v.role_acces, v.delegations, v.activite_ids);
  IF cardinality(v.activite_ids) > 0 THEN
    INSERT INTO core.acces_activites (entreprise_id, user_id, activite_id)
    SELECT v.entreprise_id, v_uid, a FROM unnest(v.activite_ids) AS a ON CONFLICT DO NOTHING;
  END IF;
  IF v.poste = 'responsable_activite' THEN
    UPDATE core.activites SET responsable_id = v_uid WHERE id = v.activite_ids[1] AND entreprise_id = v.entreprise_id;
  END IF;

  UPDATE core.invitations
     SET etat = 'acceptee', acceptee_le = now(), acceptee_par = v_uid, compte_id = v_uid,
         jeton_hash = NULL, jeton_expire_le = NULL, cloturee_le = now()
   WHERE id = v.id;
  RETURN v.id;
END;
$$;

-- 9. Désactiver un poste (R1, R6) : le propriétaire seul. Ferme la ligne (historique conservé), réaffecte les tâches en cours
-- (par défaut au propriétaire qui désactive), recalcule rôle, délégations et accès par activité d'après les postes restants,
-- et retire l'appartenance si la personne ne tient plus aucun poste. Renvoie le nombre de tâches réaffectées.
-- Limite connue : un rôle accordé à la main avant l'invitation est recalculé d'après les postes restants.
CREATE OR REPLACE FUNCTION core.desactiver_poste(p_poste_actif UUID, p_reprise UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v core.postes_actifs;
  v_reprise UUID := COALESCE(p_reprise, auth.uid());
  v_reste BOOLEAN;
  v_n INTEGER;
  v_role TEXT;
BEGIN
  SELECT * INTO v FROM core.postes_actifs WHERE id = p_poste_actif FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR core.role_effectif(v.entreprise_id) IS DISTINCT FROM 'proprietaire' THEN
    RAISE EXCEPTION 'Poste introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.fin IS NOT NULL THEN
    RAISE EXCEPTION 'Ce poste est déjà désactivé.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_reprise = v.titulaire_id OR NOT core.est_membre_de(v.entreprise_id, v_reprise) THEN
    RAISE EXCEPTION 'Les tâches en cours doivent revenir à un autre membre de l''entreprise.' USING ERRCODE = 'check_violation';
  END IF;

  UPDATE core.postes_actifs SET fin = GREATEST(now(), debut) WHERE id = v.id;
  v_reste := EXISTS (SELECT 1 FROM core.postes_actifs WHERE entreprise_id = v.entreprise_id AND titulaire_id = v.titulaire_id AND fin IS NULL);

  UPDATE ops.taches SET assigne_a = v_reprise
   WHERE entreprise_id = v.entreprise_id AND assigne_a = v.titulaire_id AND etat IN ('a_faire', 'en_cours')
     AND (NOT v_reste OR (v.poste = 'responsable_activite' AND activite_id = v.activite_id));
  GET DIAGNOSTICS v_n = ROW_COUNT;

  IF v.poste = 'responsable_activite' THEN
    UPDATE core.activites SET responsable_id = NULL WHERE id = v.activite_id AND responsable_id = v.titulaire_id;
  END IF;

  IF NOT v_reste THEN
    DELETE FROM core.acces_activites WHERE entreprise_id = v.entreprise_id AND user_id = v.titulaire_id;
    DELETE FROM core.membres WHERE entreprise_id = v.entreprise_id AND user_id = v.titulaire_id AND role_v03 <> 'proprietaire';
  ELSE
    SELECT r INTO v_role FROM (SELECT role_acces AS r FROM core.postes_actifs
      WHERE entreprise_id = v.entreprise_id AND titulaire_id = v.titulaire_id AND fin IS NULL) s ORDER BY core.rang_role(r) DESC LIMIT 1;
    UPDATE core.membres m SET role = v_role,
      delegations = COALESCE((SELECT ARRAY(SELECT DISTINCT d FROM core.postes_actifs p, unnest(p.delegations) AS d
        WHERE p.entreprise_id = v.entreprise_id AND p.titulaire_id = v.titulaire_id AND p.fin IS NULL)), '{}')
     WHERE m.entreprise_id = v.entreprise_id AND m.user_id = v.titulaire_id AND m.role_v03 <> 'proprietaire';
    DELETE FROM core.acces_activites a
     WHERE a.entreprise_id = v.entreprise_id AND a.user_id = v.titulaire_id AND a.activite_id = ANY (v.activite_ids)
       AND NOT EXISTS (SELECT 1 FROM core.postes_actifs p WHERE p.entreprise_id = v.entreprise_id AND p.titulaire_id = v.titulaire_id
                         AND p.fin IS NULL AND a.activite_id = ANY (p.activite_ids));
  END IF;
  RETURN v_n;
END;
$$;

-- 10. Droits d'exécution : jamais à anon, comme les fonctions existantes.
DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'core.peut_inviter(uuid, text)', 'core.inviter(uuid, text, text, text, uuid[], text[], text)', 'core.renvoyer_invitation(uuid)',
    'core.annuler_invitation(uuid)', 'core.voir_invitation(text)', 'core.refuser_invitation(text)', 'core.accepter_invitation(text)',
    'core.desactiver_poste(uuid, uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
  -- Internes : le rôle serveur seulement.
  FOREACH f IN ARRAY ARRAY[
    'core.hacher_jeton(text)', 'core.nouveau_jeton()', 'core.est_destinataire(uuid, uuid)', 'core.fermer_postes_du_membre()',
    'core.garder_reglage_invitation()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION core.role_du_poste(TEXT), core.delegations_du_poste(TEXT), core.rang_role(TEXT) TO authenticated, service_role;
