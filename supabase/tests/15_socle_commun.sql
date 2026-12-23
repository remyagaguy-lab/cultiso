-- Scénario de la Phase 2 « socle commun » (migration socle_commun).
-- Acteurs : S (propriétaire), F (financeur invité en Observateur), T (tiers étranger).
-- Chaque bloc lève une exception si la règle n'est pas tenue.
\set ON_ERROR_STOP on
\set S '''99999999-0000-0000-0000-000000000001'''
\set F '''99999999-0000-0000-0000-000000000002'''
\set T '''99999999-0000-0000-0000-000000000003'''

INSERT INTO auth.users (id, email) VALUES
  ('99999999-0000-0000-0000-000000000001', 'socle2.s@test.local'), ('99999999-0000-0000-0000-000000000002', 'socle2.f@test.local'), ('99999999-0000-0000-0000-000000000003', 'socle2.t@test.local');

SET role authenticated;
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000001', false) \g /dev/null

-- 1. Profil personnel : S lit et écrit le sien, choisit ses intentions, allume « acheter ».
INSERT INTO compte.profils (user_id, nom, intentions) VALUES ('99999999-0000-0000-0000-000000000001', 'Socle Deux', ARRAY['I2', 'I3']);
INSERT INTO compte.modules_personnels (user_id, module) VALUES ('99999999-0000-0000-0000-000000000001', 'acheter');
DO $$ BEGIN
  IF (SELECT count(*) FROM compte.profils) <> 1 THEN RAISE EXCEPTION 'ÉCHEC P1 : profil personnel illisible'; END IF;
  IF (SELECT count(*) FROM compte.modules_personnels) <> 1 THEN RAISE EXCEPTION 'ÉCHEC P2 : module « acheter » absent'; END IF;
END $$;
DO $$ BEGIN
  BEGIN
    INSERT INTO compte.profils (user_id, intentions) VALUES (gen_random_uuid(), ARRAY['I1']);
    RAISE EXCEPTION 'ÉCHEC P3 : un profil a pu être créé pour quelqu''un d''autre';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
DO $$ BEGIN
  BEGIN
    INSERT INTO compte.modules_personnels (user_id, module) VALUES ('99999999-0000-0000-0000-000000000002', 'cuisine');
    RAISE EXCEPTION 'ÉCHEC P4 : un module personnel a pu être allumé pour quelqu''un d''autre';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 2. Famille : un compte ne crée que des entreprises, pas une organisation Partenaire.
INSERT INTO org.entreprises (id, nom, famille) VALUES ('a1000000-0000-0000-0000-000000000001', 'Ferme S2', 'entreprise');
DO $$ BEGIN
  BEGIN
    INSERT INTO org.entreprises (nom, famille) VALUES ('Partenaire indu', 'partenaire');
    RAISE EXCEPTION 'ÉCHEC F1 : un compte a pu créer une organisation Partenaire';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 3. Filière : elle naît « en projet », en cours par défaut sinon ; elle passe en cours par lancer_filiere.
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libre, libelle, etat)
VALUES ('a2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'vegetal', true, 'Piment (projet)', 'en_projet');
INSERT INTO exploitation.activites (entreprise_id, type_activite, libre, libelle)
VALUES ('a1000000-0000-0000-0000-000000000001', 'animal', true, 'Poules (en cours)');
DO $$ BEGIN
  IF (SELECT etat FROM exploitation.activites WHERE id = 'a2000000-0000-0000-0000-000000000001') <> 'en_projet' THEN
    RAISE EXCEPTION 'ÉCHEC L1 : la filière en projet n''est pas en_projet';
  END IF;
  IF (SELECT etat FROM exploitation.activites WHERE libelle = 'Poules (en cours)') <> 'en_cours' THEN
    RAISE EXCEPTION 'ÉCHEC L2 : le défaut de l''état d''une filière n''est pas en_cours';
  END IF;
END $$;

-- 4. T, étranger, ne voit ni le profil de S, ni l'entreprise, ni ses filières.
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000003', false) \g /dev/null
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM compte.profils) THEN RAISE EXCEPTION 'ÉCHEC T1 : un étranger lit un profil personnel'; END IF;
  IF EXISTS (SELECT 1 FROM org.entreprises) THEN RAISE EXCEPTION 'ÉCHEC T2 : un étranger lit une entreprise'; END IF;
  IF EXISTS (SELECT 1 FROM exploitation.activites) THEN RAISE EXCEPTION 'ÉCHEC T3 : un étranger lit une filière'; END IF;
END $$;

-- 5. S invite F comme Observateur, pour la filière en projet seulement, sur « avancement » et « plan_reference ».
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000001', false) \g /dev/null
CREATE TEMP TABLE inv_s2 AS
  SELECT * FROM partage.inviter_observateur(
    'a1000000-0000-0000-0000-000000000001', 'socle2.f@test.local',
    ARRAY['avancement', 'plan_reference'], 'a2000000-0000-0000-0000-000000000001');
DO $$ BEGIN
  IF (SELECT count(*) FROM inv_s2) <> 1 THEN RAISE EXCEPTION 'ÉCHEC O1 : l''invitation Observateur n''est pas créée'; END IF;
  IF (SELECT portees FROM org.invitations WHERE poste = 'observateur' AND etat = 'en_attente') IS NULL THEN
    RAISE EXCEPTION 'ÉCHEC O2 : les portées du partage ne sont pas portées par l''invitation';
  END IF;
END $$;

-- Un rôle non propriétaire ne peut pas inviter un Observateur.
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000003', false) \g /dev/null
DO $$ BEGIN
  BEGIN
    PERFORM * FROM partage.inviter_observateur(
      'a1000000-0000-0000-0000-000000000001', 'socle2.t@test.local', ARRAY['avancement']);
    RAISE EXCEPTION 'ÉCHEC O3 : un tiers a pu ouvrir un partage';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 6. F accepte : il devient Observateur, et le partage naît avec les portées de l'invitation.
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000002', false) \g /dev/null
SELECT org.voir_invitation((SELECT jeton FROM inv_s2)) \g /dev/null
SELECT org.accepter_invitation((SELECT jeton FROM inv_s2)) \g /dev/null
DO $$ BEGIN
  IF org.role_effectif('a1000000-0000-0000-0000-000000000001') IS DISTINCT FROM 'observateur' THEN
    RAISE EXCEPTION 'ÉCHEC O4 : l''invité n''est pas devenu Observateur';
  END IF;
  IF (SELECT count(*) FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND retire_le IS NULL) <> 1 THEN
    RAISE EXCEPTION 'ÉCHEC O5 : le partage n''est pas créé à l''acceptation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND 'avancement' = ANY (portees)) THEN
    RAISE EXCEPTION 'ÉCHEC O6 : les portées du partage sont perdues';
  END IF;
END $$;

-- F, Observateur : il lit la filière partagée (avancement), pas les autres.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM exploitation.activites WHERE id = 'a2000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'ÉCHEC O7 : l''Observateur ne lit pas la filière partagée';
  END IF;
  IF EXISTS (SELECT 1 FROM exploitation.activites WHERE libelle = 'Poules (en cours)') THEN
    RAISE EXCEPTION 'ÉCHEC O8 : l''Observateur lit une filière qui ne lui est pas partagée';
  END IF;
END $$;

-- F ne peut rien écrire : ni une filière, ni lancer une filière.
DO $$ BEGIN
  BEGIN
    INSERT INTO exploitation.activites (entreprise_id, type_activite, libre, libelle)
    VALUES ('a1000000-0000-0000-0000-000000000001', 'vegetal', true, 'Écrite par F');
    RAISE EXCEPTION 'ÉCHEC O9 : l''Observateur a écrit une filière';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM exploitation.lancer_filiere('a2000000-0000-0000-0000-000000000001');
    RAISE EXCEPTION 'ÉCHEC O10 : l''Observateur a lancé une filière';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 7. Journal des consultations : F note une lecture couverte, pas une portée non partagée.
DO $$ BEGIN
  PERFORM partage.noter_consultation(
    (SELECT id FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND retire_le IS NULL), 'avancement');
  PERFORM partage.noter_consultation(
    (SELECT id FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND retire_le IS NULL), 'plan_reference');
  BEGIN
    PERFORM partage.noter_consultation(
      (SELECT id FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND retire_le IS NULL), 'alertes');
    RAISE EXCEPTION 'ÉCHEC C1 : une consultation hors portée a été journalisée';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
DO $$ BEGIN
  IF (SELECT count(*) FROM partage.consultations WHERE user_id = '99999999-0000-0000-0000-000000000002') <> 2 THEN
    RAISE EXCEPTION 'ÉCHEC C2 : le journal des consultations ne contient pas les deux lectures';
  END IF;
END $$;

-- 8. S retire le partage : F perd la lecture tout de suite ; S garde le journal.
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000001', false) \g /dev/null
DO $$ BEGIN
  IF (SELECT count(*) FROM partage.consultations WHERE entreprise_id = 'a1000000-0000-0000-0000-000000000001') <> 2 THEN
    RAISE EXCEPTION 'ÉCHEC C3 : le propriétaire ne lit pas le journal des consultations';
  END IF;
  PERFORM partage.retirer((SELECT id FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' AND retire_le IS NULL));
END $$;
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000002', false) \g /dev/null
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM partage.autorisations WHERE retire_le IS NULL) THEN
    RAISE EXCEPTION 'ÉCHEC C4 : le partage retiré reste actif';
  END IF;
  IF EXISTS (SELECT 1 FROM exploitation.activites) THEN
    RAISE EXCEPTION 'ÉCHEC C5 : l''Observateur lit encore la filière après le retrait';
  END IF;
  BEGIN
    PERFORM partage.noter_consultation(
      (SELECT id FROM partage.autorisations WHERE beneficiaire_id = '99999999-0000-0000-0000-000000000002' LIMIT 1), 'avancement');
    RAISE EXCEPTION 'ÉCHEC C6 : une consultation a été journalisée après le retrait';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 9. S lance sa filière en projet ; T ne le peut pas.
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000001', false) \g /dev/null
SELECT exploitation.lancer_filiere('a2000000-0000-0000-0000-000000000001') \g /dev/null
DO $$ BEGIN
  IF (SELECT etat FROM exploitation.activites WHERE id = 'a2000000-0000-0000-0000-000000000001') <> 'en_cours' THEN
    RAISE EXCEPTION 'ÉCHEC L3 : lancer_filiere n''a pas mis la filière en cours';
  END IF;
END $$;
SELECT set_config('request.jwt.claim.sub', '99999999-0000-0000-0000-000000000003', false) \g /dev/null
DO $$ BEGIN
  BEGIN
    PERFORM exploitation.lancer_filiere('a2000000-0000-0000-0000-000000000001');
    RAISE EXCEPTION 'ÉCHEC L4 : un tiers a lancé la filière de S';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 10. Fin : on revient en clé de service pour laisser 20_reprise dans son état attendu.
SELECT set_config('request.jwt.claim.sub', '', false) \g /dev/null
RESET role;
DELETE FROM org.entreprises WHERE id = 'a1000000-0000-0000-0000-000000000001';
DELETE FROM compte.profils WHERE user_id = '99999999-0000-0000-0000-000000000001';
