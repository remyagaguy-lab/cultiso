-- La mesure d'un terrain : marge gardée, envoi répété sans doublon, contour croisé refusé, contrôle au décamètre, cloisonnement.
\set ON_ERROR_STOP on
CREATE SCHEMA essai; GRANT USAGE ON SCHEMA essai TO authenticated;
CREATE FUNCTION essai.moi(n INT) RETURNS VOID LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-00000000000' || n, false); $$;
CREATE FUNCTION essai.vrai(b BOOLEAN, m TEXT) RETURNS VOID LANGUAGE plpgsql AS $$ BEGIN IF b IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC : %', m; END IF; END $$;
CREATE FUNCTION essai.refuse(q TEXT, motif TEXT, m TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN IF SQLERRM ILIKE '%' || motif || '%' THEN RETURN; END IF; RAISE EXCEPTION 'ÉCHEC : % (refus inattendu : %)', m, SQLERRM; END;
  RAISE EXCEPTION 'ÉCHEC : % (accepté)', m;
END $$;
INSERT INTO auth.users (id, email) SELECT ('e0000000-0000-0000-0000-00000000000' || n)::UUID, 'mesure' || n || '@test.local' FROM generate_series(1, 3) n;
INSERT INTO org.entreprises (id, nom, statut) VALUES ('e1000000-0000-0000-0000-000000000001', 'Ferme M', 'active');
INSERT INTO org.membres (entreprise_id, user_id, role) VALUES ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'proprietaire'),
  ('e1000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'ouvrier');
INSERT INTO exploitation.sites (id, entreprise_id, nom, type_site) VALUES ('e2000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'Champ', 'parcelle');
SET ROLE authenticated;
SELECT essai.moi(1);
CREATE FUNCTION pg_temp.carre() RETURNS JSONB LANGUAGE sql AS $$ SELECT '{"type":"Polygon","coordinates":[[[1.2,6.2],[1.2009035,6.2],[1.2009035,6.2009044],[1.2,6.2009044],[1.2,6.2]]]}'::jsonb $$;
SELECT essai.vrai(exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001', 'gps_coins', pg_temp.carre(), NULL, 3, 0.055, '[]', 'e4000000-0000-0000-0000-000000000001') BETWEEN 0.99 AND 1.01, 'un hectare mesuré');
SELECT exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001', 'gps_coins', pg_temp.carre(), NULL, 3, 0.055, '[]', 'e4000000-0000-0000-0000-000000000001');
SELECT essai.vrai((SELECT count(*) = 1 AND bool_and(actuelle) AND max(marge_ha) = 0.055 FROM exploitation.mesures_terrain), 'envoi répété : une seule mesure, avec sa marge');
SELECT essai.refuse($q$SELECT exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001','gps_marche','{"type":"Polygon","coordinates":[[[1.2,6.2],[1.201,6.201],[1.201,6.2],[1.2,6.201],[1.2,6.2]]]}')$q$, 'recoupe', 'contour croisé');
SELECT exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001', 'decametre', NULL, 1.02);
SELECT essai.vrai((SELECT surface_ha BETWEEN 0.99 AND 1.01 FROM exploitation.sites), 'le décamètre contrôle, il ne remplace pas le contour');
SELECT exploitation.definir_contour_site('e2000000-0000-0000-0000-000000000001', '{"type":"Polygon","coordinates":[[[1.2,6.2],[1.202,6.2],[1.202,6.201],[1.2,6.2]]]}');
SELECT essai.vrai((SELECT NOT bool_or(actuelle) FROM exploitation.mesures_terrain), 'contour changé : l''ancienne marge ne s''affiche plus');
SELECT essai.refuse($q$UPDATE exploitation.mesures_site SET surface_ha = 9$q$, 'permission', 'une mesure ne se corrige pas');
-- Découper : deux moitiés, rattachées au terrain, une seule fois même si l'envoi se répète.
SELECT exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001', 'gps_tour', pg_temp.carre(), NULL, 3, 0.008);
CREATE FUNCTION pg_temp.bande(a NUMERIC, b NUMERIC) RETURNS JSONB LANGUAGE sql AS $$
  SELECT jsonb_build_object('nom', 'Bande ' || a, 'geometrie', jsonb_build_object('type', 'Polygon', 'coordinates', jsonb_build_array(jsonb_build_array(
    jsonb_build_array(a, 6.2), jsonb_build_array(b, 6.2), jsonb_build_array(b, 6.2009044), jsonb_build_array(a, 6.2009044), jsonb_build_array(a, 6.2))))) $$;
SELECT essai.vrai(exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000001',
  jsonb_build_array(pg_temp.bande(1.2, 1.20045175), pg_temp.bande(1.20045175, 1.2009035))) = 2, 'deux parcelles');
SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000001',
  jsonb_build_array(pg_temp.bande(1.2, 1.20045175), pg_temp.bande(1.20045175, 1.2009035)));
SELECT essai.vrai((SELECT count(*) = 2 AND bool_and(surface_ha BETWEEN 0.49 AND 0.51 AND type_site = 'parcelle') FROM exploitation.sites
  WHERE parent_id = 'e2000000-0000-0000-0000-000000000001'), 'deux moitiés, sans doublon');
SELECT essai.refuse(format($q$SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', gen_random_uuid(), %L, true)$q$,
  jsonb_build_array(pg_temp.bande(1.2, 1.2008), pg_temp.bande(1.2002, 1.2009035))), 'recouvrent', 'deux parcelles sur la même terre');
SELECT essai.refuse(format($q$SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', gen_random_uuid(), %L, true)$q$,
  jsonb_build_array(pg_temp.bande(1.2, 1.2004), pg_temp.bande(1.2004, 1.2015))), 'sort du terrain', 'une parcelle chez le voisin');
SELECT essai.vrai((SELECT count(*) = 2 FROM exploitation.sites WHERE parent_id IS NOT NULL), 'un découpage refusé ne laisse rien');
SELECT essai.refuse(format($q$SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', gen_random_uuid(), %L)$q$,
  jsonb_build_array(pg_temp.bande(1.2, 1.2004), pg_temp.bande(1.2004, 1.2009035))), 'déjà découpé en 2', 'un second découpage demande un accord');
SELECT essai.vrai(exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', 'e5000000-0000-0000-0000-000000000002',
  jsonb_build_array(pg_temp.bande(1.2, 1.20045), pg_temp.bande(1.20045, 1.2006), pg_temp.bande(1.2006, 1.2009035)), true) = 3, 'remplacé avec accord');
SELECT essai.vrai((SELECT count(*) = 3 FROM exploitation.sites WHERE parent_id = 'e2000000-0000-0000-0000-000000000001'), 'les anciennes parcelles ont laissé la place');
-- D'où vient la récolte : dans la petite parcelle, au bord, ou ailleurs ; une origine constatée ne se réécrit pas.
RESET ROLE;
INSERT INTO ref.produits (id, code, nom, categorie, unite_defaut) SELECT 'ab000000-0000-0000-0000-000000000031', 'essai_mais', 'Maïs essai', 'produit_vegetal', 'kg';
SET ROLE authenticated;
SELECT marche.entrer_lot(('e6' || n || '00000-0000-0000-0000-000000000001')::UUID, 'e1000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000031', 50, 'kg') FROM generate_series(1, 3) n;
SELECT essai.vrai(marche.situer_lot('e6100000-0000-0000-0000-000000000001', 1.2002, 6.20045, 4) @> '{"constat":"dans","site":"Bande 1.2"}', 'dans la petite parcelle, pas seulement dans le terrain');
SELECT essai.vrai((SELECT s.nom = 'Bande 1.2' FROM ops.lots l JOIN exploitation.sites s ON s.id = l.site_id WHERE l.id = 'e6100000-0000-0000-0000-000000000001'), 'le lot porte sa parcelle');
SELECT essai.vrai(marche.situer_lot('e6100000-0000-0000-0000-000000000001', 1.25, 6.25, 4) @> '{"constat":"dans"}', 'une origine constatée reste');
SELECT essai.vrai(marche.situer_lot('e6200000-0000-0000-0000-000000000001', 1.20002, 6.20045, 4) @> '{"constat":"bord"}', 'à deux mètres du bord, on ne tranche pas');
SELECT essai.vrai(marche.situer_lot('e6300000-0000-0000-0000-000000000001', 1.21, 6.2, 4) @> '{"constat":"hors"}', 'à un kilomètre');
SELECT essai.vrai((SELECT count(*) = 0 FROM ops.lots WHERE site_id IS NOT NULL AND id <> 'e6100000-0000-0000-0000-000000000001'), 'ni bord ni hors ne donnent une origine');
SELECT essai.refuse($q$SELECT marche.situer_lot('e6300000-0000-0000-0000-000000000001', 1.2002, 6.20045, 300)$q$, 'vague', 'une position à 300 m près ne prouve rien');
SELECT essai.refuse(format($q$SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', gen_random_uuid(), %L, true)$q$,
  jsonb_build_array(pg_temp.bande(1.2, 1.2004), pg_temp.bande(1.2004, 1.2009035))), 'servent déjà', 'une parcelle qui a donné une récolte ne disparaît pas');
SELECT essai.refuse($q$UPDATE ops.preuves_lieu SET constat = 'dans'$q$, 'permission', 'une preuve ne se corrige pas');
SELECT essai.moi(3);
SELECT essai.refuse($q$SELECT marche.situer_lot('e6200000-0000-0000-0000-000000000001', 1.2002, 6.20045, 4)$q$, 'situer', 'un étranger');
SELECT essai.vrai((SELECT count(*) = 0 FROM ops.preuves_lieu), 'un étranger ne voit pas où sont les champs');
SELECT essai.moi(1);
SELECT essai.moi(2);
SELECT essai.refuse(format($q$SELECT exploitation.decouper_site('e2000000-0000-0000-0000-000000000001', gen_random_uuid(), %L)$q$,
  jsonb_build_array(pg_temp.bande(1.2, 1.2004), pg_temp.bande(1.2004, 1.2008))), 'gérant', 'l''ouvrier ne découpe pas');
SELECT essai.refuse($q$SELECT exploitation.enregistrer_mesure('e2000000-0000-0000-0000-000000000001', 'decametre', NULL, 2)$q$, 'gérant', 'l''ouvrier ne mesure pas');
SELECT essai.moi(3);
SELECT essai.vrai((SELECT count(*) = 0 FROM exploitation.mesures_site), 'un étranger ne voit rien');
RESET ROLE;
\echo MESURE DU TERRAIN : TOUT EST VERT
