-- Scénario SQL du test des invitations et postes actifs (voir v03-invitations-postes-base-locale.test.ts).
-- Joué dans une transaction que le test annule : aucune donnée ne reste. Chaque rôle est simulé avec ses claims JWT + SET ROLE : la RLS s'applique.

CREATE SCHEMA iv_test;
GRANT USAGE ON SCHEMA iv_test TO authenticated, service_role, anon;

CREATE FUNCTION iv_test.verifier(p_condition BOOLEAN, p_message TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF p_condition IS NOT TRUE THEN RAISE EXCEPTION 'ECHEC : %', p_message; END IF;
END $$;
CREATE FUNCTION iv_test.id(p_nom TEXT) RETURNS UUID LANGUAGE sql AS $$ SELECT current_setting('iv.' || p_nom)::uuid $$;
CREATE FUNCTION iv_test.mail(p_nom TEXT) RETURNS TEXT LANGUAGE sql AS $$ SELECT current_setting('iv.mail_' || p_nom) $$;
CREATE FUNCTION iv_test.agir(p_nom TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', iv_test.id(p_nom), 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
END $$;
CREATE FUNCTION iv_test.anonyme() RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  SET LOCAL ROLE anon;
END $$;
-- Exécute une instruction avec le rôle courant ; renvoie le SQLSTATE de l'échec, ou 'ok'.
CREATE FUNCTION iv_test.essayer(p_sql TEXT) RETURNS TEXT LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RETURN 'ok';
EXCEPTION WHEN OTHERS THEN RETURN SQLSTATE;
END $$;
-- Invite et renvoie le jeton (stocké dans iv.<cle>) et l'identifiant (iv.id_<cle>).
CREATE FUNCTION iv_test.inviter(p_cle TEXT, p_ent UUID, p_poste TEXT, p_dest TEXT, p_activites UUID[] DEFAULT '{}') RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE r RECORD;
BEGIN
  SELECT * INTO r FROM core.inviter(p_ent, p_poste, iv_test.mail(p_dest), NULL, p_activites);
  PERFORM set_config('iv.' || p_cle, r.jeton, true);
  PERFORM set_config('iv.id_' || p_cle, r.invitation_id::text, true);
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA iv_test TO authenticated, service_role, anon;

DO $$
DECLARE nom TEXT; u UUID;
BEGIN
  FOREACH nom IN ARRAY ARRAY['prop', 'ger', 'inv1', 'inv2', 'inv3', 'compta', 'etranger'] LOOP
    u := gen_random_uuid();
    INSERT INTO auth.users (id, aud, role, email) VALUES (u, 'authenticated', 'authenticated', nom || '-' || u || '@invit.test');
    PERFORM set_config('iv.' || nom, u::text, true);
    PERFORM set_config('iv.mail_' || nom, lower(nom || '-' || u || '@invit.test'), true);
  END LOOP;
END $$;

-- Mise en place : entreprise du propriétaire, un gérant déjà membre (sans ligne de poste), deux activités, un cycle.
DO $$
DECLARE ent UUID; a1 UUID; a2 UUID; cy UUID;
BEGIN
  PERFORM iv_test.agir('prop');
  INSERT INTO core.entreprises (proprietaire_id, nom) VALUES (iv_test.id('prop'), 'Ferme invitations') RETURNING id INTO ent;
  RESET ROLE;
  PERFORM set_config('iv.ent', ent::text, true);
  INSERT INTO core.membres (entreprise_id, user_id, role) VALUES (ent, iv_test.id('ger'), 'gerant');
  INSERT INTO core.activites (entreprise_id, nom, libre, type_activite, taille, taille_unite) VALUES (ent, 'Poulets', true, 'animal', 500, 'tête') RETURNING id INTO a1;
  INSERT INTO core.activites (entreprise_id, nom, libre, type_activite, taille, taille_unite) VALUES (ent, 'Maïs', true, 'vegetal', 2, 'ha') RETURNING id INTO a2;
  INSERT INTO core.cycles (entreprise_id, activite_id, nom, debut) VALUES (ent, a1, 'Bande 1', DATE '2026-12-01') RETURNING id INTO cy;
  PERFORM set_config('iv.a1', a1::text, true);
  PERFORM set_config('iv.a2', a2::text, true);
  PERFORM set_config('iv.cy', cy::text, true);
END $$;

-- 1. Qui invite (R1) : propriétaire tous postes ; gérant seulement les opérateurs, si le propriétaire l'a autorisé.
DO $$
DECLARE ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); code TEXT;
BEGIN
  PERFORM iv_test.agir('ger');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''operateur'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('inv1'), a1));
  PERFORM iv_test.verifier(code = '42501', 'le gérant n''invite pas tant que le propriétaire ne l''a pas autorisé : ' || code);
  code := iv_test.essayer(format('UPDATE core.entreprises SET gerant_invite_operateurs = true WHERE id = %L', ent));
  PERFORM iv_test.verifier(code IN ('42501', 'ok') AND NOT (SELECT gerant_invite_operateurs FROM core.entreprises WHERE id = ent), 'le gérant ne s''octroie pas la permission d''inviter : ' || code);
  PERFORM iv_test.agir('prop');
  UPDATE core.entreprises SET gerant_invite_operateurs = true WHERE id = ent;
  PERFORM iv_test.verifier((SELECT gerant_invite_operateurs FROM core.entreprises WHERE id = ent), 'le propriétaire règle la permission');
  PERFORM iv_test.agir('ger');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''administration'', %L)', ent, iv_test.mail('compta')));
  PERFORM iv_test.verifier(code = '42501', 'le gérant n''invite que des opérateurs : ' || code);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''operateur'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('inv2'), a1));
  PERFORM iv_test.verifier(code = 'ok', 'le gérant autorisé invite un opérateur : ' || code);
  PERFORM iv_test.agir('prop');
  UPDATE core.entreprises SET gerant_invite_operateurs = false WHERE id = ent;
  -- On repart propre : l'invitation du gérant est annulée par le propriétaire.
  PERFORM core.annuler_invitation((SELECT id FROM core.invitations WHERE entreprise_id = ent AND email = iv_test.mail('inv2')));
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''dirigeant'', %L)', ent, iv_test.mail('inv3')));
  PERFORM iv_test.verifier(code = '23514', 'le dirigeant n''est pas activable : ' || code);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''operateur'', %L)', ent, iv_test.mail('inv3')));
  PERFORM iv_test.verifier(code = '23514', 'un opérateur sans activité est refusé : ' || code);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''operateur'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('inv3'), gen_random_uuid()));
  PERFORM iv_test.verifier(code = '23514', 'une activité étrangère à l''entreprise est refusée : ' || code);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''operateur'')', ent));
  PERFORM iv_test.verifier(code = '23514', 'sans e-mail ni téléphone : refus : ' || code);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''administration'', %L)', ent, iv_test.mail('prop')));
  PERFORM iv_test.verifier(code = '23514', 'on n''invite pas un propriétaire : ' || code);
END $$;

-- 2. Invitation en attente : aucune ligne de poste, aucun accès (R3) ; qui la voit ; jeton haché.
DO $$
DECLARE ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); n INT; code TEXT; h TEXT;
BEGIN
  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('j1', ent, 'operateur', 'inv1', ARRAY[a1]);
  RESET ROLE;
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs WHERE entreprise_id = ent) = 0, 'invitation en attente : aucune ligne de poste actif');
  PERFORM iv_test.verifier(NOT core.est_membre_de(ent, iv_test.id('inv1')), 'invitation en attente : pas membre');
  SELECT jeton_hash INTO h FROM core.invitations WHERE id = iv_test.id('id_j1');
  PERFORM iv_test.verifier(h IS NOT NULL AND h <> current_setting('iv.j1') AND h = core.hacher_jeton(current_setting('iv.j1')) AND length(h) = 64, 'le jeton est stocké haché');
  PERFORM iv_test.verifier((SELECT role_acces = 'ouvrier' AND delegations = '{}' FROM core.invitations WHERE id = iv_test.id('id_j1')), 'poste opérateur : rôle ouvrier, aucune délégation');

  PERFORM iv_test.agir('prop');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.invitations WHERE entreprise_id = ent) >= 1, 'le propriétaire voit les invitations');
  PERFORM iv_test.agir('etranger');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.invitations) = 0, 'un étranger ne voit aucune invitation');
  PERFORM iv_test.agir('inv1');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.invitations) = 0, 'l''invité ne lit pas la table : il passe par son jeton');
  PERFORM iv_test.agir('ger');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.invitations) = 0, 'le gérant non autorisé ne voit pas les invitations');
  -- Écritures directes refusées à tous les rôles applicatifs.
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('INSERT INTO core.invitations (entreprise_id, email, poste, role_acces) VALUES (%L, ''x@y.z'', ''operateur'', ''ouvrier'')', ent));
  PERFORM iv_test.verifier(code = '42501', 'pas d''écriture directe des invitations, même pour le propriétaire : ' || code);
  PERFORM iv_test.agir('inv1');
  code := iv_test.essayer(format('INSERT INTO core.postes_actifs (entreprise_id, poste, titulaire_id, role_acces) VALUES (%L, ''gerant'', %L, ''gerant'')', ent, iv_test.id('inv1')));
  PERFORM iv_test.verifier(code = '42501', 'un invité ne s''active pas lui-même un poste : ' || code);
  code := iv_test.essayer(format('INSERT INTO core.membres (entreprise_id, user_id, role) VALUES (%L, %L, ''proprietaire'')', ent, iv_test.id('inv1')));
  PERFORM iv_test.verifier(code <> 'ok', 'un invité ne s''ajoute pas comme propriétaire : ' || code);
  PERFORM iv_test.anonyme();
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.j1')));
  PERFORM iv_test.verifier(code = '42501', 'anon ne peut pas appeler les fonctions : ' || code);
  RESET ROLE;
  PERFORM iv_test.verifier(NOT has_function_privilege('anon', 'core.inviter(uuid, text, text, text, uuid[], text[], text)', 'EXECUTE'), 'REVOKE à anon sur inviter');
END $$;

-- 3. Jeton : réservé au destinataire ; acceptation exige un compte connecté ; usage unique.
DO $$
DECLARE ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); code TEXT; r RECORD;
BEGIN
  PERFORM iv_test.agir('inv2');
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.j1')));
  PERFORM iv_test.verifier(code = 'P0002', 'le jeton d''un autre ne marche pas : ' || code);
  code := iv_test.essayer(format('SELECT * FROM core.voir_invitation(%L)', current_setting('iv.j1')));
  PERFORM iv_test.verifier(code = 'P0002', 'un autre ne voit pas l''invitation : ' || code);
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', 'jeton-invente'));
  PERFORM iv_test.verifier(code = 'P0002', 'jeton inventé : ' || code);
  PERFORM iv_test.agir('inv1');
  SELECT * INTO r FROM core.voir_invitation(current_setting('iv.j1'));
  PERFORM iv_test.verifier(r.entreprise_nom = 'Ferme invitations' AND r.poste = 'operateur' AND r.activites = ARRAY['Poulets'] AND r.lien_valide, 'l''invité voit l''essentiel de son invitation');
  PERFORM core.accepter_invitation(current_setting('iv.j1'));
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'ouvrier', 'à l''acceptation : rôle ouvrier');
  PERFORM iv_test.verifier(core.voit_activite(ent, a1), 'à l''acceptation : voit l''activité choisie');
  PERFORM iv_test.verifier(NOT core.voit_activite(ent, iv_test.id('a2')), 'ne voit pas les autres activités');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs WHERE titulaire_id = iv_test.id('inv1') AND poste = 'operateur' AND fin IS NULL) = 1, 'ligne de poste actif ouverte');
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.j1')));
  PERFORM iv_test.verifier(code = 'P0002', 'le jeton est à usage unique : ' || code);
  RESET ROLE;
  PERFORM iv_test.verifier((SELECT etat = 'acceptee' AND jeton_hash IS NULL AND acceptee_par = iv_test.id('inv1') FROM core.invitations WHERE id = iv_test.id('id_j1')), 'invitation acceptée, lien brûlé');
END $$;

-- 4. Le lien se renouvelle ; l'invitation, elle, n'expire pas (R3).
DO $$
DECLARE ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); code TEXT; nouveau TEXT;
BEGIN
  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('j2', ent, 'commercial_achats', 'inv2', ARRAY[a1]);
  PERFORM iv_test.verifier((SELECT delegations = ARRAY['ventes'] AND role_acces = 'ouvrier' FROM core.invitations WHERE id = iv_test.id('id_j2')), 'commercial : ouvrier + tenir les ventes');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''commercial_achats'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('inv2'), a1));
  PERFORM iv_test.verifier(code = '23505', 'invitation identique en attente refusée : ' || code);
  RESET ROLE;
  UPDATE core.invitations SET jeton_expire_le = now() - interval '1 hour' WHERE id = iv_test.id('id_j2');
  PERFORM iv_test.agir('inv2');
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.j2')));
  PERFORM iv_test.verifier(code = '23514', 'lien expiré : refus : ' || code);
  PERFORM iv_test.agir('inv1');
  code := iv_test.essayer(format('SELECT core.renvoyer_invitation(%L)', iv_test.id('id_j2')));
  PERFORM iv_test.verifier(code = '42501', 'seul qui peut inviter renvoie : ' || code);
  PERFORM iv_test.agir('prop');
  nouveau := core.renvoyer_invitation(iv_test.id('id_j2'));
  PERFORM iv_test.verifier(nouveau <> current_setting('iv.j2'), 'un nouveau lien est émis');
  PERFORM iv_test.agir('inv2');
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.j2')));
  PERFORM iv_test.verifier(code = 'P0002', 'l''ancien lien ne marche plus : ' || code);
  PERFORM core.accepter_invitation(nouveau);
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'ouvrier', 'le nouveau lien marche');
  RESET ROLE;
  PERFORM iv_test.verifier((SELECT delegations = ARRAY['ventes'] FROM core.membres WHERE entreprise_id = ent AND user_id = iv_test.id('inv2')), 'la délégation est portée par le membre');
END $$;

-- 5. Un seul gérant (R4).
DO $$
DECLARE ent UUID := iv_test.id('ent'); code TEXT;
BEGIN
  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('jg', ent, 'gerant', 'inv3');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''gerant'', %L)', ent, iv_test.mail('compta')));
  PERFORM iv_test.verifier(code = '23505', 'une seule invitation de gérant à la fois : ' || code);
  PERFORM iv_test.agir('inv3');
  PERFORM core.accepter_invitation(current_setting('iv.jg'));
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'gerant', 'le gérant invité a le rôle gérant');
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''gerant'', %L)', ent, iv_test.mail('compta')));
  PERFORM iv_test.verifier(code = '23505', 'un gérant actif : pas de second gérant : ' || code);
  RESET ROLE;
  code := iv_test.essayer(format('INSERT INTO core.postes_actifs (entreprise_id, poste, titulaire_id, role_acces) VALUES (%L, ''gerant'', %L, ''gerant'')', ent, iv_test.id('compta')));
  PERFORM iv_test.verifier(code = '23505', 'l''unicité du gérant tient aussi en base : ' || code);
END $$;

-- 6. Un responsable par activité (R4) ; cumul de postes (R5) sans baisse ni élévation abusive.
DO $$
DECLARE ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); a2 UUID := iv_test.id('a2'); code TEXT;
BEGIN
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''responsable_activite'', %L, NULL, ARRAY[%L, %L]::uuid[])', ent, iv_test.mail('inv1'), a1, a2));
  PERFORM iv_test.verifier(code = '23514', 'un responsable conduit une seule activité : ' || code);
  PERFORM iv_test.inviter('jr', ent, 'responsable_activite', 'inv1', ARRAY[a1]);
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''responsable_activite'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('compta'), a1));
  PERFORM iv_test.verifier(code = '23505', 'une invitation de responsable déjà en attente pour cette activité : ' || code);
  PERFORM iv_test.agir('inv1');
  PERFORM core.accepter_invitation(current_setting('iv.jr'));
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'chef_equipe', 'cumul opérateur + responsable : rôle chef d''équipe');
  PERFORM iv_test.verifier((SELECT responsable_id FROM core.activites WHERE id = a1) = iv_test.id('inv1'), 'le responsable est inscrit sur l''activité');
  PERFORM iv_test.verifier((SELECT delegations FROM core.membres WHERE user_id = iv_test.id('inv1') AND entreprise_id = ent) = ARRAY['pointage'], 'le responsable pointe l''équipe');
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''responsable_activite'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('compta'), a1));
  PERFORM iv_test.verifier(code = '23505', 'une activité a un seul responsable : ' || code);
  PERFORM iv_test.inviter('jr2', ent, 'responsable_activite', 'inv2', ARRAY[a2]);
  PERFORM iv_test.agir('inv2');
  PERFORM core.accepter_invitation(current_setting('iv.jr2'));
  RESET ROLE;
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs WHERE poste = 'responsable_activite' AND fin IS NULL AND entreprise_id = ent) = 2, 'un responsable par activité : deux lignes pour deux activités');
  code := iv_test.essayer(format('INSERT INTO core.postes_actifs (entreprise_id, poste, activite_id, titulaire_id, role_acces) VALUES (%L, ''responsable_activite'', %L, %L, ''chef_equipe'')', ent, a1, iv_test.id('compta')));
  PERFORM iv_test.verifier(code = '23505', 'l''unicité du responsable par activité tient en base : ' || code);
  code := iv_test.essayer(format('INSERT INTO core.postes_actifs (entreprise_id, poste, activite_id, titulaire_id, role_acces) VALUES (%L, ''operateur'', %L, %L, ''ouvrier'')', ent, a1, iv_test.id('compta')));
  PERFORM iv_test.verifier(code = '23514', 'une activité n''est portée que par le responsable : ' || code);
  -- Plusieurs opérateurs : permis.
  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('jo2', ent, 'operateur', 'compta', ARRAY[a2]);
  PERFORM iv_test.agir('compta');
  PERFORM core.accepter_invitation(current_setting('iv.jo2'));
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'ouvrier', 'plusieurs opérateurs possibles');
END $$;

-- 7. Annuler et refuser.
DO $$
DECLARE ent UUID := iv_test.id('ent'); code TEXT;
BEGIN
  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('ja', ent, 'administration', 'etranger');
  PERFORM iv_test.verifier((SELECT role_acces = 'comptable' FROM core.invitations WHERE id = iv_test.id('id_ja')), 'administration : rôle comptable');
  PERFORM iv_test.agir('inv1');
  code := iv_test.essayer(format('SELECT core.annuler_invitation(%L)', iv_test.id('id_ja')));
  PERFORM iv_test.verifier(code = '42501', 'seul qui peut inviter annule : ' || code);
  PERFORM iv_test.agir('prop');
  PERFORM core.annuler_invitation(iv_test.id('id_ja'));
  PERFORM iv_test.verifier((SELECT etat = 'annulee' AND jeton_hash IS NULL FROM core.invitations WHERE id = iv_test.id('id_ja')), 'annulée : lien brûlé');
  code := iv_test.essayer(format('SELECT core.annuler_invitation(%L)', iv_test.id('id_ja')));
  PERFORM iv_test.verifier(code = '23514', 'on n''annule pas deux fois : ' || code);
  code := iv_test.essayer(format('SELECT core.renvoyer_invitation(%L)', iv_test.id('id_ja')));
  PERFORM iv_test.verifier(code = '23514', 'on ne renvoie pas une invitation annulée : ' || code);
  PERFORM iv_test.agir('etranger');
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.ja')));
  PERFORM iv_test.verifier(code = 'P0002', 'le lien d''une invitation annulée ne marche plus : ' || code);
  PERFORM iv_test.verifier(NOT core.est_membre_de(ent, iv_test.id('etranger')), 'l''invité annulé n''entre pas');

  PERFORM iv_test.agir('prop');
  PERFORM iv_test.inviter('jf', ent, 'administration', 'etranger');
  PERFORM iv_test.agir('etranger');
  PERFORM core.refuser_invitation(current_setting('iv.jf'));
  code := iv_test.essayer(format('SELECT core.accepter_invitation(%L)', current_setting('iv.jf')));
  PERFORM iv_test.verifier(code = 'P0002', 'une invitation refusée ne s''accepte plus : ' || code);
  RESET ROLE;
  PERFORM iv_test.verifier((SELECT etat = 'refusee' FROM core.invitations WHERE id = iv_test.id('id_jf')), 'état refusée');
  -- Un propriétaire ne s'auto-invite pas (accepter son propre lien).
  PERFORM iv_test.agir('prop');
  RESET ROLE;
  INSERT INTO core.invitations (entreprise_id, email, compte_id, poste, role_acces, jeton_hash, jeton_expire_le)
    VALUES (ent, iv_test.mail('prop'), iv_test.id('prop'), 'administration', 'comptable', core.hacher_jeton('jp'), now() + interval '1 day');
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer('SELECT core.accepter_invitation(''jp'')');
  PERFORM iv_test.verifier(code = '23514', 'un propriétaire n''est pas rétrogradé par une invitation : ' || code);
  PERFORM iv_test.verifier(core.role_effectif(ent) = 'proprietaire', 'le propriétaire reste propriétaire');
END $$;

-- 8. Lecture des postes actifs : l'équipe, pas les étrangers.
DO $$
DECLARE ent UUID := iv_test.id('ent');
BEGIN
  PERFORM iv_test.agir('ger');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs WHERE entreprise_id = ent) >= 4, 'l''équipe voit les postes actifs');
  PERFORM iv_test.agir('etranger');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs) = 0, 'un étranger ne voit aucun poste actif');
END $$;

-- 9. Désactiver (R1, R6) : propriétaire seul ; tâches réaffectées ; historique conservé ; accès recalculés.
DO $$
DECLARE
  ent UUID := iv_test.id('ent'); a1 UUID := iv_test.id('a1'); cy UUID := iv_test.id('cy');
  l_resp UUID; l_oper UUID; t1 UUID; t2 UUID; n INT; code TEXT;
BEGIN
  RESET ROLE;
  SELECT id INTO l_resp FROM core.postes_actifs WHERE titulaire_id = iv_test.id('inv1') AND poste = 'responsable_activite' AND fin IS NULL;
  SELECT id INTO l_oper FROM core.postes_actifs WHERE titulaire_id = iv_test.id('inv1') AND poste = 'operateur' AND fin IS NULL;
  INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut, assigne_a) VALUES (ent, cy, 1, 'Nourrir', 'entretien', DATE '2026-12-02', iv_test.id('inv1')) RETURNING id INTO t1;
  INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut, assigne_a, etat, terminee_le)
    VALUES (ent, cy, 2, 'Déjà fait', 'entretien', DATE '2026-12-01', iv_test.id('inv1'), 'terminee', now()) RETURNING id INTO t2;

  PERFORM iv_test.agir('ger');
  code := iv_test.essayer(format('SELECT core.desactiver_poste(%L)', l_resp));
  PERFORM iv_test.verifier(code = '42501', 'seul le propriétaire désactive : ' || code);
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.desactiver_poste(%L, %L)', l_resp, iv_test.id('inv1')));
  PERFORM iv_test.verifier(code = '23514', 'la reprise ne peut pas être le titulaire : ' || code);
  code := iv_test.essayer(format('SELECT core.desactiver_poste(%L, %L)', l_resp, iv_test.id('etranger')));
  PERFORM iv_test.verifier(code = '23514', 'la reprise doit être membre : ' || code);

  n := core.desactiver_poste(l_resp);
  RESET ROLE;
  PERFORM iv_test.verifier(n = 1, 'une tâche en cours réaffectée : ' || n);
  PERFORM iv_test.verifier((SELECT assigne_a FROM ops.taches WHERE id = t1) = iv_test.id('prop'), 'la tâche revient au propriétaire');
  PERFORM iv_test.verifier((SELECT assigne_a FROM ops.taches WHERE id = t2) = iv_test.id('inv1'), 'une tâche terminée garde son auteur');
  PERFORM iv_test.verifier((SELECT fin IS NOT NULL FROM core.postes_actifs WHERE id = l_resp), 'la ligne est fermée, pas supprimée (historique)');
  PERFORM iv_test.verifier((SELECT responsable_id IS NULL FROM core.activites WHERE id = a1), 'l''activité n''a plus de responsable');
  PERFORM iv_test.verifier((SELECT role_v03 = 'ouvrier' AND delegations = '{}' FROM core.membres WHERE entreprise_id = ent AND user_id = iv_test.id('inv1')), 'rôle et délégations recalculés d''après les postes restants');
  PERFORM iv_test.verifier(EXISTS (SELECT 1 FROM core.acces_activites WHERE user_id = iv_test.id('inv1') AND activite_id = a1), 'l''accès à l''activité reste (poste opérateur)');
  -- Le poste est de nouveau activable pour cette activité.
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('SELECT core.inviter(%L, ''responsable_activite'', %L, NULL, ARRAY[%L]::uuid[])', ent, iv_test.mail('compta'), a1));
  PERFORM iv_test.verifier(code = 'ok', 'après désactivation, l''activité peut avoir un nouveau responsable : ' || code);
  code := iv_test.essayer(format('SELECT core.desactiver_poste(%L)', l_resp));
  PERFORM iv_test.verifier(code = '23514', 'on ne désactive pas deux fois : ' || code);

  -- Dernier poste : la personne quitte l'entreprise (garde son compte).
  PERFORM core.desactiver_poste(l_oper);
  RESET ROLE;
  PERFORM iv_test.verifier(NOT core.est_membre_de(ent, iv_test.id('inv1')), 'sans poste, plus d''appartenance');
  PERFORM iv_test.verifier(EXISTS (SELECT 1 FROM auth.users WHERE id = iv_test.id('inv1')), 'le compte reste');
  PERFORM iv_test.verifier((SELECT count(*) FROM core.postes_actifs WHERE titulaire_id = iv_test.id('inv1') AND fin IS NOT NULL) = 2, 'historique conservé : deux lignes fermées');
  PERFORM iv_test.verifier(NOT EXISTS (SELECT 1 FROM core.acces_activites WHERE user_id = iv_test.id('inv1')), 'accès par activité retirés');

  -- Retrait d'un membre par une autre voie : ses postes se ferment.
  PERFORM iv_test.agir('prop');
  DELETE FROM core.membres WHERE entreprise_id = ent AND user_id = iv_test.id('compta');
  RESET ROLE;
  PERFORM iv_test.verifier(NOT EXISTS (SELECT 1 FROM core.postes_actifs WHERE titulaire_id = iv_test.id('compta') AND fin IS NULL), 'membre retiré : ses postes sont fermés');
  -- Le déclencheur « dernier propriétaire » reste en vigueur.
  PERFORM iv_test.agir('prop');
  code := iv_test.essayer(format('DELETE FROM core.membres WHERE entreprise_id = %L AND user_id = %L', ent, iv_test.id('prop')));
  PERFORM iv_test.verifier(code = '23514', 'le dernier propriétaire reste protégé : ' || code);
END $$;

-- 10. Statut de travail et délégations : valeurs fermées.
DO $$
DECLARE ent UUID := iv_test.id('ent'); code TEXT;
BEGIN
  RESET ROLE;
  code := iv_test.essayer(format('UPDATE core.membres SET statut_travail = ''patron'' WHERE entreprise_id = %L', ent));
  PERFORM iv_test.verifier(code = '23514', 'statut de travail hors liste refusé : ' || code);
  code := iv_test.essayer(format('UPDATE core.membres SET delegations = ARRAY[''tout''] WHERE entreprise_id = %L', ent));
  PERFORM iv_test.verifier(code = '23514', 'délégation hors liste refusée : ' || code);
  UPDATE core.membres SET statut_travail = 'famille' WHERE entreprise_id = ent AND user_id = iv_test.id('ger');
  PERFORM iv_test.verifier((SELECT statut_travail FROM core.membres WHERE entreprise_id = ent AND user_id = iv_test.id('ger')) = 'famille', 'statut famille accepté');
  UPDATE core.membres SET statut_travail = 'externe' WHERE entreprise_id = ent AND user_id = iv_test.id('ger');
  PERFORM iv_test.verifier((SELECT statut_travail FROM core.membres WHERE entreprise_id = ent AND user_id = iv_test.id('ger')) = 'externe', 'statut externe (prestataire) accepté');
END $$;

DO $$ BEGIN RAISE NOTICE 'INVITATIONS_POSTES_OK'; END $$;
