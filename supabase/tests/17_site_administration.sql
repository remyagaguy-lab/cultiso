-- Administration : ce que voient l'admin, la rédaction, un client et un visiteur. Chaque refus attendu est vérifié.
INSERT INTO auth.users (id, email) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'admin-17@example.test'), ('a1000000-0000-4000-8000-000000000002', 'redac-17@example.test'), ('a1000000-0000-4000-8000-000000000003', 'client-17@example.test');
INSERT INTO site.equipe VALUES ('a1000000-0000-4000-8000-000000000001', 'admin', 'Admin 17'), ('a1000000-0000-4000-8000-000000000002', 'redaction', 'Redac 17');
INSERT INTO org.entreprises (id, nom, statut) VALUES ('e1000000-0000-4000-8000-000000000001', 'Ferme 17_%', 'active');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('e1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000003', 'proprietaire') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION pg_temp.refuse17(q TEXT, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE n INTEGER;
BEGIN
  BEGIN EXECUTE q; GET DIAGNOSTICS n = ROW_COUNT; EXCEPTION WHEN OTHERS THEN RETURN; END;
  IF n > 0 THEN RAISE EXCEPTION 'Aurait dû être refusé : %', quoi; END IF;
END $$;
CREATE OR REPLACE FUNCTION pg_temp.verifie17(ok BOOLEAN, quoi TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'Échec : %', quoi; END IF; END $$;

-- La rédaction ne touche ni aux comptes ni aux réglages
SET ROLE authenticated;
SET request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000002';
SELECT pg_temp.verifie17((SELECT count(*) = 0 FROM site.journal), 'la rédaction ne lit pas le journal');
SELECT pg_temp.refuse17($$SELECT site.admin_chiffres()$$, 'chiffres par la rédaction');
SELECT pg_temp.refuse17($$SELECT * FROM site.admin_comptes()$$, 'comptes par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.admin_compte('a1000000-0000-4000-8000-000000000003')$$, 'fiche par la rédaction');
SELECT pg_temp.refuse17($$SELECT * FROM site.admin_entreprises()$$, 'entreprises par la rédaction');
SELECT pg_temp.refuse17($$SELECT * FROM site.admin_expertises()$$, 'expertises par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.admin_crediter('e1000000-0000-4000-8000-000000000001', 10, 'essai')$$, 'crédits par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.admin_suspendre('a1000000-0000-4000-8000-000000000003', true)$$, 'suspension par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.admin_regler_drapeau('marche.prix', false)$$, 'drapeau par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.admin_regler_parametre('quota_projets_gratuits', 9)$$, 'réglage par la rédaction');
SELECT pg_temp.refuse17($$SELECT site.noter('faux', 'faux', 'faux')$$, 'écrire au journal');

-- Un client et un visiteur non plus
SET request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000003';
SELECT pg_temp.refuse17($$SELECT * FROM site.admin_comptes()$$, 'comptes par un client');
RESET ROLE; SET ROLE anon; SET request.jwt.claim.sub = '';
SELECT pg_temp.refuse17($$SELECT site.admin_chiffres()$$, 'chiffres par un visiteur');
RESET ROLE; SET ROLE authenticated;

-- L'admin
SET request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000001';
SELECT pg_temp.verifie17((site.admin_chiffres() ->> 'comptes')::INT >= 3 AND jsonb_array_length(site.admin_chiffres() -> 'par_semaine') = 12, 'chiffres');
SELECT pg_temp.verifie17((SELECT count(*) = 1 AND max(total) = 1 FROM site.admin_comptes('CLIENT-17')), 'recherche de compte');
SELECT pg_temp.verifie17((SELECT count(*) = 0 FROM site.admin_comptes('client%17')), 'les jokers sont cherchés tels quels');
SELECT pg_temp.verifie17((SELECT count(*) = 1 FROM site.admin_entreprises('17_%')), 'recherche avec caractères spéciaux');
SELECT pg_temp.verifie17(site.admin_compte('a1000000-0000-4000-8000-000000000003') #>> '{entreprises,0,nom}' = 'Ferme 17_%', 'fiche complète');
SELECT pg_temp.verifie17((SELECT count(*) >= 0 FROM site.admin_expertises()), 'expertises');
SELECT pg_temp.verifie17(site.admin_crediter('e1000000-0000-4000-8000-000000000001', 25, 'geste') >= 25, 'crédits offerts');
SELECT pg_temp.refuse17($$SELECT site.admin_crediter('e1000000-0000-4000-8000-000000000001', -5, 'essai')$$, 'montant négatif');
SELECT pg_temp.refuse17($$SELECT site.admin_crediter('e1000000-0000-4000-8000-000000000001', 5, ' ')$$, 'sans raison');
SELECT pg_temp.refuse17($$SELECT site.admin_suspendre('a1000000-0000-4000-8000-000000000001', true)$$, 'se suspendre soi-même');
SELECT pg_temp.refuse17($$SELECT site.admin_suspendre('a1000000-0000-4000-8000-000000000002', true)$$, 'suspendre un membre de l''équipe');
SELECT site.admin_suspendre('a1000000-0000-4000-8000-000000000003', true);
SELECT pg_temp.verifie17((SELECT suspendu FROM site.admin_comptes('client-17')), 'compte suspendu');
SELECT site.admin_suspendre('a1000000-0000-4000-8000-000000000003', false);
SELECT site.admin_regler_drapeau('marche.annuaire', true);
SELECT site.admin_regler_parametre('quota_projets_gratuits', 2);
SELECT pg_temp.refuse17($$SELECT site.admin_regler_parametre('quota_projets_gratuits', -1)$$, 'valeur négative');
SELECT pg_temp.refuse17($$SELECT site.admin_regler_drapeau('inconnu', true)$$, 'drapeau inconnu');
SELECT pg_temp.verifie17((SELECT count(DISTINCT action) >= 4 FROM site.journal), 'chaque geste est au journal');
SELECT pg_temp.refuse17($$DELETE FROM site.journal$$, 'effacer le journal');
SELECT pg_temp.refuse17($$UPDATE site.journal SET detail = 'autre'$$, 'réécrire le journal');
RESET ROLE;
