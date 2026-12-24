-- Accès à Cultisia : le super admin n'est jamais bloqué, sa consommation est notée ; les autres comptes sont débités comme avant.
INSERT INTO auth.users (id, email) VALUES
  ('a3300000-0000-4000-8000-000000000001', 'patron-33@example.test'), ('a3300000-0000-4000-8000-000000000002', 'admin-33@example.test'), ('a3300000-0000-4000-8000-000000000003', 'client-33@example.test');
INSERT INTO site.equipe VALUES ('a3300000-0000-4000-8000-000000000001', 'super_admin', 'Patron 33'), ('a3300000-0000-4000-8000-000000000002', 'admin', 'Admin 33');
INSERT INTO org.entreprises (id, nom, statut) VALUES ('e3300000-0000-4000-8000-000000000001', 'Ferme 33', 'active');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES
  ('e3300000-0000-4000-8000-000000000001', 'a3300000-0000-4000-8000-000000000001', 'proprietaire'),
  ('e3300000-0000-4000-8000-000000000001', 'a3300000-0000-4000-8000-000000000003', 'gerant') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION pg_temp.verifie33(ok BOOLEAN, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'Échec : %', quoi; END IF; END $$;
CREATE OR REPLACE FUNCTION pg_temp.refuse33(q TEXT, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN RETURN; END;
  RAISE EXCEPTION 'Aurait dû être refusé : %', quoi;
END $$;

DO $$
DECLARE
  patron UUID := 'a3300000-0000-4000-8000-000000000001'; admin UUID := 'a3300000-0000-4000-8000-000000000002';
  client UUID := 'a3300000-0000-4000-8000-000000000003'; ferme UUID := 'e3300000-0000-4000-8000-000000000001';
  avant INTEGER; apres INTEGER;
BEGIN
  SELECT COALESCE((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ferme), 0) INTO avant;
  PERFORM pg_temp.verifie33(compte.solde(patron, ferme) = 2147483647 AND compte.solde(patron) = 2147483647, 'super admin sans limite, avec ou sans entreprise');
  PERFORM pg_temp.verifie33(compte.debiter(patron, 37000, ferme) = 2147483647, 'le débit du super admin ne rend jamais zéro');
  SELECT COALESCE((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ferme), 0) INTO apres;
  PERFORM pg_temp.verifie33(avant = apres, 'le portefeuille de l''entreprise ne bouge pas');
  PERFORM pg_temp.verifie33((SELECT count(*) = 1 AND sum(jetons) = 37000 AND bool_and(illimite) FROM compte.usages_ia WHERE user_id = patron), 'sa consommation est notée');
  PERFORM pg_temp.verifie33(compte.debiter(client, 500, ferme) = avant - 500, 'un membre ordinaire est débité comme avant');
  PERFORM pg_temp.verifie33((SELECT sum(jetons) = 500 AND NOT bool_or(illimite) FROM compte.usages_ia WHERE user_id = client), 'et mesuré aussi');
  -- Trois requêtes séparées : compte.solde est STABLE, il ne verrait pas un débit fait dans la même requête.
  PERFORM pg_temp.verifie33(compte.solde(admin) = 20000, 'un admin simple part de 20 000');
  PERFORM pg_temp.verifie33(compte.debiter(admin, 20000) = 0, 'un admin simple est débité');
  PERFORM pg_temp.verifie33(compte.solde(admin) = 0, 'un admin simple garde sa limite');
END $$;

SET ROLE authenticated;
SET request.jwt.claim.sub = 'a3300000-0000-4000-8000-000000000001';
SELECT pg_temp.verifie33((compte.mon_acces_ia() ->> 'illimite')::BOOLEAN AND (compte.mon_acces_ia() ->> 'jetons_ce_mois')::INT = 37000, 'affichage du super admin');
SELECT pg_temp.verifie33((SELECT count(*) = 1 FROM compte.usages_ia), 'il ne lit que ses propres lignes');
SELECT pg_temp.refuse33($$SELECT compte.est_illimite('a3300000-0000-4000-8000-000000000001')$$, 'demander le droit d''un autre');
SELECT pg_temp.refuse33($$INSERT INTO compte.usages_ia (user_id, jetons, motif, illimite) VALUES (auth.uid(), 1, 'faux', true)$$, 'écrire une consommation');
SET request.jwt.claim.sub = 'a3300000-0000-4000-8000-000000000003';
SELECT pg_temp.verifie33(NOT (compte.mon_acces_ia() ->> 'illimite')::BOOLEAN AND (compte.mon_acces_ia() ->> 'reponses_ce_mois')::INT = 1, 'affichage d''un membre');
RESET ROLE; SET ROLE anon; SET request.jwt.claim.sub = '';
SELECT pg_temp.refuse33($$SELECT compte.mon_acces_ia()$$, 'un visiteur');
RESET ROLE;
