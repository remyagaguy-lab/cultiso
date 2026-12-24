-- Scénario des schémas repris : invitations, crédits, conseil, conversations, terrain, prix, demande de démo.
-- Les fonctions sont appelées une fois chacune : leurs corps ne sont vérifiés qu'à l'exécution.
-- Acteurs : P (propriétaire), I (invité ouvrier), C (conseiller), X (étranger).
\set ON_ERROR_STOP on
\set P '''11111111-0000-0000-0000-000000000001'''
\set I '''22222222-0000-0000-0000-000000000002'''
\set C '''33333333-0000-0000-0000-000000000003'''
\set X '''44444444-0000-0000-0000-000000000004'''
INSERT INTO auth.users (id, email) VALUES (:P, 'p@test.local'), (:I, 'i@test.local'), (:C, 'c@test.local'), (:X, 'x@test.local');

SET role authenticated;
SELECT set_config('request.jwt.claim.sub', :P, false) \g /dev/null
INSERT INTO org.entreprises (id, nom) VALUES ('f0000000-0000-0000-0000-000000000001', 'Ferme de P');
INSERT INTO exploitation.sites (id, entreprise_id, nom, type_site) VALUES
  ('f1000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'Parcelle 1', 'parcelle');
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, speculation_code, libelle, site_principal_id) VALUES
  ('f2000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'vegetal', 'oignon', 'Oignon',
   'f1000000-0000-0000-0000-000000000001');
INSERT INTO exploitation.cycles (id, entreprise_id, activite_id, nom) VALUES
  ('f3000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'f2000000-0000-0000-0000-000000000001', 'Saison 1');
SELECT exploitation.definir_contour_site('f1000000-0000-0000-0000-000000000001',
  '{"type":"Polygon","coordinates":[[[1.2,6.2],[1.2009,6.2],[1.2009,6.2009],[1.2,6.2009],[1.2,6.2]]]}') \g /dev/null
DO $$ BEGIN
  IF exploitation.contour_site('f1000000-0000-0000-0000-000000000001') IS NULL THEN RAISE EXCEPTION 'ÉCHEC T1 : contour illisible'; END IF;
  IF NOT EXISTS (SELECT 1 FROM exploitation.cycle_sites WHERE cycle_id = 'f3000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'ÉCHEC T2 : le cycle n''est pas posé sur le site de son activité';
  END IF;
  IF (SELECT solde FROM compte.portefeuilles WHERE entreprise_id = 'f0000000-0000-0000-0000-000000000001') <> 20000 THEN
    RAISE EXCEPTION 'ÉCHEC K1 : crédits de bienvenue absents';
  END IF;
END $$;

-- Invitation : P invite I comme opérateur sur l'oignon ; I voit, accepte ; P retire le poste.
CREATE TEMP TABLE inv AS SELECT * FROM org.inviter('f0000000-0000-0000-0000-000000000001', 'operateur', 'i@test.local', NULL,
  ARRAY['f2000000-0000-0000-0000-000000000001']::uuid[]);
GRANT SELECT ON inv TO authenticated;
SELECT set_config('request.jwt.claim.sub', :I, false) \g /dev/null
SELECT * FROM org.voir_invitation((SELECT jeton FROM inv)) \g /dev/null
SELECT org.accepter_invitation((SELECT jeton FROM inv)) \g /dev/null
DO $$ BEGIN
  IF org.role_effectif('f0000000-0000-0000-0000-000000000001') IS DISTINCT FROM 'ouvrier' THEN
    RAISE EXCEPTION 'ÉCHEC I1 : l''invité n''est pas devenu ouvrier';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM exploitation.activites) THEN RAISE EXCEPTION 'ÉCHEC I2 : l''ouvrier ne voit pas son activité'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub', :P, false) \g /dev/null
SELECT org.desactiver_poste((SELECT id FROM org.postes_actifs LIMIT 1)) \g /dev/null
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM org.membres WHERE user_id = '22222222-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'ÉCHEC I3 : le poste retiré laisse un membre';
  END IF;
END $$;

-- Terrain : observation saisie, appareil et mesure par jeton.
INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le)
VALUES ('f0000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'pluie_mm', 12, now());

-- Conseil : P joint une version de son plan, le conseiller la lit, pas le reste.
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('f0000000-0000-0000-0000-000000000001', :C, 'conseiller');
INSERT INTO plan.projets (id, entreprise_id, titre) VALUES ('f4000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'Oignon 1 ha');
INSERT INTO plan.versions (id, entreprise_id, projet_id, numero) VALUES
  ('f5000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000001', 1);
INSERT INTO conseil.demandes (id, entreprise_id, conseiller_id, type_expertise, objet) VALUES
  ('f6000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', :C, 'agronomie', 'Relire le plan');
INSERT INTO conseil.pieces (demande_id, entreprise_id, nature, plan_id) VALUES
  ('f6000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'plan', 'f5000000-0000-0000-0000-000000000001');
UPDATE conseil.demandes SET statut = 'envoyee' WHERE id = 'f6000000-0000-0000-0000-000000000001';
SELECT set_config('request.jwt.claim.sub', :C, false) \g /dev/null
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM plan.versions WHERE id = 'f5000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'ÉCHEC C1 : le conseiller ne lit pas le plan joint';
  END IF;
  IF EXISTS (SELECT 1 FROM compte.portefeuilles) THEN RAISE EXCEPTION 'ÉCHEC C2 : le conseiller voit les crédits'; END IF;
END $$;

-- Conversations : privées ; partagée, elle se lit par son lien seulement.
SELECT set_config('request.jwt.claim.sub', :P, false) \g /dev/null
INSERT INTO ia.conversations (id, entreprise_id, titre, partage_id) VALUES
  ('f7000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'Oignon', 'f8000000-0000-0000-0000-000000000001');
INSERT INTO ia.messages (conversation_id, role, contenu) VALUES ('f7000000-0000-0000-0000-000000000001', 'user', 'Bonjour');
SELECT set_config('request.jwt.claim.sub', :X, false) \g /dev/null
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM ia.conversations) THEN RAISE EXCEPTION 'ÉCHEC IA1 : un étranger liste une conversation partagée'; END IF;
  IF NOT EXISTS (SELECT 1 FROM ia.lire_partage('f8000000-0000-0000-0000-000000000001')) THEN
    RAISE EXCEPTION 'ÉCHEC IA2 : le lien de partage ne se lit pas';
  END IF;
  IF EXISTS (SELECT 1 FROM terrain.observations) OR EXISTS (SELECT 1 FROM conseil.demandes) THEN
    RAISE EXCEPTION 'ÉCHEC X1 : un étranger lit le terrain ou le conseil';
  END IF;
END $$;

-- Demande de démo : un visiteur l'enregistre, ne la relit pas.
RESET role;
SET role anon;
SELECT set_config('request.jwt.claim.sub', '', false) \g /dev/null
INSERT INTO compte.demandes_demo (nom, contact) VALUES ('Visiteur', '+228 90 00 00 00');
DO $$ BEGIN
  BEGIN
    PERFORM 1 FROM compte.demandes_demo;
    RAISE EXCEPTION 'ÉCHEC D1 : un visiteur lit les demandes de démo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET role;

-- Service : débit de crédits, prix par nom, corpus (vide), mesures d'appareil.
SELECT compte.debiter(:P, 500) \g /dev/null
SELECT compte.debiter(:X, 100) \g /dev/null
DO $$
DECLARE s INT;
BEGIN
  SELECT compte.solde('11111111-0000-0000-0000-000000000001') INTO s;
  IF s <> 19500 THEN RAISE EXCEPTION 'ÉCHEC K2 : solde % au lieu de 19500', s; END IF;
  SELECT compte.solde('44444444-0000-0000-0000-000000000004') INTO s;
  IF s <> 19900 THEN RAISE EXCEPTION 'ÉCHEC K3 : solde personnel % au lieu de 19900', s; END IF;
  IF NOT EXISTS (SELECT 1 FROM prix.chercher('oeuf') UNION ALL SELECT 1 FROM prix.chercher('œuf')) THEN
    RAISE EXCEPTION 'ÉCHEC P1 : prix introuvable par nom';
  END IF;
  PERFORM * FROM prix.derniers_par_nom(ARRAY['Œuf'], current_date - 30);
  IF (SELECT count(*) FROM compte.demandes_demo WHERE contact = '+228 90 00 00 00') <> 1 THEN RAISE EXCEPTION 'ÉCHEC D2 : demande de démo non enregistrée'; END IF;
  PERFORM terrain.enregistrer_observations('f1000000-0000-0000-0000-000000000001',
    '[{"grandeur":"ndvi","valeur":0.5,"observe_le":"2026-12-01","source":"satellite","source_ref":"s2"}]');
END $$;
SELECT * FROM ia.chercher_savoir('oignon', NULL, 3) \g /dev/null

SET role authenticated;
SELECT set_config('request.jwt.claim.sub', :P, false) \g /dev/null
INSERT INTO terrain.appareils (id, entreprise_id, site_id, nom, type) VALUES
  ('f9000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Sonde', 'capteur_sol');
CREATE TEMP TABLE jeton AS SELECT terrain.creer_jeton_appareil('f9000000-0000-0000-0000-000000000001') AS j;
GRANT SELECT ON jeton TO service_role;
RESET role;
SELECT terrain.ingerer_mesures((SELECT j FROM jeton), '[{"grandeur":"humidite_sol","valeur":20}]') \g /dev/null

-- Le propriétaire supprime son entreprise : tout part avec elle.
SET role authenticated;
SELECT set_config('request.jwt.claim.sub', :P, false) \g /dev/null
DELETE FROM org.entreprises WHERE id = 'f0000000-0000-0000-0000-000000000001';
RESET role;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM terrain.observations) OR EXISTS (SELECT 1 FROM conseil.demandes) OR EXISTS (SELECT 1 FROM compte.portefeuilles
       WHERE entreprise_id = 'f0000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'ÉCHEC S1 : la suppression de l''entreprise n''est pas complète';
  END IF;
END $$;

SELECT 'SCHÉMAS REPRIS : TOUT EST VERT' AS resultat;
