-- Scénario SQL de la géographie et du terrain (migration 20261206100000), voir v03-geographie-terrain-base-locale.test.ts.
-- Joué dans une transaction que le test annule : aucune donnée ne reste dans la base locale.
-- Chaque rôle est simulé comme le fait PostgREST : claims JWT + SET ROLE authenticated, donc la RLS s'applique.
-- Les anciens noms (cultisos, cultiso_members, ateliers) sont utilisés : ils existent avant et après T3.

CREATE SCHEMA geo_test;
GRANT USAGE ON SCHEMA geo_test TO authenticated, service_role;

CREATE FUNCTION geo_test.verifier(p_condition BOOLEAN, p_message TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF p_condition IS NOT TRUE THEN RAISE EXCEPTION 'ECHEC : %', p_message; END IF;
END $$;
CREATE FUNCTION geo_test.id(p_nom TEXT) RETURNS UUID LANGUAGE sql AS $$ SELECT current_setting('geo.' || p_nom)::uuid $$;
CREATE FUNCTION geo_test.agir(p_nom TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', geo_test.id(p_nom), 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
END $$;
CREATE FUNCTION geo_test.service() RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  SET LOCAL ROLE service_role;
END $$;
-- Carré d'environ 1 ha (100 m de côté) près de Kpalimé, décalé de p_dx degrés vers l'est.
CREATE FUNCTION geo_test.carre(p_dx NUMERIC DEFAULT 0, p_cote NUMERIC DEFAULT 0.000905) RETURNS JSONB LANGUAGE sql AS $$
  SELECT jsonb_build_object('type', 'Polygon', 'coordinates', jsonb_build_array(jsonb_build_array(
    jsonb_build_array(0.63 + p_dx, 6.9), jsonb_build_array(0.63 + p_dx + p_cote, 6.9),
    jsonb_build_array(0.63 + p_dx + p_cote, 6.9 + p_cote * 0.9993), jsonb_build_array(0.63 + p_dx, 6.9 + p_cote * 0.9993),
    jsonb_build_array(0.63 + p_dx, 6.9))));
$$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA geo_test TO authenticated, service_role;

DO $$
DECLARE nom TEXT; u UUID;
BEGIN
  FOREACH nom IN ARRAY ARRAY['prop', 'ger', 'ouv', 'compta', 'cons', 'etranger'] LOOP
    u := gen_random_uuid();
    INSERT INTO auth.users (id, aud, role, email) VALUES (u, 'authenticated', 'authenticated', nom || '-' || u || '@cultiso.test');
    PERFORM set_config('geo.' || nom, u::text, true);
  END LOOP;
  INSERT INTO ref.speculations (code, nom, secteur, unite_echelle) VALUES ('test_geo_tomate', 'Test géo tomate', 'vegetal', 'ha');
END $$;

-- 1. Entreprise, équipe, sites, activités.
DO $$
DECLARE ent UUID; autre UUID; s0 UUID; p1 UUID; p2 UUID; b1 UUID; sx UUID; a1 UUID; a2 UUID;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('prop');
  INSERT INTO public.cultisos (user_id, name) VALUES (geo_test.id('prop'), 'Entreprise géo test') RETURNING id INTO ent;
  INSERT INTO public.cultiso_members (cultiso_id, user_id, role) VALUES
    (ent, geo_test.id('ger'), 'gerant'), (ent, geo_test.id('ouv'), 'ouvrier'),
    (ent, geo_test.id('compta'), 'comptable'), (ent, geo_test.id('cons'), 'conseiller');
  INSERT INTO core.sites (entreprise_id, nom, type_site) VALUES (ent, 'Ferme de Kloto', 'ferme') RETURNING id INTO s0;
  INSERT INTO core.sites (entreprise_id, parent_id, nom, type_site) VALUES (ent, s0, 'Parcelle P1', 'parcelle') RETURNING id INTO p1;
  INSERT INTO core.sites (entreprise_id, parent_id, nom, type_site) VALUES (ent, s0, 'Parcelle P2', 'parcelle') RETURNING id INTO p2;
  INSERT INTO core.sites (entreprise_id, parent_id, nom, type_site, latitude, longitude) VALUES (ent, s0, 'Bassin B1', 'bassin', 6.95, 0.64) RETURNING id INTO b1;
  INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, site_id) VALUES (ent, 'test_geo_tomate', 1, 'ha', p1) RETURNING id INTO a1;
  INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, site_id) VALUES (ent, 'test_geo_tomate', 1, 'ha', p2) RETURNING id INTO a2;
  INSERT INTO core.acces_activites (entreprise_id, user_id, activite_id) VALUES (ent, geo_test.id('ouv'), a1);

  RESET ROLE; PERFORM geo_test.agir('etranger');
  INSERT INTO public.cultisos (user_id, name) VALUES (geo_test.id('etranger'), 'Entreprise étrangère géo') RETURNING id INTO autre;
  INSERT INTO core.sites (entreprise_id, nom, type_site) VALUES (autre, 'Champ étranger', 'parcelle') RETURNING id INTO sx;

  PERFORM set_config('geo.ent', ent::text, true);
  PERFORM set_config('geo.p1', p1::text, true);
  PERFORM set_config('geo.p2', p2::text, true);
  PERFORM set_config('geo.b1', b1::text, true);
  PERFORM set_config('geo.sx', sx::text, true);
  PERFORM set_config('geo.a1', a1::text, true);
  PERFORM set_config('geo.a2', a2::text, true);
END $$;

-- 2. Contours.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); p2 UUID := geo_test.id('p2'); b1 UUID := geo_test.id('b1');
  surf NUMERIC; lat NUMERIC; lon NUMERIC; src TEXT; typ TEXT; gj JSONB; code TEXT; maj TIMESTAMPTZ;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('prop');
  surf := core.definir_contour_site(p1, geo_test.carre());
  PERFORM geo_test.verifier(surf BETWEEN 0.98 AND 1.02, 'surface mesurée d''un carré de 100 m : environ 1 ha, obtenu ' || surf);
  SELECT latitude, longitude, source_geometrie, extensions.ST_GeometryType(geometrie), geometrie_maj_le
    INTO lat, lon, src, typ, maj FROM core.sites WHERE id = p1;
  PERFORM geo_test.verifier(lat BETWEEN 6.9 AND 6.901 AND lon BETWEEN 0.63 AND 0.631, 'point de repère déduit du contour');
  PERFORM geo_test.verifier(src = 'dessin' AND typ = 'ST_MultiPolygon' AND maj IS NOT NULL, 'source par défaut, normalisé en MultiPolygon, date de mise à jour');
  gj := core.contour_site(p1);
  PERFORM geo_test.verifier(gj ->> 'type' = 'MultiPolygon', 'lecture du contour en GeoJSON');

  -- Le point déjà saisi n'est pas écrasé.
  PERFORM core.definir_contour_site(b1, geo_test.carre(0.01), 'gps');
  SELECT latitude, source_geometrie INTO lat, src FROM core.sites WHERE id = b1;
  PERFORM geo_test.verifier(lat = 6.95 AND src = 'gps', 'le point saisi reste ; source gps');

  -- Écriture directe en WKT : même contrôle.
  UPDATE core.sites SET geometrie = 'SRID=4326;POLYGON((0.65 6.9,0.651 6.9,0.651 6.901,0.65 6.901,0.65 6.9))', source_geometrie = 'import' WHERE id = b1;
  SELECT surface_mesuree_ha, extensions.ST_GeometryType(geometrie) INTO surf, typ FROM core.sites WHERE id = b1;
  PERFORM geo_test.verifier(surf > 1 AND typ = 'ST_MultiPolygon', 'écriture WKT normalisée et mesurée');

  BEGIN
    PERFORM core.definir_contour_site(p2, '{"type":"Polygon","coordinates":[[[0.63,6.9],[0.631,6.901],[0.631,6.9],[0.63,6.901],[0.63,6.9]]]}'::jsonb); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'contour qui se recoupe refusé : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM core.definir_contour_site(p2, '{"type":"LineString","coordinates":[[0.63,6.9],[0.631,6.901]]}'::jsonb); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'une ligne n''est pas un contour : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM core.definir_contour_site(p2, geo_test.carre(0, 1)); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'surface aberrante (1 degré de côté) refusée : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM core.definir_contour_site(p2, '{"pas":"geojson"}'::jsonb); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'GeoJSON illisible refusé : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE core.sites SET geometrie = 'SRID=4326;POLYGON((0.63 6.9,0.631 6.9,0.631 6.901,0.63 6.9))', source_geometrie = 'mauvaise' WHERE id = p2; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'source de contour inconnue refusée : ' || COALESCE(code, 'aucune erreur'));

  -- Le gérant pose un contour proposé ; l'ouvrier, le comptable et l'étranger ne peuvent pas.
  RESET ROLE; PERFORM geo_test.agir('ger');
  surf := core.definir_contour_site(p2, geo_test.carre(0.002), 'contour_propose');
  PERFORM geo_test.verifier(surf BETWEEN 0.98 AND 1.02, 'le gérant pose le contour de P2');
  FOREACH src IN ARRAY ARRAY['ouv', 'compta', 'etranger'] LOOP
    RESET ROLE; PERFORM geo_test.agir(src);
    BEGIN
      PERFORM core.definir_contour_site(p1, geo_test.carre(0.005)); code := NULL;
    EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
    PERFORM geo_test.verifier(code = '42501', src || ' ne modifie pas un contour : ' || COALESCE(code, 'aucune erreur'));
  END LOOP;
  RESET ROLE; PERFORM geo_test.agir('etranger');
  PERFORM geo_test.verifier(core.contour_site(p1) IS NULL, 'l''étranger ne lit pas le contour');
  RESET ROLE; PERFORM geo_test.agir('ouv');
  PERFORM geo_test.verifier(core.contour_site(p1) IS NOT NULL, 'l''ouvrier lit le contour (l''équipe voit les sites)');

  -- Effacer un contour efface aussi sa surface et sa source.
  RESET ROLE; PERFORM geo_test.agir('prop');
  surf := core.definir_contour_site(b1, NULL);
  SELECT surface_mesuree_ha, source_geometrie, geometrie_maj_le INTO surf, src, maj FROM core.sites WHERE id = b1;
  PERFORM geo_test.verifier(surf IS NULL AND src IS NULL AND maj IS NOT NULL, 'contour effacé proprement');
END $$;

-- 3. Cycles posés sur des sites.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); p2 UUID := geo_test.id('p2'); b1 UUID := geo_test.id('b1');
  sx UUID := geo_test.id('sx'); a1 UUID := geo_test.id('a1'); a2 UUID := geo_test.id('a2');
  c1 UUID; c2 UUID; n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('prop');
  INSERT INTO core.cycles (entreprise_id, activite_id, nom, debut) VALUES (ent, a1, 'Tomate saison 1', DATE '2026-06-01') RETURNING id INTO c1;
  SELECT count(*) INTO n FROM core.cycle_sites WHERE cycle_id = c1 AND site_id = p1;
  PERFORM geo_test.verifier(n = 1, 'le cycle est posé d''office sur le site de son activité');

  RESET ROLE; PERFORM geo_test.agir('ger');
  INSERT INTO core.cycle_sites (entreprise_id, cycle_id, site_id, part_surface_ha) VALUES (ent, c1, p2, 0.5);
  INSERT INTO core.cycles (entreprise_id, activite_id, nom, debut) VALUES (ent, a2, 'Tomate P2', DATE '2026-06-01') RETURNING id INTO c2;
  BEGIN
    INSERT INTO core.cycle_sites (entreprise_id, cycle_id, site_id) VALUES (ent, c1, sx); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code IN ('23503', '42501'), 'un cycle ne se pose pas sur le site d''une autre entreprise : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM core.cycle_sites WHERE cycle_id IN (c1, c2);
  PERFORM geo_test.verifier(n = 2, 'l''ouvrier voit les sites de son cycle seulement : ' || n);
  BEGIN
    INSERT INTO core.cycle_sites (entreprise_id, cycle_id, site_id) VALUES (ent, c1, b1); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''ouvrier ne relie pas cycle et site : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM geo_test.agir('compta');
  SELECT count(*) INTO n FROM core.cycle_sites WHERE cycle_id IN (c1, c2);
  PERFORM geo_test.verifier(n = 3, 'le comptable voit tous les liens');
  RESET ROLE; PERFORM geo_test.agir('cons');
  SELECT count(*) INTO n FROM core.cycle_sites WHERE cycle_id IN (c1, c2);
  PERFORM geo_test.verifier(n = 0, 'le conseiller ne voit rien sans demande');
  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM core.cycle_sites WHERE cycle_id IN (c1, c2);
  PERFORM geo_test.verifier(n = 0, 'isolation : l''étranger ne voit rien');

  -- Historique par parcelle : les cycles successifs d'un site.
  RESET ROLE; PERFORM geo_test.agir('prop');
  SELECT count(*) INTO n FROM core.cycle_sites WHERE site_id = p2;
  PERFORM geo_test.verifier(n = 2, 'P2 porte deux cycles (rotation, activité étalée)');

  PERFORM set_config('geo.c1', c1::text, true);
  PERFORM set_config('geo.c2', c2::text, true);
END $$;

-- 4. Observations.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); p2 UUID := geo_test.id('p2'); b1 UUID := geo_test.id('b1');
  c1 UUID := geo_test.id('c1'); c2 UUID := geo_test.id('c2');
  o1 UUID; osat UUID; o2 UUID; ohist UUID; ofut UUID; n INT; code TEXT; part TEXT; auteur UUID; cyc UUID;
BEGIN
  -- L'ouvrier note la hauteur des plants sur son cycle.
  RESET ROLE; PERFORM geo_test.agir('ouv');
  INSERT INTO terrain.observations (entreprise_id, site_id, cycle_id, grandeur, valeur, unite, observe_le)
    VALUES (ent, p1, c1, 'hauteur_plant_cm', 35, 'cm', TIMESTAMPTZ '2026-07-10 08:00+00') RETURNING id, saisi_par INTO o1, auteur;
  PERFORM geo_test.verifier(auteur = geo_test.id('ouv'), 'l''auteur est noté d''office');
  INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur_texte, observe_le)
    VALUES (ent, p1, 'symptome', 'Feuilles jaunes au bord nord', TIMESTAMPTZ '2026-07-11 08:00+00');
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, cycle_id, grandeur, valeur, observe_le) VALUES (ent, p2, c2, 'hauteur_plant_cm', 20, now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''ouvrier ne saisit pas sur un cycle qu''il ne voit pas : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le, source) VALUES (ent, p1, 'ndvi', 0.7, now(), 'satellite'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'un utilisateur n''écrit pas une donnée satellite : ' || COALESCE(code, 'aucune erreur'));

  -- Contrôles de forme.
  RESET ROLE; PERFORM geo_test.agir('prop');
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, cycle_id, grandeur, valeur, observe_le) VALUES (ent, b1, c1, 'oxygene_mg_l', 5, now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'observation d''un cycle sur un site hors du cycle refusée : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, observe_le) VALUES (ent, p1, 'vide', now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'observation sans valeur refusée');
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le) VALUES (ent, p1, 'NDVI', 1, now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'grandeur hors format refusée');
  INSERT INTO terrain.observations (entreprise_id, site_id, cycle_id, grandeur, valeur, unite, observe_le)
    VALUES (ent, p2, c2, 'hauteur_plant_cm', 22, 'cm', TIMESTAMPTZ '2026-07-10 09:00+00') RETURNING id INTO o2;

  -- Le service écrit les sources automatiques ; rejouer un traitement ne crée pas de doublon.
  RESET ROLE; PERFORM geo_test.service();
  INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le, source, source_ref, fiabilite)
    VALUES (ent, p1, 'ndvi', 0.62, TIMESTAMPTZ '2026-07-12 10:30+00', 'satellite', 'S2B_31NBH_20260712', 0.9) RETURNING id INTO osat;
  BEGIN
    INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le, source, source_ref)
      VALUES (ent, p1, 'ndvi', 0.61, TIMESTAMPTZ '2026-07-12 10:30+00', 'satellite', 'S2B_31NBH_20260712'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23505', 'ingestion idempotente : doublon refusé : ' || COALESCE(code, 'aucune erreur'));
  INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, unite, observe_le, source, source_ref)
    VALUES (ent, p1, 'ndvi', 0.55, NULL, TIMESTAMPTZ '2019-07-15 10:30+00', 'satellite', 'S2A_31NBH_20190715') RETURNING id INTO ohist;
  INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, observe_le, source, source_ref)
    VALUES (ent, p1, 'pluie_prevue_mm', 12, TIMESTAMPTZ '2031-05-01 00:00+00', 'modele', 'ecmwf_test') RETURNING id INTO ofut;
  SELECT tableoid::regclass::text INTO part FROM terrain.observations WHERE id = ohist;
  PERFORM geo_test.verifier(part = 'terrain.observations_201901_202001', 'historique rangé dans la partition de son année : ' || part);
  SELECT tableoid::regclass::text INTO part FROM terrain.observations WHERE id = o1;
  PERFORM geo_test.verifier(part = 'terrain.observations_202607_202608', 'saison rangée dans la partition du mois : ' || part);
  SELECT tableoid::regclass::text INTO part FROM terrain.observations WHERE id = ofut;
  PERFORM geo_test.verifier(part = 'terrain.observations_defaut', 'hors plage : partition par défaut : ' || part);
  PERFORM geo_test.verifier(terrain.preparer_partitions(3) = 3, 'le service prépare les partitions à venir');

  -- Lecture selon le rôle.
  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM terrain.observations WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 5, 'l''ouvrier voit les observations de son cycle et des sites, pas celles du cycle P2 : ' || n);
  BEGIN
    PERFORM count(*) FROM terrain.observations_defaut; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'pas d''accès direct à une partition : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM terrain.preparer_partitions(1); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'un utilisateur ne crée pas de partition : ' || COALESCE(code, 'aucune erreur'));
  RESET ROLE; PERFORM geo_test.agir('compta');
  SELECT count(*) INTO n FROM terrain.observations WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 6, 'le comptable voit tout : ' || n);
  RESET ROLE; PERFORM geo_test.agir('cons');
  SELECT count(*) INTO n FROM terrain.observations WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 0, 'le conseiller ne voit rien sans demande');
  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM terrain.observations WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 0, 'isolation : l''étranger ne voit rien');

  -- Modification et suppression.
  RESET ROLE; PERFORM geo_test.agir('ouv');
  UPDATE terrain.observations SET valeur = 36 WHERE id = o1;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM geo_test.verifier(n = 1, 'l''auteur corrige sa saisie');
  UPDATE terrain.observations SET statut = 'rejete' WHERE id = osat;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM geo_test.verifier(n = 0, 'l''ouvrier ne touche pas une donnée satellite');
  DELETE FROM terrain.observations WHERE id = o1;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM geo_test.verifier(n = 0, 'l''ouvrier ne supprime pas');
  RESET ROLE; PERFORM geo_test.agir('ger');
  UPDATE terrain.observations SET statut = 'valide' WHERE id = osat;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM geo_test.verifier(n = 1, 'le gérant valide une donnée satellite');
  DELETE FROM terrain.observations WHERE id = ofut;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM geo_test.verifier(n = 1, 'le gérant supprime');

  -- Supprimer un cycle garde les observations du site, détachées du cycle.
  RESET ROLE; PERFORM geo_test.agir('prop');
  DELETE FROM core.cycles WHERE id = c2;
  SELECT cycle_id INTO cyc FROM terrain.observations WHERE id = o2;
  PERFORM geo_test.verifier(FOUND AND cyc IS NULL, 'l''observation reste sur la parcelle après la suppression du cycle');
END $$;

-- 5. Fiche sol et climat : écrite par le service, lue par l'équipe.
DO $$
DECLARE ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM geo_test.service();
  INSERT INTO terrain.fiches_site (site_id, entreprise_id, sol, climat, resume, sources, version_calcul)
    VALUES (p1, ent, '{"texture":"sableuse","ph":5.8}', '{"pluie_annuelle_mm":1450}', 'Sol sableux, un peu acide.',
            '[{"nom":"iSDAsoil","licence":"CC-BY 4.0"}]', 'perception-0.1');
  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM terrain.fiches_site WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 1, 'l''équipe lit la fiche du site');
  BEGIN
    UPDATE terrain.fiches_site SET resume = 'modifié' WHERE site_id = p1; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'la fiche n''est écrite que par le service : ' || COALESCE(code, 'aucune erreur'));
  RESET ROLE; PERFORM geo_test.agir('cons');
  SELECT count(*) INTO n FROM terrain.fiches_site WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 0, 'le conseiller ne lit pas la fiche sans demande');
  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM terrain.fiches_site WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 0, 'isolation de la fiche');
  RESET ROLE;
  RAISE NOTICE 'GEO_TERRAIN_OK';
END $$;
