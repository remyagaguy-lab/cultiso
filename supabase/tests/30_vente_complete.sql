-- Histoire 6.1 de la carte des interactions : une tomate en terre, vendue avant d'être récoltée, livrée, pesée, comptée.
-- Acteurs : V vendeur (ferme), A acheteur professionnel (restaurant), M ménage, D directeur de société de livraison, L et K livreurs, T étranger.
\set ON_ERROR_STOP on
CREATE SCHEMA essai;
GRANT USAGE ON SCHEMA essai TO authenticated, anon;
CREATE TABLE essai.v (cle TEXT PRIMARY KEY, id TEXT);
GRANT ALL ON essai.v TO authenticated, anon;
CREATE FUNCTION essai.moi(n INT) RETURNS VOID LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-00000000000' || n, false); $$;
CREATE FUNCTION essai.val(c TEXT) RETURNS UUID LANGUAGE sql AS $$ SELECT id::UUID FROM essai.v WHERE cle = c $$;
CREATE FUNCTION essai.vrai(b BOOLEAN, m TEXT) RETURNS VOID LANGUAGE plpgsql AS $$ BEGIN IF b IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC : %', m; END IF; END $$;
CREATE FUNCTION essai.refuse(q TEXT, motif TEXT, m TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN
    IF SQLERRM ILIKE '%' || motif || '%' THEN RETURN; END IF;
    RAISE EXCEPTION 'ÉCHEC : % (refus inattendu : %)', m, SQLERRM;
  END;
  RAISE EXCEPTION 'ÉCHEC : % (accepté)', m;
END $$;

INSERT INTO auth.users (id, email) SELECT ('e0000000-0000-0000-0000-00000000000' || n)::UUID, 'vente' || n || '@test.local' FROM generate_series(1, 7) n;
INSERT INTO ref.produits (code, nom, categorie, unite_defaut) VALUES ('tomate_essai', 'Tomate essai', 'produit_vegetal', 'kg') ON CONFLICT DO NOTHING;
INSERT INTO essai.v SELECT 'tomate', id FROM ref.produits WHERE code = 'tomate_essai';
INSERT INTO org.entreprises (id, nom, statut) VALUES ('e1000000-0000-0000-0000-000000000001', 'Ferme V', 'active'), ('e1000000-0000-0000-0000-000000000002', 'Restaurant A', 'active'),
  ('e1000000-0000-0000-0000-000000000003', 'Courses D', 'active');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'proprietaire'),
  ('e1000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'proprietaire'), ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000004', 'proprietaire'),
  ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005', 'ouvrier'), ('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000006', 'ouvrier');
UPDATE socle.evenements SET traite_le = now() WHERE traite_le IS NULL;

SELECT essai.vrai(socle.code_court(47.365590, 8.524997) = '8FVC9G8F+6X', 'code court conforme au vecteur public');

-- 1. La ferme : un site, un cycle, un lieu qui naît tout seul.
SET ROLE authenticated;
SELECT essai.moi(1);
INSERT INTO exploitation.sites (id, entreprise_id, nom, type_site, position, ville) VALUES ('e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'Champ du bas', 'parcelle', 'POINT(1.20 6.20)', 'Lomé');
SELECT essai.vrai((SELECT code_court IS NOT NULL AND nature = 'parcelle' FROM socle.lieux WHERE site_id = 'e2000000-0000-0000-0000-000000000001'), 'le site a son lieu');
UPDATE exploitation.sites SET nom = 'Champ du haut' WHERE id = 'e2000000-0000-0000-0000-000000000001';
SELECT essai.vrai((SELECT nom = 'Champ du haut' FROM socle.lieux WHERE site_id = 'e2000000-0000-0000-0000-000000000001'), 'le lieu suit le site');
SELECT essai.refuse($q$UPDATE socle.lieux SET nom = 'x' WHERE site_id = 'e2000000-0000-0000-0000-000000000001'$q$, 'Gestion', 'le lieu d''un site ne se renomme pas ailleurs');
INSERT INTO exploitation.activites (id, entreprise_id, type_activite, libre, libelle) VALUES ('e3000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'vegetal', true, 'Tomate');
INSERT INTO exploitation.cycles (id, entreprise_id, activite_id, nom, statut, debut) VALUES ('e4000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'e3000000-0000-0000-0000-000000000001', 'Tomate 1', 'en_cours', current_date - 60);
INSERT INTO marche.boutiques (entreprise_id, adresse, nom, ville, lieu_retrait_id, ouverte)
SELECT 'e1000000-0000-0000-0000-000000000001', 'ferme-v', 'Ferme V', 'Lomé', id, true FROM socle.lieux WHERE site_id = 'e2000000-0000-0000-0000-000000000001';
SELECT essai.refuse($q$UPDATE marche.boutiques SET verifiee_le = now()$q$, 'permission denied', 'un vendeur ne se vérifie pas lui-même');

-- 2. Un traitement bloque la vente jusqu'à la date permise.
INSERT INTO ops.delais_recolte (entreprise_id, cycle_id, produit, applique_le, delai_jours, source) VALUES
  ('e1000000-0000-0000-0000-000000000001', 'e4000000-0000-0000-0000-000000000001', 'Traitement essai', current_date - 4, 7, 'étiquette du produit');
SELECT essai.refuse(format($q$SELECT marche.publier_offre('e1000000-0000-0000-0000-000000000001', '{"cycle_id":"e4000000-0000-0000-0000-000000000001","produit_id":"%s","titre":"Tomates","unite":"kg","prix_unitaire":500,"quantite":200,"disponible_le":"%s"}')$q$,
  essai.val('tomate'), current_date + 1), 'DELAI_RECOLTE', 'vente bloquée par le délai');
INSERT INTO essai.v SELECT 'offre', marche.publier_offre('e1000000-0000-0000-0000-000000000001', jsonb_build_object('cycle_id', 'e4000000-0000-0000-0000-000000000001', 'produit_id', essai.val('tomate'),
  'titre', 'Tomates', 'unite', 'kg', 'prix_unitaire', 500, 'paliers', '[{"a_partir_de":50,"prix":450}]'::JSONB, 'quantite', 200, 'disponible_le', current_date + 5, 'livraison', true, 'minimum', 5));
SELECT essai.refuse(format($q$SELECT marche.publier_offre('e1000000-0000-0000-0000-000000000001', '{"cycle_id":"e4000000-0000-0000-0000-000000000001","produit_id":"%s","titre":"Tomates","unite":"kg","prix_unitaire":500,"quantite":10,"disponible_le":"%s"}')$q$,
  essai.val('tomate'), current_date + 5), 'uq_offre_recolte', 'même récolte publiée deux fois');

-- 3. Marché fermé : personne ne voit ni ne commande.
SET ROLE anon;
SELECT essai.vrai((SELECT count(*) = 0 FROM marche.offres), 'drapeau fermé : aucune offre publique');
RESET ROLE;
UPDATE socle.drapeaux SET actif = true WHERE cle IN ('marche.acheter', 'marche.livraison');
SET ROLE anon;
SELECT essai.vrai((SELECT count(*) = 0 FROM marche.offres), 'boutique non vérifiée : aucune offre publique');
RESET ROLE;
UPDATE marche.boutiques SET verifiee_le = now();
SET ROLE anon;
SELECT essai.vrai((SELECT count(*) = 1 FROM marche.offres), 'offre publique');
SELECT essai.refuse('SELECT count(*) FROM marche.commandes', 'permission denied', 'un visiteur ne lit pas les commandes');
SET ROLE authenticated;

-- 4. La société de livraison : le tarif vient d'elle, la vérification de Cultiso.
SELECT essai.moi(4);
INSERT INTO livraison.societes (entreprise_id, tarif_base, tarif_km) VALUES ('e1000000-0000-0000-0000-000000000003', 300, 100);
SELECT essai.refuse($q$UPDATE livraison.societes SET statut = 'active'$q$, 'permission denied', 'une société ne s''active pas elle-même');
SELECT livraison.ajouter_zone('e1000000-0000-0000-0000-000000000003', 'Lomé', 6.2, 1.2, 30) \g /dev/null
INSERT INTO livraison.vehicules (id, entreprise_id, type, charge_max_kg) VALUES ('e5000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000003', 'tricycle', 300);
INSERT INTO essai.v SELECT 'L', livraison.inscrire_livreur('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000005', 'Livreur L', 'e5000000-0000-0000-0000-000000000001', true);
INSERT INTO essai.v SELECT 'K', livraison.inscrire_livreur('e1000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000006', 'Livreur K', 'e5000000-0000-0000-0000-000000000001', true);
SELECT essai.moi(5);
SELECT essai.refuse($q$SELECT livraison.changer_service(essai.val('L'), 'en_service', 6.2, 1.2)$q$, 'vérifiée', 'double vérification du livreur');

-- 5. Deux acheteurs commandent ; le même panier renvoyé ne compte pas deux fois ; la jauge tient.
SELECT essai.moi(2);
INSERT INTO essai.v SELECT 'lieuA', socle.enregistrer_lieu('Cuisine', 'adresse', 6.25, 1.22, 8, 'Lomé', 'Bè', 'Portail bleu', 'e1000000-0000-0000-0000-000000000002');
SELECT essai.refuse(format($q$SELECT marche.commander(gen_random_uuid(), '[{"offre":"%s","quantite":100}]', 'livraison', essai.val('lieuA'), 'e1000000-0000-0000-0000-000000000002')$q$, essai.val('offre')), 'LIVRAISON_IMPOSSIBLE', 'pas de société active');
RESET ROLE;
UPDATE livraison.societes SET statut = 'active';
UPDATE livraison.livreurs SET verifie_cultiso_le = now();
SET ROLE authenticated;
SELECT essai.vrai((SELECT count(*) = 1 AND min(prix) > 300 FROM livraison.estimer('e1000000-0000-0000-0000-000000000001', essai.val('lieuA'), 100)), 'les frais sont connus avant de commander');
INSERT INTO essai.v SELECT 'cA', id FROM marche.commander('e6000000-0000-0000-0000-000000000001', jsonb_build_array(jsonb_build_object('offre', essai.val('offre'), 'quantite', 100)), 'livraison', essai.val('lieuA'), 'e1000000-0000-0000-0000-000000000002');
SELECT essai.vrai((SELECT id = essai.val('cA') FROM marche.commander('e6000000-0000-0000-0000-000000000001', jsonb_build_array(jsonb_build_object('offre', essai.val('offre'), 'quantite', 100)), 'livraison', essai.val('lieuA'), 'e1000000-0000-0000-0000-000000000002')), 'panier renvoyé : même commande');
SELECT essai.vrai((SELECT prix_unitaire = 450 FROM marche.commande_lignes), 'prix par quantité');
SELECT essai.vrai((SELECT frais_livraison > 300 FROM marche.commandes), 'frais inscrits sur la commande');
SELECT essai.moi(3);
SELECT essai.vrai((SELECT count(*) = 0 FROM marche.commandes), 'un autre client ne voit pas la commande');
SELECT essai.refuse(format($q$SELECT marche.commander(gen_random_uuid(), '[{"offre":"%s","quantite":101}]', 'retrait')$q$, essai.val('offre')), 'JAUGE', 'on ne vend pas plus que promis');
SELECT essai.refuse(format($q$SELECT marche.commander(gen_random_uuid(), '[{"offre":"%s","quantite":2}]', 'retrait')$q$, essai.val('offre')), 'MINIMUM', 'quantité minimale');
INSERT INTO essai.v SELECT 'cM', id FROM marche.commander(gen_random_uuid(), jsonb_build_array(jsonb_build_object('offre', essai.val('offre'), 'quantite', 100)), 'retrait');
SELECT essai.vrai((SELECT statut = 'epuisee' FROM marche.offres), 'tout est réservé');
SELECT essai.moi(1);
SELECT essai.refuse(format($q$SELECT marche.commander(gen_random_uuid(), '[{"offre":"%s","quantite":5}]', 'retrait')$q$, essai.val('offre')), 'plus en vente', 'offre épuisée');

-- 6. Le vendeur confirme ; la pluie décale ; la récolte est plus faible : chacun a sa part.
SELECT marche.confirmer_commande(essai.val('cA')) \g /dev/null
SELECT marche.confirmer_commande(essai.val('cM')) \g /dev/null
SELECT essai.refuse($q$SELECT marche.preparer_commande(essai.val('cA'))$q$, 'RECOLTE_ATTENDUE', 'rien ne part sans lot réel');
SELECT essai.moi(2);
SELECT essai.vrai(marche.adresse_retrait(essai.val('cA')) IS NULL, 'pas d''adresse de retrait pour une livraison');
SELECT essai.moi(3);
SELECT essai.vrai(marche.adresse_retrait(essai.val('cM')) ->> 'nom' = 'Champ du haut', 'adresse de retrait visible après confirmation');
SELECT essai.vrai((SELECT count(*) = 1 FROM marche.catalogue WHERE vendeur = 'Ferme V' AND reste = 0), 'catalogue lisible');
SELECT essai.moi(1);
SELECT essai.vrai(marche.decaler_recolte(essai.val('offre'), current_date + 8) = 2, 'deux acheteurs touchés par le retard');
SELECT essai.refuse($q$SELECT * FROM socle.traiter_evenements(10)$q$, 'permission denied', 'le relais est réservé au service');
RESET ROLE;
SELECT essai.vrai((SELECT en_erreur = 0 AND traites > 0 FROM socle.traiter_evenements(500)), 'le relais passe sans erreur');
SET ROLE authenticated;
SELECT essai.moi(3);
SELECT essai.vrai((SELECT count(*) = 1 FROM compte.notifications WHERE type = 'recolte.decalee'), 'l''acheteur est prévenu du retard');
SELECT essai.moi(1);
DELETE FROM ops.delais_recolte;
INSERT INTO ops.lots (id, entreprise_id, produit_id, code, origine, cycle_id) SELECT 'e7000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', essai.val('tomate'), 'TOM-1', 'recolte', 'e4000000-0000-0000-0000-000000000001';
INSERT INTO ops.operations (id, entreprise_id, type_operation, libelle, activite_id, cycle_id) VALUES ('e8000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'recolte', 'Récolte', 'e3000000-0000-0000-0000-000000000001', 'e4000000-0000-0000-0000-000000000001');
INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id) SELECT 'e1000000-0000-0000-0000-000000000001', 'e8000000-0000-0000-0000-000000000001', 'entree', 'quantite', 160, 'kg', essai.val('tomate'), 'e7000000-0000-0000-0000-000000000001';
SELECT essai.refuse($q$SELECT marche.confirmer_recolte(essai.val('offre'), 'e7000000-0000-0000-0000-000000000001', 170)$q$, 'STOCK_INSUFFISANT', 'on ne confirme pas plus que pesé');
SELECT essai.vrai(marche.confirmer_recolte(essai.val('offre'), 'e7000000-0000-0000-0000-000000000001', 160) = 0.8, 'part de 80 %');
SELECT essai.vrai((SELECT bool_and(quantite = 80 AND quantite_commandee = 100) FROM marche.commande_lignes), 'chaque commande ramenée à 80 kg');
SELECT essai.refuse(format($q$SELECT marche.publier_offre('e1000000-0000-0000-0000-000000000001', '{"lot_id":"e7000000-0000-0000-0000-000000000001","titre":"Encore","unite":"kg","prix_unitaire":500,"quantite":1}')$q$), 'STOCK_INSUFFISANT', 'un lot déjà promis ne se revend pas');

-- 7. Prête alors que personne n'est en service : la course attend, la société est prévenue une seule fois.
SELECT essai.moi(1); SELECT marche.preparer_commande(essai.val('cA')) \g /dev/null
RESET ROLE;
SELECT essai.vrai((SELECT en_erreur = 0 FROM socle.traiter_evenements(500)), 'relais après « prête »');
SELECT essai.vrai((SELECT statut = 'a_attribuer' FROM livraison.courses), 'la course attend un livreur');
SELECT essai.vrai(livraison.relancer_propositions() = 0, 'rien à proposer sans livreur');
SET ROLE authenticated;
-- Deux livreurs arrivent : la course repart toute seule. K ne répond pas à temps, L accepte.
SELECT essai.moi(5); SELECT livraison.changer_service(essai.val('L'), 'en_service', 6.30, 1.20) \g /dev/null
SELECT essai.moi(6); SELECT livraison.changer_service(essai.val('K'), 'en_service', 6.21, 1.20) \g /dev/null
RESET ROLE;
SELECT essai.vrai(livraison.relancer_propositions() = 1, 'la course repart quand un livreur prend son service');
SELECT essai.vrai((SELECT count(*) = 1 FROM socle.evenements WHERE type = 'course.sans_livreur'), 'une seule alerte « sans livreur »');
INSERT INTO essai.v SELECT 'course', id FROM livraison.courses;
SELECT essai.vrai((SELECT livreur_id = essai.val('K') FROM livraison.propositions), 'le plus proche est appelé en premier');
SET ROLE authenticated;
SELECT essai.moi(5);
SELECT essai.refuse($q$SELECT livraison.repondre(essai.val('course'), true)$q$, 'proposée', 'L ne prend pas la course proposée à K');
SELECT essai.moi(6);
SELECT essai.vrai(livraison.feuille_de_route(essai.val('course')) -> 'remise' ->> 'repere' IS NULL, 'avant d''accepter, pas d''adresse précise');
RESET ROLE;
UPDATE livraison.propositions SET expire_le = now() - interval '1 second';
SELECT essai.vrai(livraison.relancer_propositions() = 1, 'la proposition passe au suivant');
SET ROLE authenticated;
SELECT essai.vrai(livraison.repondre(essai.val('course'), true) = 'trop_tard', 'K répond trop tard');
SELECT essai.moi(5);
SELECT essai.vrai(livraison.repondre(essai.val('course'), true) = 'acceptee', 'L accepte');
SELECT essai.vrai(livraison.feuille_de_route(essai.val('course')) -> 'remise' ->> 'repere' = 'Portail bleu', 'après acceptation, l''adresse est visible');
SELECT essai.vrai(livraison.mon_code(essai.val('course')) IS NULL, 'le livreur ne lit pas les codes');
SELECT essai.refuse('SELECT * FROM livraison.codes', 'permission denied', 'la table des codes est fermée');
SELECT essai.refuse($q$SELECT livraison.changer_service(essai.val('L'), 'hors_service')$q$, 'Termine', 'pas d''arrêt en pleine course');

-- 8. Les preuves : code faux compté, code juste, renvoi sans doublon, adresse à corriger.
SELECT essai.vrai(livraison.prouver(essai.val('course'), 'enlevement', 'zzzz') = '{"ok": false, "restant": 4}', 'un code faux coûte un essai');
SELECT essai.moi(1);
INSERT INTO essai.v SELECT 'code1', livraison.mon_code(essai.val('course'));
SELECT essai.moi(5);
SELECT essai.refuse($q$SELECT livraison.prouver(essai.val('course'), 'remise', '0000')$q$, 'étape', 'pas de remise avant l''enlèvement');
SELECT essai.vrai((livraison.prouver(essai.val('course'), 'enlevement', (SELECT id FROM essai.v WHERE cle = 'code1'), '{"poids_kg": 80}') ->> 'ok')::BOOLEAN, 'enlèvement prouvé');
SELECT essai.vrai((livraison.prouver(essai.val('course'), 'enlevement', 'peu importe') ->> 'deja')::BOOLEAN, 'preuve renvoyée : sans effet');
SELECT livraison.signaler(essai.val('course'), 'retard', false, NULL, NULL, 'e9000000-0000-0000-0000-000000000002') FROM generate_series(1, 2) \g /dev/null
RESET ROLE;
SELECT essai.vrai((SELECT count(*) = 1 FROM livraison.etapes WHERE etape = 'incident'), 'le même retard renvoyé ne compte qu''une fois');
SET ROLE authenticated;
SELECT essai.moi(2);
SELECT essai.vrai(livraison.suivre(essai.val('cA')) -> 'position' ->> 'lat' IS NOT NULL, 'le client suit la position');
SELECT essai.refuse($q$SELECT marche.receptionner(essai.val('cA'))$q$, 'pas encore', 'pas de réception avant la remise');
INSERT INTO essai.v SELECT 'code2', livraison.mon_code(essai.val('course'));
SELECT essai.moi(5);
SELECT essai.vrai((livraison.prouver(essai.val('course'), 'remise', (SELECT id FROM essai.v WHERE cle = 'code2'), jsonb_build_object('lat', 6.251, 'lng', 1.22, 'encaisse', 0)) ->> 'ok')::BOOLEAN, 'remise prouvée');
SELECT essai.vrai(livraison.feuille_de_route(essai.val('course')) -> 'remise' ->> 'repere' IS NULL, 'après la remise, l''adresse disparaît');
SELECT essai.moi(2);
SELECT essai.vrai(livraison.suivre(essai.val('cA')) ->> 'position' IS NULL, 'après la remise, la position n''est plus partagée');

-- 9. La réception écrit les deux côtés, une seule fois.
SELECT essai.vrai(marche.receptionner(essai.val('cA'), (SELECT jsonb_build_object(id, 78) FROM marche.commande_lignes)) = 'recue', 'petit écart accepté');
SELECT essai.vrai(marche.receptionner(essai.val('cA')) = 'recue', 'réception renvoyée');
SELECT essai.vrai((SELECT quantite_base = 78 FROM ops.stocks WHERE entreprise_id = 'e1000000-0000-0000-0000-000000000002' AND produit_id = essai.val('tomate')), 'le stock de l''acheteur monte de 78 kg');
SELECT essai.vrai((SELECT count(*) = 1 FROM ops.operations WHERE entreprise_id = 'e1000000-0000-0000-0000-000000000002' AND type_operation = 'achat'), 'un seul achat chez l''acheteur');
SELECT essai.moi(1);
SELECT essai.vrai((SELECT quantite_base = 82 FROM ops.stocks WHERE entreprise_id = 'e1000000-0000-0000-0000-000000000001' AND produit_id = essai.val('tomate')), 'le stock du vendeur baisse de 78 kg');
SELECT essai.vrai((SELECT count(*) = 1 AND min(cycle_id::TEXT) = 'e4000000-0000-0000-0000-000000000001' FROM ops.operations WHERE type_operation = 'vente'), 'une vente, rattachée à la campagne');
SELECT essai.refuse($q$SELECT marche.enregistrer_reglement(essai.val('cA'), 99999999)$q$, 'MONTANT', 'on ne règle pas plus que dû');
SELECT essai.vrai(marche.enregistrer_reglement(essai.val('cA'), 100, NULL, 'e9000000-0000-0000-0000-000000000001') = 35000, 'un acompte');
SELECT essai.vrai(marche.enregistrer_reglement(essai.val('cA'), 100, NULL, 'e9000000-0000-0000-0000-000000000001') = 35000, 'le même argent renvoyé après une coupure ne compte qu''une fois');
SELECT essai.vrai(marche.enregistrer_reglement(essai.val('cA'), 35000) = 0, 'réglé : 78 x 450');
SELECT essai.vrai((SELECT sum(montant) = 35100 AND count(*) = 2 FROM ops.operations WHERE type_operation = 'encaissement'), 'l''encaissement est écrit');
-- L'argent pris par le livreur est soldé quand le vendeur note l'avoir reçu.
RESET ROLE;
UPDATE livraison.courses SET encaisse = 35100 WHERE id = essai.val('course');
SELECT essai.vrai((SELECT en_erreur = 0 FROM socle.traiter_evenements(500)), 'relais après le règlement');
SELECT essai.vrai((SELECT reverse_le IS NOT NULL FROM livraison.courses WHERE id = essai.val('course')), 'la société ne doit plus rien');
SET ROLE authenticated; SELECT essai.moi(1);

-- 10. Le ménage retire sur place ; un gros écart attend l'accord du vendeur.
SELECT marche.preparer_commande(essai.val('cM')) \g /dev/null
SELECT essai.moi(3);
SELECT essai.vrai(marche.receptionner(essai.val('cM'), (SELECT jsonb_build_object(id, 50) FROM marche.commande_lignes)) = 'ecart', 'gros écart signalé');
SELECT essai.refuse($q$SELECT marche.accepter_ecart(essai.val('cM'))$q$, 'introuvable', 'l''acheteur n''accepte pas son propre écart');
SELECT essai.moi(1);
SELECT marche.accepter_ecart(essai.val('cM')) \g /dev/null
SELECT essai.vrai((SELECT quantite_base = 32 FROM ops.stocks WHERE entreprise_id = 'e1000000-0000-0000-0000-000000000001' AND produit_id = essai.val('tomate')), 'stock final : 160 - 78 - 50');
SELECT essai.vrai((SELECT vendue = 128 AND reservee = 0 AND statut = 'publiee' FROM marche.offres), 'le reste redevient vendable');
SELECT essai.moi(3);
INSERT INTO marche.avis (commande_id, vendeur_id, auteur_id, note) VALUES (essai.val('cM'), 'e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003', 4);

-- 10 bis. Peser une autre récolte en un geste ; la même pesée renvoyée ne compte pas deux fois.
SELECT essai.moi(1);
SELECT marche.entrer_lot('e7000000-0000-0000-0000-000000000009', 'e1000000-0000-0000-0000-000000000001', essai.val('tomate'), 40, 'kg', 'e4000000-0000-0000-0000-000000000001') FROM generate_series(1, 2) \g /dev/null
SELECT essai.vrai((SELECT reste = 40 FROM marche.lots_vendables('e1000000-0000-0000-0000-000000000001') WHERE lot_id = 'e7000000-0000-0000-0000-000000000009'), 'pesée comptée une fois');
SELECT essai.vrai((SELECT count(*) = 1 FROM marche.lots_vendables('e1000000-0000-0000-0000-000000000001')), 'un lot tout promis n''est plus proposé');
SELECT marche.publier_offre('e1000000-0000-0000-0000-000000000001', '{"id":"e9000000-0000-0000-0000-000000000003","lot_id":"e7000000-0000-0000-0000-000000000009","titre":"Dix kilos","unite":"kg","prix_unitaire":500,"quantite":10}') FROM generate_series(1, 2) \g /dev/null
SELECT essai.vrai((SELECT reste = 30 FROM marche.lots_vendables('e1000000-0000-0000-0000-000000000001')), 'la même offre renvoyée n''est publiée qu''une fois');
SELECT marche.changer_statut_offre('e9000000-0000-0000-0000-000000000003', 'retiree') \g /dev/null
SELECT essai.moi(3);
SELECT essai.vrai((SELECT count(*) = 0 FROM marche.lots_vendables('e1000000-0000-0000-0000-000000000001')), 'les lots restent privés');
SELECT essai.refuse($q$SELECT marche.entrer_lot(gen_random_uuid(), 'e1000000-0000-0000-0000-000000000001', essai.val('tomate'), 40, 'kg')$q$, 'saisir', 'un étranger n''entre pas de stock');

SELECT essai.moi(2);
SELECT marche.entrer_lot('e7000000-0000-0000-0000-00000000000a', 'e1000000-0000-0000-0000-000000000002', essai.val('tomate'), 12, 'kg') \g /dev/null
SELECT essai.vrai((SELECT count(*) = 1 FROM ops.operations WHERE type_operation = 'inventaire'), 'un stock déjà là se déclare');

-- 11. L'étranger ne voit rien ; le relais finit sans erreur ; l'adresse à corriger est signalée.
SELECT essai.moi(7);
SELECT essai.vrai((SELECT count(*) = 0 FROM marche.commandes) AND (SELECT count(*) = 0 FROM livraison.courses) AND (SELECT count(*) = 0 FROM livraison.livreurs) AND (SELECT count(*) = 0 FROM socle.lieux) AND (SELECT count(*) = 0 FROM livraison.etapes), 'un étranger ne voit rien');
SELECT essai.vrai(livraison.suivre(essai.val('cA')) IS NULL, 'un étranger ne suit pas une course');
RESET ROLE;
SELECT essai.vrai((SELECT en_erreur = 0 FROM socle.traiter_evenements(500)), 'relais final sans erreur');
SELECT essai.vrai((SELECT count(*) = 1 FROM compte.notifications WHERE type = 'lieu.a_corriger' AND user_id = 'e0000000-0000-0000-0000-000000000002'), 'adresse à corriger proposée à l''acheteur');
SELECT essai.vrai(NOT EXISTS (SELECT 1 FROM socle.evenements WHERE traite_le IS NULL), 'aucun signal en attente');
\echo VENTE COMPLÈTE : TOUT EST VERT
