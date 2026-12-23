-- Équipe du site : qui entre, qui voit les demandes de démo. Chaque refus attendu est vérifié.
-- Le contenu du site est testé dans src/lib/site/base/executer.test.ts (Cloudflare D1).
INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'admin-site@example.test'),
  ('a0000000-0000-4000-8000-000000000002', 'redac-site@example.test'),
  ('a0000000-0000-4000-8000-000000000003', 'client-site@example.test');
INSERT INTO site.equipe VALUES ('a0000000-0000-4000-8000-000000000001', 'admin', 'Admin'), ('a0000000-0000-4000-8000-000000000002', 'redaction', 'Redac');

CREATE FUNCTION pg_temp.refuse(q TEXT, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE n INTEGER;
BEGIN
  BEGIN EXECUTE q; GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN RETURN; END;
  IF n > 0 THEN RAISE EXCEPTION 'Aurait dû être refusé : %', quoi; END IF;
END $$;
CREATE FUNCTION pg_temp.verifie(ok BOOLEAN, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'Échec : %', quoi; END IF; END $$;

-- La rédaction a un rôle, mais ne touche pas à l'équipe
SET ROLE authenticated;
SET request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000002';
SELECT pg_temp.verifie(site.role_courant() = 'redaction' AND site.est_equipe() AND NOT site.est_admin(), 'rôle de la rédaction');
SELECT pg_temp.refuse($$UPDATE site.equipe SET role = 'admin'$$, 'la rédaction se nomme admin');
SELECT pg_temp.refuse($$SELECT site.ajouter_membre('client-site@example.test', 'Client', 'admin')$$, 'la rédaction ajoute un membre');
SELECT pg_temp.verifie((SELECT count(*) = 0 FROM site.journal), 'la rédaction ne lit pas le journal');
SELECT pg_temp.refuse($$SELECT site.noter('faux', 'faux', 'faux')$$, 'écrire au journal');

-- Un compte ordinaire n'a aucun rôle
SET request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000003';
SELECT pg_temp.verifie(site.role_courant() IS NULL, 'compte ordinaire : aucun rôle');
SELECT pg_temp.verifie((SELECT count(*) = 0 FROM site.equipe), 'compte ordinaire : équipe cachée');
SELECT pg_temp.verifie((SELECT count(*) = 0 FROM compte.demandes_demo), 'compte ordinaire : demandes cachées');
SELECT pg_temp.refuse($$INSERT INTO site.equipe VALUES (auth.uid(), 'admin', 'Pirate')$$, 'compte ordinaire entre dans l''équipe');
RESET ROLE; RESET request.jwt.claim.sub;

SET ROLE anon;
SELECT pg_temp.refuse($$SELECT site.role_courant()$$, 'visiteur demande un rôle');
INSERT INTO compte.demandes_demo (nom, contact) VALUES ('Visiteur', 'visiteur@example.test');
RESET ROLE;

-- L'admin suit les demandes et gère l'équipe
SET ROLE authenticated;
SET request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000001';
UPDATE compte.demandes_demo SET statut = 'planifiee', note_interne = 'Mardi' WHERE contact = 'visiteur@example.test';
SELECT pg_temp.verifie((SELECT count(*) = 1 FROM compte.demandes_demo WHERE statut = 'planifiee' AND contact = 'visiteur@example.test'), 'demande suivie');
SELECT pg_temp.refuse($$UPDATE compte.demandes_demo SET contact = 'autre'$$, 'réécrire une demande');
SELECT site.ajouter_membre('CLIENT-site@example.test ', 'Client', 'redaction');
SELECT pg_temp.verifie((SELECT count(*) = 3 FROM site.equipe), 'membre ajouté par son adresse');
SELECT pg_temp.refuse($$SELECT site.ajouter_membre('inconnu@example.test', 'Inconnu', 'redaction')$$, 'adresse sans compte');
SELECT pg_temp.refuse($$DELETE FROM site.equipe WHERE user_id = auth.uid()$$, 'l''admin se retire lui-même');
SELECT pg_temp.verifie((SELECT count(*) >= 2 FROM site.journal WHERE par = auth.uid()), 'gestes au journal');
SELECT pg_temp.refuse($$DELETE FROM site.journal$$, 'effacer le journal');
SELECT pg_temp.refuse($$SELECT site.ajouter_membre('client-site@example.test', 'Client', 'admin')$$, 'un admin nomme un admin');
SELECT pg_temp.refuse($$UPDATE site.equipe SET role = 'admin' WHERE role = 'redaction'$$, 'un admin promeut la rédaction');

-- Le super admin : seul à nommer et retirer un admin, et intouchable depuis l'application
RESET ROLE; RESET request.jwt.claim.sub;
INSERT INTO auth.users (id, email) VALUES ('a0000000-0000-4000-8000-000000000004', 'super-site@example.test');
INSERT INTO site.equipe VALUES ('a0000000-0000-4000-8000-000000000004', 'super_admin', 'Super');
SET ROLE authenticated;
SET request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000001';
SELECT pg_temp.refuse($$DELETE FROM site.equipe WHERE role = 'super_admin'$$, 'un admin retire le super admin');
SELECT pg_temp.refuse($$UPDATE site.equipe SET role = 'redaction' WHERE role = 'super_admin'$$, 'un admin rabaisse le super admin');
SELECT pg_temp.refuse($$SELECT site.ajouter_membre('super-site@example.test', 'Super', 'redaction')$$, 'un admin rabaisse le super admin par ajout');
SET request.jwt.claim.sub = 'a0000000-0000-4000-8000-000000000004';
SELECT pg_temp.verifie(site.role_courant() = 'super_admin' AND site.est_admin() AND site.est_super_admin(), 'droits du super admin');
SELECT pg_temp.refuse($$SELECT site.ajouter_membre('client-site@example.test', 'Client', 'super_admin')$$, 'super admin donné depuis l''application');
SELECT pg_temp.refuse($$DELETE FROM site.equipe WHERE user_id = auth.uid()$$, 'le super admin se retire lui-même');
SELECT site.ajouter_membre('client-site@example.test', 'Client', 'admin');
SELECT pg_temp.verifie((SELECT role = 'admin' FROM site.equipe WHERE nom = 'Client'), 'admin nommé par le super admin');
DELETE FROM site.equipe WHERE nom = 'Client';
SELECT pg_temp.verifie((SELECT count(*) = 0 FROM site.equipe WHERE nom = 'Client'), 'admin retiré par le super admin');
RESET ROLE; RESET request.jwt.claim.sub;
