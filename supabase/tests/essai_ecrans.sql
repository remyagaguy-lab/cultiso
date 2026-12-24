-- Jeu fictif pour essayer les écrans du Marché dans une base isolée (scripts/socle/essai-ecrans.mjs). Jamais dans une vraie base.
\set ON_ERROR_STOP on
-- PostgREST récent pose les informations du compte en JSON.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$ SELECT (NULLIF(current_setting('request.jwt.claims', true), '')::JSONB ->> 'sub')::UUID $$;
INSERT INTO auth.users (id, email) SELECT ('e0000000-0000-0000-0000-' || lpad(n::TEXT, 12, '0'))::UUID, nom || '@essai.test' FROM (VALUES (1, 'vendeur'), (2, 'restaurant'), (3, 'menage'), (4, 'societe'), (5, 'livreur'), (6, 'coop'), (7, 'banque'), (8, 'ong'), (9, 'expert'), (10, 'admin'), (11, 'travailleur'), (12, 'froid')) x(n, nom);
INSERT INTO compte.profils (user_id, nom) SELECT id, initcap(split_part(email, '@', 1)) || ' Essai' FROM auth.users ON CONFLICT DO NOTHING;
UPDATE compte.profils SET configuration_le = now();
INSERT INTO ref.produits (code, nom, categorie, unite_defaut) VALUES ('essai_tomate', 'Tomate (essai)', 'produit_vegetal', 'kg'), ('essai_oeuf', 'Œufs (essai)', 'produit_animal', 'plateau_30');
INSERT INTO org.entreprises (id, nom, statut, ville) VALUES ('e1000000-0000-0000-0000-000000000001', 'Ferme Essai', 'active', 'Tsévié'), ('e1000000-0000-0000-0000-000000000002', 'Restaurant Essai', 'active', 'Lomé'), ('e1000000-0000-0000-0000-000000000003', 'Courses Essai', 'active', 'Lomé');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'proprietaire'), ('e1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'proprietaire'),
  ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000004', 'proprietaire'), ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005', 'ouvrier');
INSERT INTO exploitation.sites (id, entreprise_id, nom, type_site, position, ville) VALUES ('e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'Champ du bas', 'parcelle', 'POINT(1.21 6.42)', 'Tsévié');
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libre, libelle) VALUES ('e3000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'vegetal', true, 'Tomate'),
  ('e3000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000002', 'transformation', true, 'Cuisine'), ('e3000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000003', 'transformation', true, 'Livraison');
INSERT INTO exploitation.cycles (id, entreprise_id, activite_id, nom, statut, debut) VALUES ('e4000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000001', 'Campagne 1', 'en_cours', current_date - 60);
INSERT INTO livraison.societes (entreprise_id, statut, tarif_base, tarif_km) VALUES ('e1000000-0000-0000-0000-000000000003', 'active', 300, 100);
INSERT INTO livraison.zones (entreprise_id, nom, centre, rayon_km) VALUES ('e1000000-0000-0000-0000-000000000003', 'Maritime', 'POINT(1.21 6.30)', 60);
INSERT INTO livraison.vehicules (id, entreprise_id, type, immatriculation, charge_max_kg) VALUES ('e5000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000003', 'tricycle', 'ESSAI-01', 300);
INSERT INTO livraison.livreurs (entreprise_id, user_id, nom, vehicule_id, peut_encaisser, verifie_societe_le, verifie_cultiso_le) VALUES ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005', 'Livreur Essai', 'e5000000-0000-0000-0000-000000000001', true, now(), now());
INSERT INTO socle.drapeaux (cle, actif) VALUES ('marche.acheter', true), ('marche.vendre', true), ('marche.livraison', true) ON CONFLICT (cle) DO UPDATE SET actif = true;
UPDATE socle.parametres SET valeur = '900' WHERE cle = 'livraison_reponse_secondes';
-- La vérification de Cultiso est automatique ici, pour ne pas bloquer l'essai.
CREATE FUNCTION marche.essai_verifier() RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.verifiee_le := now(); RETURN NEW; END $$;
CREATE TRIGGER essai_verifier BEFORE INSERT ON marche.boutiques FOR EACH ROW EXECUTE FUNCTION marche.essai_verifier();

-- Les autres types : chacun arrive par le même chemin qu'un vrai compte (candidature, vérification, code, accord).
UPDATE socle.drapeaux SET actif = true WHERE cle ~ '^(personne|reseau|marche)\.';
INSERT INTO site.equipe (user_id, role, nom) VALUES ('e0000000-0000-0000-0000-000000000010', 'admin', 'Admin Essai');
INSERT INTO prix.marches (nom) VALUES ('Marché d''essai');
CREATE FUNCTION pg_temp.en(n INT) RETURNS VOID LANGUAGE sql AS $$ SELECT set_config('request.jwt.claims', json_build_object('sub', 'e0000000-0000-0000-0000-' || lpad(n::TEXT, 12, '0'), 'role', 'authenticated')::TEXT, false) $$;
\o /dev/null
SELECT pg_temp.en(6); SELECT org.ouvrir_entreprise('e1000000-0000-0000-0000-000000000006', 'Coopérative Essai', 'Tsévié', false, 'groupement');
SELECT pg_temp.en(12); SELECT org.ouvrir_entreprise('e1000000-0000-0000-0000-000000000012', 'Froid Essai', 'Lomé', false, 'conservation');
SELECT pg_temp.en(7); INSERT INTO reseau.candidatures (genre, nom, message) VALUES ('financeur', 'Microfinance Essai', 'Nous prêtons aux producteurs.');
SELECT pg_temp.en(8); INSERT INTO reseau.candidatures (genre, nom, message) VALUES ('programme', 'ONG Essai', 'Appui aux maraîchers.');
SELECT pg_temp.en(9); INSERT INTO reseau.candidatures (genre, nom, message, specialites) VALUES ('expert', 'Experte Essai', 'Ingénieure des travaux agricoles.', '{Agronomie}');
SELECT pg_temp.en(10); SELECT reseau.verifier('candidature', id, true) FROM reseau.candidatures;
SELECT pg_temp.en(3); INSERT INTO reseau.candidatures (genre, nom, message, specialites) VALUES ('expert', 'Ménage Essai', 'Vétérinaire à la retraite.', '{Élevage}');
\o
SELECT set_config('request.jwt.claims', '', false) = '' AS fin;
