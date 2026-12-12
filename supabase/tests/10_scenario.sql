-- Scénario de test du schéma socle v1. Chaque bloc échoue (RAISE) si une règle n'est pas tenue.
-- Acteurs : A (porteur de projet), B (autre compte), O (ouvrier invité par A), D (compte démo, propriétaire de la démo).
\set ON_ERROR_STOP on
\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''bbbbbbbb-0000-0000-0000-000000000002'''
\set O '''cccccccc-0000-0000-0000-000000000003'''
\set D '''dddddddd-0000-0000-0000-000000000004'''

-- 0. Données du référentiel et de la démo (clé de service : pas de rôle authenticated).
INSERT INTO auth.users (id, email) VALUES (:A, 'a@test.local'), (:B, 'b@test.local'), (:O, 'o@test.local'), (:D, 'demo@test.local');
INSERT INTO ref.speculations (code, nom, secteur, unite_echelle) VALUES
  ('mais', 'Maïs', 'vegetal', 'ha'), ('poule_pondeuse', 'Poules pondeuses', 'animal', 'poule')
ON CONFLICT (code) DO NOTHING;
INSERT INTO ref.produits (code, nom, categorie, unite_defaut) VALUES
  ('mais_grain', 'Maïs grain', 'produit_vegetal', 'kg'),
  ('oeuf', 'Œuf', 'produit_animal', 'unite'),
  ('provende_ponte', 'Provende ponte', 'intrant', 'kg'),
  ('manioc_frais', 'Manioc frais', 'produit_vegetal', 'kg'),
  ('gari', 'Gari', 'produit_transforme', 'kg');
INSERT INTO ref.recettes (code, nom) VALUES ('gari_standard', 'Gari à partir de manioc frais');
INSERT INTO ref.recette_lignes (recette_id, role, produit_id, quantite, unite)
SELECT r.id, x.role, p.id, x.q, 'kg' FROM ref.recettes r,
  (VALUES ('entree', 'manioc_frais', 100), ('sortie', 'gari', 25)) AS x(role, code, q)
  JOIN ref.produits p ON p.code = x.code WHERE r.code = 'gari_standard';
INSERT INTO prix.marches (nom, ville) VALUES ('Grand marché de Lomé', 'Lomé');
INSERT INTO prix.releves (produit_id, marche_id, prix, unite, date_releve, statut, contributeur)
SELECT p.id, m.id, 2500, 'plateau_30', current_date, 'valide', NULL FROM ref.produits p, prix.marches m WHERE p.code = 'oeuf';

INSERT INTO org.entreprises (id, nom, statut) VALUES ('dddddddd-0000-0000-0000-00000000000d', 'Domaine de Kloto', 'demo');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('dddddddd-0000-0000-0000-00000000000d', :D, 'proprietaire');
INSERT INTO exploitation.activites (entreprise_id, type_activite, speculation_code, libelle)
VALUES ('dddddddd-0000-0000-0000-00000000000d', 'animal', 'poule_pondeuse', 'Pondeuses');

-- 1. A crée son entreprise et en devient propriétaire.
SET role authenticated;
SELECT set_config('request.jwt.claim.sub', :A, false);
INSERT INTO org.entreprises (id, nom) VALUES ('eeeeeeee-0000-0000-0000-00000000000a', 'Ferme de A') RETURNING id;
DO $$ BEGIN
  IF org.role_effectif('eeeeeeee-0000-0000-0000-00000000000a') IS DISTINCT FROM 'proprietaire' THEN
    RAISE EXCEPTION 'ÉCHEC 1 : le créateur doit être propriétaire';
  END IF;
END $$;

-- 2. A ne peut pas créer une démo.
DO $$ BEGIN
  BEGIN
    INSERT INTO org.entreprises (nom, statut) VALUES ('Fausse démo', 'demo');
    RAISE EXCEPTION 'ÉCHEC 2 : un compte a pu créer une démo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 2b. A ne peut pas transformer son entreprise en démo (elle échapperait au quota).
DO $$ BEGIN
  BEGIN
    UPDATE org.entreprises SET statut = 'demo' WHERE id = 'eeeeeeee-0000-0000-0000-00000000000a';
    RAISE EXCEPTION 'ÉCHEC 2b : un compte a transformé son entreprise en démo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 3. Lieux avec contour : la surface se calcule (environ 1 ha).
INSERT INTO exploitation.sites (id, entreprise_id, nom, type_site) VALUES
  ('51000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'Ferme', 'ferme');
INSERT INTO exploitation.sites (id, entreprise_id, parent_id, nom, type_site, contour) VALUES
  ('51000000-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-00000000000a', '51000000-0000-0000-0000-000000000001',
   'Parcelle B2', 'parcelle',
   extensions.ST_GeogFromText('MULTIPOLYGON(((1.2 6.2, 1.2009 6.2, 1.2009 6.2009, 1.2 6.2009, 1.2 6.2)))'));
DO $$
DECLARE s NUMERIC;
BEGIN
  SELECT surface_ha INTO s FROM exploitation.sites WHERE id = '51000000-0000-0000-0000-000000000002';
  IF s IS NULL OR s < 0.9 OR s > 1.1 THEN RAISE EXCEPTION 'ÉCHEC 3 : surface calculée % ha', s; END IF;
END $$;

-- 4. Trois types d'activité dans la même entreprise, un cycle sur la parcelle.
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, speculation_code, libelle) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'vegetal', 'mais', 'Maïs'),
  ('a1000000-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-00000000000a', 'animal', 'poule_pondeuse', 'Pondeuses');
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, recette_id, libelle)
SELECT 'a1000000-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-00000000000a', 'transformation', id, 'Gari'
FROM ref.recettes WHERE code = 'gari_standard';
INSERT INTO exploitation.cycles (id, entreprise_id, activite_id, nom, statut, debut) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'a1000000-0000-0000-0000-000000000001',
   'Campagne 2027', 'en_cours', current_date);
INSERT INTO exploitation.cycle_sites (cycle_id, site_id, entreprise_id) VALUES
  ('c1000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-00000000000a');

-- 5. Simulation : la première passe, la deuxième est refusée (une seule simulation gratuite).
INSERT INTO plan.projets (id, entreprise_id, titre) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'Pondeuses 1 000 sujets');
DO $$ BEGIN
  BEGIN
    INSERT INTO plan.projets (entreprise_id, titre) VALUES ('eeeeeeee-0000-0000-0000-00000000000a', 'Deuxième');
    RAISE EXCEPTION 'ÉCHEC 5 : le quota d''une simulation gratuite n''a pas joué';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'QUOTA_SIMULATIONS%' THEN RAISE; END IF;
  END;
  -- 5b. Ni en la déclarant sans créateur, ni en effaçant le créateur de la première.
  UPDATE plan.projets SET cree_par = NULL WHERE id = 'b1000000-0000-0000-0000-000000000001';
  BEGIN
    INSERT INTO plan.projets (entreprise_id, titre, cree_par) VALUES ('eeeeeeee-0000-0000-0000-00000000000a', 'Deuxième', NULL);
    RAISE EXCEPTION 'ÉCHEC 5b : le quota se contourne par le champ créateur';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'QUOTA_SIMULATIONS%' THEN RAISE; END IF;
  END;
END $$;

-- 6. Dossier : version, hypothèse, activité simulée, ligne ; puis référence figée et modification refusée.
INSERT INTO plan.versions (id, entreprise_id, projet_id, numero) VALUES
  ('b2000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000001', 1);
INSERT INTO plan.hypotheses (entreprise_id, version_id, temps, cle, valeur, unite, origine) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000001', 1, 'taille.effectif', '1000', 'tete', 'saisie');
INSERT INTO plan.activites (id, entreprise_id, version_id, type_activite, speculation_code, libelle, taille, unite) VALUES
  ('b3000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000001',
   'animal', 'poule_pondeuse', 'Pondeuses', 1000, 'tete');
INSERT INTO plan.lignes (entreprise_id, version_id, activite_id, sens, type, libelle, quantite, prix_unitaire, origine) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000001', 'b3000000-0000-0000-0000-000000000001',
   'charge', 'aliment', 'Provende ponte', 40000, 300, 'reference');
INSERT INTO plan.references (entreprise_id, projet_id, version_id) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001');
DO $$ BEGIN
  BEGIN
    UPDATE plan.lignes SET prix_unitaire = 1 WHERE version_id = 'b2000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'ÉCHEC 6 : une ligne de version figée a été modifiée';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'VERSION_FIGEE%' THEN RAISE; END IF;
  END;
  IF (SELECT statut FROM plan.projets WHERE id = 'b1000000-0000-0000-0000-000000000001') <> 'reference' THEN
    RAISE EXCEPTION 'ÉCHEC 6b : le projet devrait être en statut référence';
  END IF;
END $$;

-- 6b. Le budget d'un cycle suivi est un projet « suivi » : créé par la fonction, hors quota, relié au cycle (migration 0015).
DO $$
DECLARE r JSONB;
BEGIN
  -- A a déjà sa simulation gratuite (section 5) : le suivi passe quand même.
  r := plan.creer_suivi('c1000000-0000-0000-0000-000000000001', '[
    {"sens":"charge","type":"intrants","libelle":"Semences","unite":"kg","quantite":25,"prix_unitaire":900,"origine":"reference","ajustements":{"cle":"semences"},"ordre":0},
    {"sens":"revenu","type":"principal","libelle":"Maïs grain","unite":"kg","quantite":2000,"prix_unitaire":200,"pertes":0.05,"origine":"estimation","ajustements":{"cle":"vente"},"ordre":1}]'::JSONB);
  IF (SELECT reference_id FROM exploitation.cycles WHERE id = 'c1000000-0000-0000-0000-000000000001') IS DISTINCT FROM (r ->> 'reference_id')::UUID THEN
    RAISE EXCEPTION 'ÉCHEC 6b : le cycle n''est pas relié à sa référence';
  END IF;
  IF jsonb_array_length(r -> 'lignes') <> 2 OR (r -> 'lignes' -> 0 ->> 'cle') <> 'semences' THEN RAISE EXCEPTION 'ÉCHEC 6b : lignes renvoyées'; END IF;
  IF (SELECT count(*) FROM plan.projets WHERE nature = 'suivi' AND statut = 'lance') <> 1 THEN RAISE EXCEPTION 'ÉCHEC 6b : projet de suivi absent ou mal figé'; END IF;
  IF plan.projets_comptes('aaaaaaaa-0000-0000-0000-000000000001') <> 1 THEN RAISE EXCEPTION 'ÉCHEC 6b : le suivi a consommé le quota'; END IF;
  -- Un cycle n'a qu'un budget.
  BEGIN
    PERFORM plan.creer_suivi('c1000000-0000-0000-0000-000000000001', '[{"sens":"charge","libelle":"X","quantite":1,"prix_unitaire":1}]'::JSONB);
    RAISE EXCEPTION 'ÉCHEC 6b : deuxième budget accepté';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'SUIVI_DEJA_BUDGETE%' THEN RAISE; END IF;
  END;
  -- Pas d'insertion directe « suivi » : ce serait un moyen d'échapper au quota.
  BEGIN
    INSERT INTO plan.projets (entreprise_id, titre, nature) VALUES ('eeeeeeee-0000-0000-0000-00000000000a', 'Faux suivi', 'suivi');
    RAISE EXCEPTION 'ÉCHEC 6b : un projet de suivi a été créé hors de la fonction';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'SUIVI_RESERVE%' THEN RAISE; END IF;
  END;
  -- Ni changer la nature d'une simulation.
  UPDATE plan.projets SET nature = 'suivi' WHERE id = 'b1000000-0000-0000-0000-000000000001';
  IF (SELECT nature FROM plan.projets WHERE id = 'b1000000-0000-0000-0000-000000000001') <> 'simulation' THEN
    RAISE EXCEPTION 'ÉCHEC 6b : la nature d''une simulation a changé';
  END IF;
END $$;
-- B, qui ne gère pas l'entreprise de A, ne peut pas lui écrire un budget.
SELECT set_config('request.jwt.claim.sub', :B, false);
DO $$ BEGIN
  BEGIN
    PERFORM plan.creer_suivi('c1000000-0000-0000-0000-000000000001', '[{"sens":"charge","libelle":"X","quantite":1,"prix_unitaire":1}]'::JSONB);
    RAISE EXCEPTION 'ÉCHEC 6c : un autre compte a écrit un budget';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE 'SUIVI_DROIT%' THEN RAISE; END IF;
  END;
END $$;
SELECT set_config('request.jwt.claim.sub', :A, false);

-- 7. Flux de matière : récolte de maïs (entrée), vente d'œufs avec encaissement, transformation manioc -> gari.
INSERT INTO ops.comptes (id, entreprise_id, nom, type_compte, solde_initial) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'Caisse', 'caisse', 100000);
INSERT INTO ops.tiers (id, entreprise_id, type_tiers, nom) VALUES
  ('71000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'client', 'Maman Afi');

INSERT INTO ops.operations (id, entreprise_id, type_operation, libelle, activite_id, cycle_id) VALUES
  ('0b000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', 'recolte', 'Récolte maïs B2',
   'a1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001');
INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id)
SELECT 'eeeeeeee-0000-0000-0000-00000000000a', '0b000000-0000-0000-0000-000000000001', 'entree', 'masse', 2, 't', id
FROM ref.produits WHERE code = 'mais_grain';

INSERT INTO ops.ventes (id, entreprise_id, client_id, canal) VALUES
  ('5e000000-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-00000000000a', '71000000-0000-0000-0000-000000000001', 'client_direct');
INSERT INTO ops.vente_lignes (entreprise_id, vente_id, produit_id, quantite, unite, prix_unitaire, activite_id)
SELECT 'eeeeeeee-0000-0000-0000-00000000000a', '5e000000-0000-0000-0000-000000000001', id, 30, 'plateau_30', 2500,
       'a1000000-0000-0000-0000-000000000002' FROM ref.produits WHERE code = 'oeuf';
INSERT INTO ops.operations (entreprise_id, type_operation, libelle, montant, compte_id, activite_id, vente_id, tiers_id) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'encaissement', 'Acompte Maman Afi', 50000, 'c0000000-0000-0000-0000-000000000001',
   'a1000000-0000-0000-0000-000000000002', '5e000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001');

INSERT INTO ops.operations (id, entreprise_id, type_operation, libelle, activite_id) VALUES
  ('0b000000-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-00000000000a', 'transformation', 'Lot gari S12',
   'a1000000-0000-0000-0000-000000000003');
INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id)
SELECT 'eeeeeeee-0000-0000-0000-00000000000a', '0b000000-0000-0000-0000-000000000003', x.role, 'masse', x.v, 'kg', p.id
FROM (VALUES ('sortie', 'manioc_frais', 100), ('entree', 'gari', 25)) AS x(role, code, v) JOIN ref.produits p ON p.code = x.code;

DO $$
DECLARE
  q NUMERIC;
  solde NUMERIC;
  reste NUMERIC;
BEGIN
  SELECT quantite_base INTO q FROM ops.stocks s JOIN ref.produits p ON p.id = s.produit_id
  WHERE s.entreprise_id = 'eeeeeeee-0000-0000-0000-00000000000a' AND p.code = 'mais_grain';
  IF q IS DISTINCT FROM 2000 THEN RAISE EXCEPTION 'ÉCHEC 7a : stock de maïs % kg au lieu de 2000', q; END IF;

  SELECT quantite_base INTO q FROM ops.stocks s JOIN ref.produits p ON p.id = s.produit_id
  WHERE s.entreprise_id = 'eeeeeeee-0000-0000-0000-00000000000a' AND p.code = 'gari';
  IF q IS DISTINCT FROM 25 THEN RAISE EXCEPTION 'ÉCHEC 7b : stock de gari % kg au lieu de 25', q; END IF;

  SELECT t.solde INTO solde FROM ops.tresorerie t WHERE t.compte_id = 'c0000000-0000-0000-0000-000000000001';
  IF solde IS DISTINCT FROM 150000 THEN RAISE EXCEPTION 'ÉCHEC 7c : solde de caisse % au lieu de 150000', solde; END IF;

  SELECT montant_du - montant_encaisse INTO reste FROM ops.creances WHERE vente_id = '5e000000-0000-0000-0000-000000000001';
  IF reste IS DISTINCT FROM 25000 THEN RAISE EXCEPTION 'ÉCHEC 7d : créance % au lieu de 25000', reste; END IF;
END $$;

-- 8. Une opération annulée retire ses mouvements de stock.
UPDATE ops.operations SET statut = 'annulee' WHERE id = '0b000000-0000-0000-0000-000000000003';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM ops.stocks s JOIN ref.produits p ON p.id = s.produit_id
             WHERE s.entreprise_id = 'eeeeeeee-0000-0000-0000-00000000000a' AND p.code = 'gari') THEN
    RAISE EXCEPTION 'ÉCHEC 8 : le gari d''une transformation annulée reste en stock';
  END IF;
END $$;

-- 9. A invite O comme ouvrier sur le maïs seulement.
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('eeeeeeee-0000-0000-0000-00000000000a', :O, 'ouvrier');
INSERT INTO org.acces_activites (entreprise_id, user_id, activite_id) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', :O, 'a1000000-0000-0000-0000-000000000001');

-- 10. B ne voit rien de A ni de la démo, mais lit les prix ; il ne peut pas écrire dans la démo.
SELECT set_config('request.jwt.claim.sub', :B, false);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM org.entreprises WHERE id = 'eeeeeeee-0000-0000-0000-00000000000a') THEN
    RAISE EXCEPTION 'ÉCHEC 10a : B voit l''entreprise de A';
  END IF;
  IF EXISTS (SELECT 1 FROM ops.operations) OR EXISTS (SELECT 1 FROM plan.projets) OR EXISTS (SELECT 1 FROM exploitation.sites) THEN
    RAISE EXCEPTION 'ÉCHEC 10b : B voit des données d''une autre entreprise';
  END IF;
  IF EXISTS (SELECT 1 FROM org.entreprises WHERE statut = 'demo') THEN
    RAISE EXCEPTION 'ÉCHEC 10c : B voit la démo';
  END IF;
  IF EXISTS (SELECT 1 FROM exploitation.activites WHERE entreprise_id = 'dddddddd-0000-0000-0000-00000000000d') THEN
    RAISE EXCEPTION 'ÉCHEC 10d : B voit les activités de la démo';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM prix.derniers WHERE produit_code = 'oeuf') THEN
    RAISE EXCEPTION 'ÉCHEC 10e : B ne voit pas le prix validé';
  END IF;
  BEGIN
    INSERT INTO exploitation.sites (entreprise_id, nom, type_site) VALUES ('dddddddd-0000-0000-0000-00000000000d', 'Intrus', 'autre');
    RAISE EXCEPTION 'ÉCHEC 10f : B a écrit dans la démo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE org.entreprises SET nom = 'Piratée' WHERE id = 'dddddddd-0000-0000-0000-00000000000d';
END $$;
RESET role;
DO $$ BEGIN
  IF (SELECT nom FROM org.entreprises WHERE id = 'dddddddd-0000-0000-0000-00000000000d') <> 'Domaine de Kloto' THEN
    RAISE EXCEPTION 'ÉCHEC 10g : B a renommé la démo';
  END IF;
END $$;
SET role authenticated;

-- 10 bis. D, propriétaire de la démo, la voit, la modifie, y simule sans quota, mais n'en change pas le statut.
SELECT set_config('request.jwt.claim.sub', :D, false);
UPDATE org.entreprises SET ville = 'Kpalimé' WHERE id = 'dddddddd-0000-0000-0000-00000000000d';
INSERT INTO plan.projets (entreprise_id, titre) VALUES
  ('dddddddd-0000-0000-0000-00000000000d', 'Gari'), ('dddddddd-0000-0000-0000-00000000000d', 'Provende');
DO $$ BEGIN
  IF (SELECT ville FROM org.entreprises WHERE id = 'dddddddd-0000-0000-0000-00000000000d') IS DISTINCT FROM 'Kpalimé' THEN
    RAISE EXCEPTION 'ÉCHEC 10h : le propriétaire de la démo ne peut pas la modifier';
  END IF;
  IF (SELECT count(*) FROM plan.projets) <> 2 THEN RAISE EXCEPTION 'ÉCHEC 10i : D ne voit pas (que) ses simulations'; END IF;
  BEGIN
    UPDATE org.entreprises SET statut = 'active' WHERE id = 'dddddddd-0000-0000-0000-00000000000d';
    RAISE EXCEPTION 'ÉCHEC 10j : le statut démo a été changé depuis un compte';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
SELECT set_config('request.jwt.claim.sub', :B, false);

-- 11. B a droit à sa propre simulation gratuite (le quota est par compte).
INSERT INTO org.entreprises (id, nom) VALUES ('eeeeeeee-0000-0000-0000-00000000000b', 'Projet de B');
INSERT INTO plan.projets (entreprise_id, titre) VALUES ('eeeeeeee-0000-0000-0000-00000000000b', 'Maraîchage');

-- 12. L'ouvrier O voit les opérations du maïs, pas celles des pondeuses, ni l'argent, ni le plan.
SELECT set_config('request.jwt.claim.sub', :O, false);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM ops.operations WHERE activite_id = 'a1000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'ÉCHEC 12a : O ne voit pas le maïs';
  END IF;
  IF EXISTS (SELECT 1 FROM ops.operations WHERE activite_id = 'a1000000-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'ÉCHEC 12b : O voit les pondeuses';
  END IF;
  IF EXISTS (SELECT 1 FROM ops.comptes) OR EXISTS (SELECT 1 FROM plan.projets) OR EXISTS (SELECT 1 FROM ops.ventes) THEN
    RAISE EXCEPTION 'ÉCHEC 12c : O voit l''argent ou le plan';
  END IF;
  BEGIN
    INSERT INTO ops.operations (entreprise_id, type_operation, libelle, activite_id) VALUES
      ('eeeeeeee-0000-0000-0000-00000000000a', 'observation', 'Levée', 'a1000000-0000-0000-0000-000000000001');
    RAISE EXCEPTION 'ÉCHEC 12d : un ouvrier a saisi (réservé au chef d''équipe et à la direction)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- 13. Anonyme : prix publics oui, entreprises non.
RESET role;
SET role anon;
SELECT set_config('request.jwt.claim.sub', '', false);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM prix.derniers) THEN RAISE EXCEPTION 'ÉCHEC 13a : les prix ne sont pas publics'; END IF;
  BEGIN
    PERFORM 1 FROM org.entreprises;
    RAISE EXCEPTION 'ÉCHEC 13b : un anonyme lit les entreprises';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET role;

-- 14. Les événements ont été publiés dans les mêmes transactions.
DO $$
DECLARE n INT;
BEGIN
  SELECT count(DISTINCT type) INTO n FROM socle.evenements
  WHERE type IN ('entreprise.cree', 'site.cree', 'cycle.cree', 'operation.cree', 'vente.cree', 'reference.figee', 'operation.modifie');
  IF n < 7 THEN RAISE EXCEPTION 'ÉCHEC 14 : % types d''événements sur 7', n; END IF;
END $$;

-- 14b. Une référence figée garde son contenu, pas ses liens vivants (migration 0014). Clé de service : le quota ne joue pas.
RESET role;
SELECT set_config('request.jwt.claim.sub', '', false);
-- Une référence figée garde son contenu mais pas ses liens vivants : supprimer l'activité réelle (ou l'entreprise) reste possible.
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libelle, libre) VALUES
  ('a9000000-0000-0000-0000-000000000009', 'eeeeeeee-0000-0000-0000-00000000000a', 'vegetal', 'Activité suivie', true);
INSERT INTO plan.projets (id, entreprise_id, titre, statut) VALUES
  ('b1000000-0000-0000-0000-000000000009', 'eeeeeeee-0000-0000-0000-00000000000a', 'Suivi : activité suivie', 'lance');
INSERT INTO plan.versions (id, entreprise_id, projet_id, numero, statut) VALUES
  ('b2000000-0000-0000-0000-000000000009', 'eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000009', 1, 'brouillon');
INSERT INTO plan.activites (id, entreprise_id, version_id, type_activite, libelle, libre, activite_reelle_id) VALUES
  ('b3000000-0000-0000-0000-000000000009', 'eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000009',
   'vegetal', 'Activité suivie', true, 'a9000000-0000-0000-0000-000000000009');
INSERT INTO plan.lignes (entreprise_id, version_id, activite_id, sens, type, libelle, quantite, prix_unitaire, origine) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000009', 'b3000000-0000-0000-0000-000000000009',
   'charge', 'intrants', 'Semences', 2, 9000, 'reference');
UPDATE plan.versions SET statut = 'lance' WHERE id = 'b2000000-0000-0000-0000-000000000009';
INSERT INTO plan.references (entreprise_id, projet_id, version_id) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000009', 'b2000000-0000-0000-0000-000000000009');
DO $$ BEGIN
  -- Le contenu reste figé.
  BEGIN
    UPDATE plan.activites SET libelle = 'Changée' WHERE id = 'b3000000-0000-0000-0000-000000000009';
    RAISE EXCEPTION 'ÉCHEC 30 : le contenu d''une activité figée a changé';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'VERSION_FIGEE%' THEN RAISE; END IF;
  END;
  -- Le lien vers l'activité réelle ne se change pas vers une autre valeur.
  BEGIN
    UPDATE plan.activites SET activite_reelle_id = 'a1000000-0000-0000-0000-000000000001' WHERE id = 'b3000000-0000-0000-0000-000000000009';
    RAISE EXCEPTION 'ÉCHEC 30b : le lien d''une activité figée a été repointé';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'VERSION_FIGEE%' THEN RAISE; END IF;
  END;
  -- Supprimer l'activité réelle détache le lien, sans toucher au reste.
  DELETE FROM exploitation.activites WHERE id = 'a9000000-0000-0000-0000-000000000009';
  IF (SELECT activite_reelle_id FROM plan.activites WHERE id = 'b3000000-0000-0000-0000-000000000009') IS NOT NULL THEN
    RAISE EXCEPTION 'ÉCHEC 30c : le lien vers l''activité supprimée est resté';
  END IF;
  IF (SELECT count(*) FROM plan.lignes WHERE version_id = 'b2000000-0000-0000-0000-000000000009') <> 1 THEN
    RAISE EXCEPTION 'ÉCHEC 30d : les lignes figées ont changé';
  END IF;
END $$;

-- Seconde copie : le lien reste en place, c'est la suppression de l'entreprise (plus bas) qui doit passer malgré lui.
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libelle, libre) VALUES
  ('a9000000-0000-0000-0000-000000000008', 'eeeeeeee-0000-0000-0000-00000000000a', 'vegetal', 'Activité suivie', true);
INSERT INTO plan.projets (id, entreprise_id, titre, statut) VALUES
  ('b1000000-0000-0000-0000-000000000008', 'eeeeeeee-0000-0000-0000-00000000000a', 'Suivi : seconde activité', 'lance');
INSERT INTO plan.versions (id, entreprise_id, projet_id, numero, statut) VALUES
  ('b2000000-0000-0000-0000-000000000008', 'eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000008', 1, 'brouillon');
INSERT INTO plan.activites (id, entreprise_id, version_id, type_activite, libelle, libre, activite_reelle_id) VALUES
  ('b3000000-0000-0000-0000-000000000008', 'eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000008',
   'vegetal', 'Activité suivie', true, 'a9000000-0000-0000-0000-000000000008');
UPDATE plan.activites SET site_id = '51000000-0000-0000-0000-000000000001' WHERE id = 'b3000000-0000-0000-0000-000000000008';
INSERT INTO plan.lignes (entreprise_id, version_id, activite_id, sens, type, libelle, quantite, prix_unitaire, origine) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b2000000-0000-0000-0000-000000000008', 'b3000000-0000-0000-0000-000000000008',
   'charge', 'intrants', 'Semences', 2, 9000, 'reference');
UPDATE plan.versions SET statut = 'lance' WHERE id = 'b2000000-0000-0000-0000-000000000008';
INSERT INTO plan.references (entreprise_id, projet_id, version_id) VALUES
  ('eeeeeeee-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-000000000008', 'b2000000-0000-0000-0000-000000000008');
DO $$ BEGIN
  -- Le contenu reste figé.
  BEGIN
    UPDATE plan.activites SET libelle = 'Changée' WHERE id = 'b3000000-0000-0000-0000-000000000008';
    RAISE EXCEPTION 'ÉCHEC 30 : le contenu d''une activité figée a changé';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'VERSION_FIGEE%' THEN RAISE; END IF;
  END;
  -- Le lien vers l'activité réelle ne se change pas vers une autre valeur.
  BEGIN
    UPDATE plan.activites SET activite_reelle_id = 'a1000000-0000-0000-0000-000000000001' WHERE id = 'b3000000-0000-0000-0000-000000000008';
    RAISE EXCEPTION 'ÉCHEC 30b : le lien d''une activité figée a été repointé';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'VERSION_FIGEE%' THEN RAISE; END IF;
  END;
END $$;


-- 15. Le propriétaire supprime son entreprise, référence figée comprise (cascade complète).
SET role authenticated;
SELECT set_config('request.jwt.claim.sub', :A, false);
DELETE FROM org.entreprises WHERE id = 'eeeeeeee-0000-0000-0000-00000000000a';
RESET role;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM org.entreprises WHERE id = 'eeeeeeee-0000-0000-0000-00000000000a')
     OR EXISTS (SELECT 1 FROM plan.versions WHERE entreprise_id = 'eeeeeeee-0000-0000-0000-00000000000a')
     OR EXISTS (SELECT 1 FROM ops.operations WHERE entreprise_id = 'eeeeeeee-0000-0000-0000-00000000000a') THEN
    RAISE EXCEPTION 'ÉCHEC 15 : la suppression de l''entreprise n''est pas complète';
  END IF;
END $$;

SELECT 'SCÉNARIO SOCLE V1 : TOUT EST VERT' AS resultat;
