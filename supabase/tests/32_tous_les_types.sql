-- Tous les types d'utilisateurs et les cas mixtes (CASQUETTES-ET-PASSAGES.md §5 et §7), joués avec les droits de chacun.
-- Ama : consommatrice, puis porteuse de projet, puis productrice, membre d'une coopérative, financée, salariée ailleurs, formée.
\set ON_ERROR_STOP on
\set QUIET on
INSERT INTO auth.users (id, email) SELECT ('a0000000-0000-0000-0000-0000000000' || lpad(n::TEXT, 2, '0'))::UUID, nom || '@test.local'
FROM (VALUES (1, 'ama'), (2, 'koffi'), (3, 'coop'), (4, 'banque'), (5, 'ong'), (6, 'expert'), (7, 'admin'), (8, 'admin2'), (9, 'curieux'), (10, 'comptable'), (11, 'froid')) x(n, nom);
INSERT INTO site.equipe (user_id, role, nom) VALUES ('a0000000-0000-0000-0000-000000000007', 'admin', 'Admin'), ('a0000000-0000-0000-0000-000000000008', 'admin', 'Admin deux');
INSERT INTO ref.produits (id, code, nom, categorie, unite_defaut) VALUES ('ab000000-0000-0000-0000-000000000001', 'types_mais', 'Maïs (test)', 'produit_vegetal', 'kg');
INSERT INTO prix.marches (id, nom) VALUES ('ac000000-0000-0000-0000-000000000001', 'Marché de test');

CREATE FUNCTION public.en(n INT) RETURNS VOID LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000' || lpad(n::TEXT, 2, '0'), false) $$;
CREATE FUNCTION public.vrai(quoi TEXT, ok BOOLEAN) RETURNS VOID LANGUAGE plpgsql AS $$ BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC : %', quoi; END IF; END $$;
CREATE FUNCTION public.refuse(quoi TEXT, demande TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE demande; EXCEPTION WHEN insufficient_privilege OR check_violation OR no_data_found OR unique_violation THEN RETURN; END;
  RAISE EXCEPTION 'ÉCHEC, aurait dû être refusé : %', quoi;
END $$;
GRANT EXECUTE ON FUNCTION public.en(INT), public.vrai(TEXT, BOOLEAN), public.refuse(TEXT, TEXT) TO authenticated;
\o /dev/null
SET role authenticated;

-- 0. FERMÉ PAR DÉFAUT : même en base, rien ne marche tant que le drapeau est baissé.
SELECT en(1);
INSERT INTO personne.travailleurs (nom, telephone, ville, majeur) VALUES ('Ama', '90000001', 'Tsévié', true);
SELECT refuse('mission alors que le travail est fermé', $q$SELECT personne.demander_mission(gen_random_uuid())$q$);
SELECT refuse('lien alors que les coopératives sont fermées', $q$SELECT reseau.demander_lien(gen_random_uuid(), 'X', 'adhesion')$q$);
RESET role;
UPDATE socle.drapeaux SET actif = true WHERE cle ~ '^(personne|reseau|marche)\.';
SET role authenticated;

-- 1. AMA CONSOMME : foyer, menu, producteurs suivis. Personne d'autre ne les lit.
SELECT en(1);
INSERT INTO personne.foyers (adultes, enfants, sans, sans_piment) VALUES (2, 3, '{porc}', true);
INSERT INTO personne.menus (jour, moment, plat) VALUES (current_date, 'midi', 'riz_gras');
SELECT vrai('les plats se lisent', (SELECT count(*) > 15 FROM ref.plats));
SELECT en(9);
SELECT vrai('le foyer d''Ama est invisible', NOT EXISTS (SELECT 1 FROM personne.foyers) AND NOT EXISTS (SELECT 1 FROM personne.menus));

-- 2. AMA SE LANCE (scénario 3) : une entreprise en projet naît, sa casquette « Moi » ne bouge pas.
SELECT en(1);
SELECT org.ouvrir_entreprise('ae000000-0000-0000-0000-000000000001', 'Ferme Ama', 'Tsévié', true);
SELECT org.ouvrir_entreprise('ae000000-0000-0000-0000-000000000001', 'Ferme Ama', 'Tsévié', true);
SELECT vrai('une seule entreprise, en projet', (SELECT count(*) = 1 FROM org.entreprises WHERE nom = 'Ferme Ama' AND statut = 'en_projet'));
SELECT vrai('le foyer est resté', EXISTS (SELECT 1 FROM personne.foyers));
UPDATE org.entreprises SET statut = 'active', region = 'Maritime' WHERE id = 'ae000000-0000-0000-0000-000000000001';
SELECT vrai('la boutique s''ouvre tout de suite', org.regler_module('ae000000-0000-0000-0000-000000000001', 'boutique', true) = 'actif');
SELECT vrai('vendre des intrants attend le contrôle', org.regler_module('ae000000-0000-0000-0000-000000000001', 'agrofourniture', true) = 'en_attente');
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libre, libelle) VALUES ('af000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'vegetal', true, 'Maïs');
INSERT INTO exploitation.cycles (id, entreprise_id, activite_id, nom, statut, debut, fin_prevue) VALUES ('b0000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'af000000-0000-0000-0000-000000000001', 'Saison 1', 'en_cours', current_date - 60, current_date + 30);

-- 3. ELLE MANGE SA RÉCOLTE (scénario 8) : le stock baisse, sans argent, et pas plus que le stock.
SELECT marche.entrer_lot('b1000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 100, 'kg', 'b0000000-0000-0000-0000-000000000001');
SELECT ops.consommer('b2000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 10, 'kg');
SELECT ops.consommer('b2000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 10, 'kg');
SELECT vrai('il reste 90 kg', (SELECT sum(quantite_base) = 90 FROM ops.mouvements_stock WHERE lot_id = 'b1000000-0000-0000-0000-000000000001'));
SELECT refuse('manger plus que le stock', $q$SELECT ops.consommer(gen_random_uuid(), 'ae000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 91, 'kg')$q$);

-- 4. LA COOPÉRATIVE (scénario 13) : demande, consentement, collecte, partage au franc près.
SELECT en(3);
SELECT org.ouvrir_entreprise('ae000000-0000-0000-0000-000000000003', 'Coop Zio', 'Tsévié', false, 'groupement');
CREATE TEMP TABLE codes (qui TEXT PRIMARY KEY, code TEXT);
INSERT INTO codes VALUES ('coop', reseau.mon_code('ae000000-0000-0000-0000-000000000003'));
SELECT en(1);
INSERT INTO codes VALUES ('ama', reseau.mon_code('ae000000-0000-0000-0000-000000000001'));
SELECT en(9);
SELECT refuse('un étranger lit le code', $q$SELECT reseau.mon_code('ae000000-0000-0000-0000-000000000001')$q$);
SELECT en(3);
SELECT reseau.demander_lien('ae000000-0000-0000-0000-000000000003', (SELECT code FROM codes WHERE qui = 'ama'), 'adhesion');
SELECT refuse('demander deux fois', $q$SELECT reseau.demander_lien('ae000000-0000-0000-0000-000000000003', (SELECT code FROM codes WHERE qui = 'ama'), 'adhesion')$q$);
SELECT refuse('la coopérative accepte à la place d''Ama', $q$SELECT reseau.repondre_lien((SELECT id FROM reseau.liens), true)$q$);
SELECT vrai('avant l''accord, rien n''est visible', NOT EXISTS (SELECT 1 FROM reseau.tableau('ae000000-0000-0000-0000-000000000003', 'adhesion')));
SELECT en(1);
SELECT vrai('Ama est prévenue', EXISTS (SELECT 1 FROM compte.notifications WHERE type = 'lien.demande'));
SELECT reseau.repondre_lien((SELECT id FROM reseau.liens), true, '{production}');
SELECT en(3);
SELECT vrai('la coopérative voit la production, pas les ventes ni l''argent', (SELECT jsonb_array_length(cycles) = 1 AND recoltes IS NULL AND ventes IS NULL AND entrees IS NULL AND retards IS NULL FROM reseau.tableau('ae000000-0000-0000-0000-000000000003', 'adhesion')));
SELECT refuse('la coopérative élargit elle-même', $q$SELECT reseau.regler_portees((SELECT id FROM reseau.liens), '{finances}')$q$);
SELECT vrai('elle ne lit pas les tables d''Ama', NOT EXISTS (SELECT 1 FROM exploitation.cycles) AND NOT EXISTS (SELECT 1 FROM ops.lots));
INSERT INTO reseau.coop_membres (id, cooperative_id, nom, village) VALUES ('b3000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000003', 'Yawo sans téléphone', 'Davié'), ('b3000000-0000-0000-0000-000000000002', 'ae000000-0000-0000-0000-000000000003', 'Essi', 'Davié');
SELECT vrai('reçu 1', reseau.peser_apport('b4000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000003', (SELECT id FROM reseau.coop_membres WHERE lien_id IS NOT NULL), 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 100, 'kg') = 1);
SELECT vrai('renvoyer la même pesée garde le reçu 1', reseau.peser_apport('b4000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000003', (SELECT id FROM reseau.coop_membres WHERE lien_id IS NOT NULL), 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 100, 'kg') = 1);
SELECT vrai('reçu 2', reseau.peser_apport('b4000000-0000-0000-0000-000000000002', 'ae000000-0000-0000-0000-000000000003', 'b3000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 1, 'sac_50kg') = 2);
SELECT reseau.peser_apport('b4000000-0000-0000-0000-000000000003', 'ae000000-0000-0000-0000-000000000003', 'b3000000-0000-0000-0000-000000000002', 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 150, 'kg');
SELECT reseau.peser_apport('b4000000-0000-0000-0000-000000000004', 'ae000000-0000-0000-0000-000000000003', 'b3000000-0000-0000-0000-000000000002', 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 999, 'kg');
SELECT reseau.annuler_apport('b4000000-0000-0000-0000-000000000004');
SELECT vrai('le stock de la coopérative suit : 300 kg', (SELECT sum(quantite_base) = 300 FROM ops.mouvements_stock WHERE entreprise_id = 'ae000000-0000-0000-0000-000000000003'));
SELECT vrai('trois parts', reseau.partager_vente('b5000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000003', 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 100001, 1) = 3);
SELECT vrai('la somme des parts est exacte', (SELECT sum(montant) = 100000 FROM reseau.coop_parts));
SELECT vrai('chacun selon son apport', (SELECT array_agg(montant ORDER BY montant) = '{16667,33333,50000}' FROM reseau.coop_parts));
SELECT refuse('partager deux fois les mêmes apports', $q$SELECT reseau.partager_vente(gen_random_uuid(), 'ae000000-0000-0000-0000-000000000003', 'ab000000-0000-0000-0000-000000000001', 'Saison 1', 5000)$q$);
SELECT refuse('annuler un apport déjà partagé', $q$SELECT reseau.annuler_apport('b4000000-0000-0000-0000-000000000001')$q$);
SELECT reseau.noter_versement(vente_id, membre_id) FROM reseau.coop_parts WHERE montant = 33333;
SELECT en(1);
SELECT vrai('Ama voit son apport et sa part, pas ceux des autres', (SELECT count(*) = 1 FROM reseau.coop_apports) AND (SELECT count(*) = 1 AND bool_and(verse_le IS NOT NULL) FROM reseau.coop_parts));
SELECT vrai('elle sait que la coopérative a regardé', EXISTS (SELECT 1 FROM reseau.lectures));

-- 5. LA BANQUE ET L'ONG : candidature, contrôle, dossier, décision, échéances.
SELECT en(4); INSERT INTO reseau.candidatures (genre, nom, message) VALUES ('financeur', 'Microfinance Test', 'Nous prêtons aux producteurs.');
SELECT refuse('se déclarer acceptée soi-même', $q$INSERT INTO reseau.candidatures (genre, nom, message, statut) VALUES ('programme', 'Faux', 'Je me valide moi-même.', 'acceptee')$q$);
SELECT refuse('un compte crée une organisation partenaire', $q$INSERT INTO org.entreprises (nom, famille, cree_par) VALUES ('Fausse banque', 'partenaire', auth.uid())$q$);
SELECT en(5); INSERT INTO reseau.candidatures (genre, nom, message) VALUES ('programme', 'ONG Test', 'Programme maïs dans le Zio.');
SELECT en(6); INSERT INTO reseau.candidatures (genre, nom, message, specialites) VALUES ('expert', 'Experte Test', 'Ingénieure des travaux agricoles.', '{agronomie}');
SELECT en(7); INSERT INTO reseau.candidatures (genre, nom, message, specialites) VALUES ('expert', 'Admin expert', 'Je veux aussi être expert.', '{gestion}');
SELECT refuse('se vérifier soi-même', $q$SELECT reseau.verifier('candidature', (SELECT id FROM reseau.candidatures WHERE nom = 'Admin expert'), true)$q$);
SELECT refuse('refuser sans dire pourquoi', $q$SELECT reseau.verifier('candidature', (SELECT id FROM reseau.candidatures WHERE nom = 'ONG Test'), false)$q$);
SELECT reseau.verifier('candidature', id, true) FROM reseau.candidatures WHERE nom <> 'Admin expert';
SELECT vrai('l''intrant d''Ama est dans la même file', EXISTS (SELECT 1 FROM reseau.a_verifier() WHERE genre = 'module' AND nom = 'Ferme Ama'));
SELECT vrai('l''admin ne garde pas l''organisation créée', NOT EXISTS (SELECT 1 FROM org.membres WHERE user_id = auth.uid()));
SELECT en(9);
SELECT vrai('un étranger voit une file vide', NOT EXISTS (SELECT 1 FROM reseau.a_verifier()));
SELECT refuse('un étranger vérifie', $q$SELECT reseau.verifier('module', 'ae000000-0000-0000-0000-000000000001', true)$q$);
SELECT en(4);
SELECT vrai('la banque a son organisation', (SELECT count(*) = 1 FROM org.entreprises WHERE famille = 'partenaire' AND genre_partenaire = 'financeur'));
INSERT INTO codes SELECT 'banque', reseau.mon_code(id) FROM org.entreprises WHERE famille = 'partenaire';
SELECT en(1);
SELECT reseau.demander_lien('ae000000-0000-0000-0000-000000000001', (SELECT code FROM codes WHERE qui = 'banque'), 'financement', NULL, '{production,ventes,retards}');
SELECT refuse('envoyer un dossier avant l''accord', $q$SELECT reseau.envoyer_dossier(gen_random_uuid(), (SELECT id FROM reseau.liens WHERE nature = 'financement'), 'Forage', 500000)$q$);
SELECT en(4); SELECT reseau.repondre_lien((SELECT id FROM reseau.liens), true);
SELECT en(1); SELECT reseau.envoyer_dossier('b6000000-0000-0000-0000-000000000001', (SELECT id FROM reseau.liens WHERE nature = 'financement'), 'Forage', 500000);
SELECT refuse('Ama s''accorde son prêt', $q$SELECT reseau.repondre_dossier('b6000000-0000-0000-0000-000000000001', 'accorde')$q$);
SELECT en(3); SELECT vrai('la coopérative ne voit pas le dossier de la banque', NOT EXISTS (SELECT 1 FROM reseau.dossiers));
SELECT en(4);
SELECT reseau.repondre_dossier('b6000000-0000-0000-0000-000000000001', 'accorde', 'Accordé en partie.', 400000);
SELECT reseau.poser_echeances('b6000000-0000-0000-0000-000000000001', jsonb_build_array(jsonb_build_object('date', current_date - 1, 'montant', 200000), jsonb_build_object('date', current_date + 60, 'montant', 200000)));
SELECT vrai('le retard se voit', (SELECT en_retard AND montant_accorde = 400000 FROM reseau.lire_dossiers((SELECT id FROM org.entreprises WHERE famille = 'partenaire'))));
SELECT reseau.noter_echeance((SELECT id FROM reseau.echeances ORDER BY prevue_le LIMIT 1));
SELECT vrai('et disparaît une fois payé', (SELECT NOT en_retard FROM reseau.lire_dossiers((SELECT id FROM org.entreprises WHERE famille = 'partenaire'))));
SELECT vrai('la banque voit les ventes montrées, pas l''argent', (SELECT ventes IS NOT NULL AND entrees IS NULL FROM reseau.tableau((SELECT id FROM org.entreprises WHERE famille = 'partenaire'), 'financement')));

-- Un banquier qui est aussi dans l'entreprise ne décide pas (scénario 23).
RESET role;
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('ae000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004', 'comptable');
SET role authenticated;
SELECT en(1); SELECT reseau.envoyer_dossier('b6000000-0000-0000-0000-000000000002', (SELECT id FROM reseau.liens WHERE nature = 'financement'), 'Tracteur', 900000);
SELECT en(4); SELECT refuse('juge et partie', $q$SELECT reseau.repondre_dossier('b6000000-0000-0000-0000-000000000002', 'accorde')$q$);

-- Le programme : un indicateur dit combien de fermes le nourrissent.
SELECT en(5);
INSERT INTO reseau.programmes (id, organisation_id, nom) SELECT 'b7000000-0000-0000-0000-000000000001', id, 'Maïs du Zio' FROM org.entreprises WHERE famille = 'partenaire';
INSERT INTO reseau.indicateurs (programme_id, libelle, calcul) VALUES ('b7000000-0000-0000-0000-000000000001', 'Récolte', 'recolte_kg'), ('b7000000-0000-0000-0000-000000000001', 'Fermes', 'beneficiaires');
SELECT reseau.demander_lien((SELECT id FROM org.entreprises WHERE famille = 'partenaire'), (SELECT code FROM codes WHERE qui = 'ama'), 'programme', 'b7000000-0000-0000-0000-000000000001');
SELECT en(1); SELECT reseau.repondre_lien((SELECT id FROM reseau.liens WHERE nature = 'programme'), true, '{}');
SELECT en(5);
SELECT vrai('sans partage : 0 ferme sur 1 nourrit la récolte', (SELECT valeur = 0 AND partagent = 0 AND beneficiaires = 1 FROM reseau.lire_indicateurs('b7000000-0000-0000-0000-000000000001') WHERE calcul = 'recolte_kg'));
SELECT en(1); SELECT reseau.regler_portees((SELECT id FROM reseau.liens WHERE nature = 'programme'), '{recoltes}');
SELECT en(5); SELECT vrai('avec partage : 100 kg récoltés', (SELECT valeur = 100 AND partagent = 1 FROM reseau.lire_indicateurs('b7000000-0000-0000-0000-000000000001') WHERE calcul = 'recolte_kg'));

-- Elle quitte la coopérative : plus rien de nouveau, le registre reste.
SELECT en(1); SELECT reseau.rompre_lien((SELECT id FROM reseau.liens WHERE nature = 'adhesion'));
SELECT en(3);
SELECT vrai('le tableau est vide, les reçus restent', NOT EXISTS (SELECT 1 FROM reseau.tableau('ae000000-0000-0000-0000-000000000003', 'adhesion')) AND (SELECT count(*) = 4 FROM reseau.coop_apports));

-- 6. AMA TRAVAILLE AUSSI CHEZ KOFFI (scénarios 16 et 27) : deux casquettes étanches.
SELECT en(2);
SELECT org.ouvrir_entreprise('ae000000-0000-0000-0000-000000000002', 'Ferme Koffi', 'Notsé');
INSERT INTO personne.missions (id, entreprise_id, titre, ville, debut, fin, places, paie, paie_par) VALUES ('b8000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000002', 'Récolte de tomates', 'Notsé', current_date - 1, current_date + 3, 1, 3000, 'jour');
SELECT refuse('travailler pour soi-même', $q$SELECT personne.demander_mission('b8000000-0000-0000-0000-000000000001')$q$);
SELECT en(1); SELECT vrai('la mission est visible', (SELECT count(*) = 1 FROM personne.missions_ouvertes())); SELECT personne.demander_mission('b8000000-0000-0000-0000-000000000001');
SELECT en(2);
SELECT vrai('téléphone caché avant l''accord', (SELECT telephone IS NULL AND nom = 'Ama' FROM personne.demandes_recues('ae000000-0000-0000-0000-000000000002')));
SELECT personne.repondre_engagement((SELECT id FROM personne.engagements), true);
SELECT vrai('téléphone donné après', (SELECT telephone = '90000001' FROM personne.demandes_recues('ae000000-0000-0000-0000-000000000002')));
SELECT vrai('Koffi ne voit pas la ferme d''Ama', NOT EXISTS (SELECT 1 FROM org.entreprises WHERE nom = 'Ferme Ama'));
SELECT personne.pointer((SELECT id FROM personne.engagements), current_date, 1);
SELECT personne.pointer((SELECT id FROM personne.engagements), current_date - 1, 0.5);
SELECT refuse('pointer demain', $q$SELECT personne.pointer((SELECT id FROM personne.engagements), current_date + 1, 1)$q$);
SELECT personne.noter_paie((SELECT id FROM personne.engagements), 4500, 5, 'Sérieuse');
SELECT vrai('la dépense est chez Koffi', (SELECT sum(montant) = 4500 FROM ops.operations WHERE entreprise_id = 'ae000000-0000-0000-0000-000000000002'));
SELECT en(1);
SELECT personne.confirmer_paie((SELECT id FROM personne.engagements));
SELECT vrai('elle a son attestation : 1,5 jour, 4 500 FCFA', (SELECT jours = 1.5 AND montant_paye = 4500 AND recu_le IS NOT NULL FROM personne.mes_missions()));
SELECT vrai('sa paie n''entre pas dans sa ferme', NOT EXISTS (SELECT 1 FROM ops.operations WHERE montant = 4500));

-- 7. L'EXPERT : affecté par l'équipe, lit le dossier joint, répond, l'entreprise note.
INSERT INTO conseil.demandes (id, entreprise_id, type_expertise, objet, statut) VALUES ('b9000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'agronomie', 'Feuilles jaunes', 'envoyee');
SELECT en(9); SELECT refuse('un étranger affecte', $q$SELECT conseil.affecter('b9000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006')$q$);
SELECT en(7);
SELECT refuse('un expert non vérifié', $q$SELECT conseil.affecter('b9000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000009')$q$);
SELECT conseil.affecter('b9000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006');
SELECT en(6);
SELECT vrai('la mission arrive', (SELECT count(*) = 1 FROM conseil.mes_missions()));
UPDATE conseil.demandes SET statut = 'acceptee', visite_le = now() + interval '2 days', honoraires = 15000;
INSERT INTO conseil.installations (entreprise_id, demande_id, appareil) VALUES ('ae000000-0000-0000-0000-000000000001', 'b9000000-0000-0000-0000-000000000001', 'Sonde d''humidité');
UPDATE conseil.demandes SET statut = 'repondue', reponse = 'Manque d''azote probable, à confirmer par une analyse.';
SELECT refuse('l''expert se note', $q$UPDATE conseil.demandes SET note = 5$q$);
SELECT en(1);
SELECT refuse('Ama change les honoraires', $q$UPDATE conseil.demandes SET honoraires = 0$q$);
UPDATE conseil.demandes SET statut = 'cloturee', note = 4;

-- 8. LA FORMATION : le certificat vient du formateur, une fois tout validé.
SELECT en(5);
INSERT INTO personne.formations (id, organisation_id, titre, resume, ouverte) SELECT 'ba000000-0000-0000-0000-000000000001', id, 'Tenir ses comptes', 'Apprendre à noter ses dépenses.', true FROM org.entreprises WHERE famille = 'partenaire';
INSERT INTO personne.modules_formation (id, formation_id, ordre, titre, contenu, devoir) VALUES ('bb000000-0000-0000-0000-000000000001', 'ba000000-0000-0000-0000-000000000001', 1, 'Lire', 'Un texte à lire en entier.', NULL), ('bb000000-0000-0000-0000-000000000002', 'ba000000-0000-0000-0000-000000000001', 2, 'Faire', 'Un texte puis un devoir.', 'Note trois dépenses.');
SELECT en(1);
INSERT INTO personne.inscriptions (formation_id, nom) VALUES ('ba000000-0000-0000-0000-000000000001', 'Ama');
SELECT personne.rendre_devoir('bb000000-0000-0000-0000-000000000001', NULL); SELECT personne.rendre_devoir('bb000000-0000-0000-0000-000000000002', 'J''ai noté trois dépenses.');
SELECT refuse('se donner son certificat', $q$SELECT personne.certifier((SELECT id FROM personne.inscriptions))$q$);
SELECT en(5);
SELECT refuse('certifier avant la correction', $q$SELECT personne.certifier((SELECT id FROM personne.inscriptions))$q$);
SELECT personne.corriger_devoir((SELECT id FROM personne.inscriptions), 'bb000000-0000-0000-0000-000000000002', true, 'Bien.');
SELECT vrai('certificat', personne.certifier((SELECT id FROM personne.inscriptions)) LIKE 'CUL-%');

-- 9. LE RELEVÉ DE PRIX, LA CONSERVATION, LES SUIVIS, LES PRÉVISIONS.
SELECT en(7); INSERT INTO personne.missions_prix (id, marche_id, produit_id, unite, jour) VALUES ('bc000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 'bol', current_date);
SELECT en(9); SELECT personne.prendre_releve('bc000000-0000-0000-0000-000000000001');
SELECT en(1); SELECT refuse('prendre un relevé déjà pris', $q$SELECT personne.prendre_releve('bc000000-0000-0000-0000-000000000001')$q$);
SELECT en(9); SELECT personne.rendre_releve('bc000000-0000-0000-0000-000000000001', 500);
SELECT vrai('le prix attend un modérateur', (SELECT count(*) = 1 AND bool_and(statut = 'propose') FROM prix.releves WHERE contributeur = auth.uid()));
SELECT en(11); SELECT org.ouvrir_entreprise('ae000000-0000-0000-0000-000000000011', 'Froid Test', 'Lomé', false, 'conservation');
SELECT refuse('ouvrir une chambre avant le contrôle', $q$INSERT INTO reseau.chambres (organisation_id, nom, genre, capacite_kg) VALUES ('ae000000-0000-0000-0000-000000000011', 'Chambre 1', 'chambre_froide', 1000)$q$);
SELECT en(7); SELECT reseau.verifier('module', 'ae000000-0000-0000-0000-000000000011', true);
SELECT en(11); INSERT INTO reseau.chambres (id, organisation_id, nom, genre, capacite_kg) VALUES ('bd000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000011', 'Chambre 1', 'chambre_froide', 1000);
SELECT en(1);
SELECT reseau.reserver('be000000-0000-0000-0000-000000000001', 'bd000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 700, current_date, current_date + 10);
SELECT reseau.reserver('be000000-0000-0000-0000-000000000002', 'bd000000-0000-0000-0000-000000000001', 'ae000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 700, current_date + 5, current_date + 15);
SELECT refuse('la cliente confirme elle-même', $q$SELECT reseau.avancer_reservation('be000000-0000-0000-0000-000000000001', 'confirmee')$q$);
SELECT en(11);
SELECT reseau.avancer_reservation('be000000-0000-0000-0000-000000000001', 'confirmee');
SELECT refuse('promettre deux fois la même place', $q$SELECT reseau.avancer_reservation('be000000-0000-0000-0000-000000000002', 'confirmee')$q$);
SELECT vrai('un récépissé à l''entrée', reseau.avancer_reservation('be000000-0000-0000-0000-000000000001', 'entree', 690) LIKE 'REC-%');
SELECT refuse('sortir plus qu''il n''est entré', $q$SELECT reseau.avancer_reservation('be000000-0000-0000-0000-000000000001', 'sortie', 691)$q$);
SELECT reseau.avancer_reservation('be000000-0000-0000-0000-000000000001', 'sortie', 680);
SELECT en(4); SELECT vrai('« Mes suivis » montre la ferme au comptable', (SELECT count(*) = 1 AND bool_and(role = 'comptable') FROM org.mes_suivis()));
SELECT vrai('aucune prévision sous cinq fermes', NOT EXISTS (SELECT 1 FROM reseau.recoltes_a_venir()));

-- 10. QUITTER ET TRANSMETTRE (scénarios 15 et 17) : toujours un propriétaire.
SELECT en(1);
SELECT refuse('la seule propriétaire s''en va', $q$SELECT org.quitter('ae000000-0000-0000-0000-000000000001')$q$);
SELECT refuse('transmettre à un expert extérieur', $q$SELECT org.transmettre('ae000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000006')$q$);
SELECT org.transmettre('ae000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004');
SELECT org.quitter('ae000000-0000-0000-0000-000000000001');
SELECT vrai('elle ne voit plus la ferme, elle garde sa casquette « Moi »', NOT EXISTS (SELECT 1 FROM org.membres WHERE entreprise_id = 'ae000000-0000-0000-0000-000000000001' AND user_id = auth.uid()) AND EXISTS (SELECT 1 FROM personne.foyers) AND EXISTS (SELECT 1 FROM personne.mes_missions()));

-- Un visiteur sans compte ne lit rien de tout cela.
RESET role;
SELECT vrai('un visiteur n''a aucun accès', NOT has_schema_privilege('anon', 'reseau', 'USAGE') AND NOT has_schema_privilege('anon', 'personne', 'USAGE'));
\o
SELECT 'TOUS LES TYPES ET CAS MIXTES : TOUT EST VERT';
