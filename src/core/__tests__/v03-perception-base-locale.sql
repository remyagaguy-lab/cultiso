-- Scénario SQL de la perception (migration 20261206110000), joué APRÈS le scénario de la géographie
-- (v03-geographie-terrain-base-locale.sql) dont il reprend les aides geo_test et les identifiants (ent, p1, p2, sx).
-- Joué dans une transaction que le test annule : aucune donnée ne reste dans la base locale.

-- 1. Grandeurs : lisibles par tous, écrites par personne d'autre que le service.
DO $$
DECLARE n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM ref.grandeurs g WHERE g.code IN ('ndvi', 'humidite_sol_pct', 'oxygene_dissous_mgl');
  PERFORM geo_test.verifier(n = 3, 'grandeurs de référence lisibles');
  BEGIN
    INSERT INTO ref.grandeurs (code, libelle, unite, famille) VALUES ('pirate', 'Pirate', '', 'sol'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'le référentiel des grandeurs est protégé : ' || COALESCE(code, 'aucune erreur'));
END $$;

-- 2. Appareils et jetons.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); sx UUID := geo_test.id('sx');
  app UUID; app2 UUID; jeton TEXT; jeton2 TEXT; n INT; code TEXT; r JSONB; e TEXT;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('ger');
  INSERT INTO terrain.appareils (entreprise_id, site_id, nom, type, protocole, identifiant_externe, grandeurs, silence_max_heures)
    VALUES (ent, p1, 'Sonde sol P1', 'capteur_sol', 'lorawan', 'A84041000181C0DE', ARRAY['humidite_sol_pct', 'temperature_sol_c'], 6)
    RETURNING id INTO app;
  PERFORM set_config('geo.app', app::text, true);
  jeton := terrain.creer_jeton_appareil(app);
  PERFORM geo_test.verifier(jeton LIKE 'cap_%' AND length(jeton) = 68, 'jeton montré une fois, 64 caractères aléatoires');
  PERFORM set_config('geo.jeton', jeton, true);

  BEGIN
    INSERT INTO terrain.appareils (entreprise_id, site_id, nom, type, grandeurs) VALUES (ent, p1, 'Mauvais', 'capteur_sol', ARRAY['inconnue']); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'grandeur inconnue refusée : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    INSERT INTO terrain.appareils (entreprise_id, site_id, nom, type) VALUES (ent, sx, 'Chez le voisin', 'capteur_sol'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23503', 'pas d''appareil sur le site d''une autre entreprise : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE terrain.appareils SET derniere_mesure_le = now() WHERE id = app; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'la date de dernière mesure n''est écrite que par l''ingestion : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM count(*) FROM terrain.jetons_appareils; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'les empreintes de jetons sont invisibles : ' || COALESCE(code, 'aucune erreur'));

  -- L'ouvrier voit l'appareil mais ne peut ni en poser ni créer de jeton.
  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM terrain.appareils WHERE id = app;
  PERFORM geo_test.verifier(n = 1, 'l''équipe voit les appareils');
  BEGIN
    INSERT INTO terrain.appareils (entreprise_id, site_id, nom, type) VALUES (ent, p1, 'Pose ouvrier', 'capteur_sol'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''ouvrier ne pose pas d''appareil : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    jeton2 := terrain.creer_jeton_appareil(app); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''ouvrier ne crée pas de jeton : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    r := terrain.ingerer_mesures(jeton, '[{"grandeur":"humidite_sol_pct","valeur":30}]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'un utilisateur n''appelle pas l''ingestion : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM terrain.appareils WHERE id = app;
  PERFORM geo_test.verifier(n = 0, 'isolation des appareils');
  BEGIN
    jeton2 := terrain.creer_jeton_appareil(app); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'un étranger ne crée pas de jeton : ' || COALESCE(code, 'aucune erreur'));

  -- Un nouveau jeton remplace l'ancien.
  RESET ROLE; PERFORM geo_test.agir('prop');
  jeton2 := terrain.creer_jeton_appareil(app);
  PERFORM geo_test.verifier(jeton2 <> jeton, 'nouveau jeton différent');
  RESET ROLE; PERFORM geo_test.service();
  BEGIN
    r := terrain.ingerer_mesures(jeton, '[{"grandeur":"humidite_sol_pct","valeur":30}]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '28000', 'l''ancien jeton ne marche plus : ' || COALESCE(code, 'aucune erreur'));
  PERFORM set_config('geo.jeton', jeton2, true);
END $$;

-- 3. Ingestion des mesures.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); app UUID := geo_test.id('app'); jeton TEXT := current_setting('geo.jeton');
  r JSONB; n INT; st TEXT; code TEXT; derniere TIMESTAMPTZ; batt NUMERIC;
BEGIN
  RESET ROLE; PERFORM geo_test.service();
  r := terrain.ingerer_mesures(jeton, jsonb_build_array(
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 31.5, 'observe_le', now() - interval '2 hours'),
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 29.0, 'observe_le', now() - interval '1 hour'),
    jsonb_build_object('grandeur', 'temperature_sol_c', 'valeur', 27.2, 'observe_le', now() - interval '1 hour'),
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 140, 'observe_le', now() - interval '30 minutes'),
    jsonb_build_object('grandeur', 'inconnue', 'valeur', 1),
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 'trente'),
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 30, 'observe_le', now() + interval '3 days'),
    jsonb_build_object('grandeur', 'humidite_sol_pct', 'valeur', 30, 'observe_le', 'pas une date')
  ), 87);
  PERFORM geo_test.verifier((r->>'inserees')::int = 4 AND (r->>'rejetees')::int = 4 AND (r->>'doublons')::int = 0,
                            'ingestion : 4 retenues, 4 refusées ; obtenu ' || r::text);
  PERFORM geo_test.verifier((r->>'site_id')::uuid = p1 AND (r->>'entreprise_id')::uuid = ent, 'ingestion : site et entreprise renvoyés');
  SELECT statut INTO st FROM terrain.observations WHERE site_id = p1 AND valeur = 140;
  PERFORM geo_test.verifier(st = 'rejete', 'valeur hors bornes gardée mais marquée rejetée');
  SELECT derniere_mesure_le, batterie_pct INTO derniere, batt FROM terrain.appareils WHERE id = app;
  PERFORM geo_test.verifier(derniere > now() - interval '1 hour' AND batt = 87, 'dernière mesure et batterie mises à jour');

  -- Rejeu du même lot : aucun doublon.
  r := terrain.ingerer_mesures(jeton, jsonb_build_array(
    jsonb_build_object('grandeur', 'temperature_sol_c', 'valeur', 27.2, 'observe_le',
                       (SELECT observe_le FROM terrain.observations WHERE site_id = p1 AND grandeur = 'temperature_sol_c' LIMIT 1))));
  PERFORM geo_test.verifier((r->>'doublons')::int = 1 AND (r->>'inserees')::int = 0, 'rejeu sans doublon : ' || r::text);

  BEGIN
    r := terrain.ingerer_mesures('cap_inconnu_000000000000000000000000', '[{"grandeur":"humidite_sol_pct","valeur":30}]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '28000', 'jeton inconnu refusé : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    r := terrain.ingerer_mesures(jeton, '[]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'lot vide refusé : ' || COALESCE(code, 'aucune erreur'));

  -- L'ouvrier voit les mesures du capteur.
  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM terrain.observations WHERE site_id = p1 AND source = 'capteur';
  PERFORM geo_test.verifier(n = 4, 'l''équipe voit les mesures du capteur : ' || n);

  -- Appareil retiré : plus d'ingestion.
  RESET ROLE; PERFORM geo_test.agir('ger');
  UPDATE terrain.appareils SET etat = 'retire' WHERE id = app;
  RESET ROLE; PERFORM geo_test.service();
  BEGIN
    r := terrain.ingerer_mesures(jeton, '[{"grandeur":"humidite_sol_pct","valeur":30}]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '28000', 'appareil retiré refusé : ' || COALESCE(code, 'aucune erreur'));
  UPDATE terrain.appareils SET etat = 'actif' WHERE id = app;
END $$;

-- 4. Observations automatiques par le service (satellite) : rejouables.
DO $$
DECLARE p1 UUID := geo_test.id('p1'); n INT; v NUMERIC; code TEXT;
BEGIN
  RESET ROLE; PERFORM geo_test.service();
  n := terrain.enregistrer_observations(p1, '[
    {"grandeur":"ndvi","valeur":0.61,"unite":"","observe_le":"2026-11-20T10:30:00Z","source":"satellite","source_ref":"S2B_31NBH_20261120","fiabilite":0.9},
    {"grandeur":"ndvi","valeur":0.58,"unite":"","observe_le":"2026-11-25T10:30:00Z","source":"satellite","source_ref":"S2A_31NBH_20261125","fiabilite":0.7},
    {"grandeur":"ndvi","valeur":0.99,"unite":"","observe_le":"2026-11-26T10:30:00Z","source":"saisie","source_ref":"pirate"}
  ]');
  PERFORM geo_test.verifier(n = 2, 'le service n''écrit que des sources automatiques : ' || n);
  n := terrain.enregistrer_observations(p1, '[
    {"grandeur":"ndvi","valeur":0.63,"unite":"","observe_le":"2026-11-20T10:30:00Z","source":"satellite","source_ref":"S2B_31NBH_20261120","fiabilite":0.95}
  ]');
  SELECT valeur INTO v FROM terrain.observations WHERE site_id = p1 AND source_ref = 'S2B_31NBH_20261120';
  PERFORM geo_test.verifier(n = 1 AND v = 0.63, 'rejeu : mise à jour sans doublon');
  RESET ROLE; PERFORM geo_test.agir('prop');
  BEGIN
    n := terrain.enregistrer_observations(p1, '[]'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'enregistrement réservé au service : ' || COALESCE(code, 'aucune erreur'));
END $$;

-- 5. Règles et alertes.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); sx UUID := geo_test.id('sx');
  reg UUID; al UUID; n INT; code TEXT; st TEXT; par UUID;
BEGIN
  RESET ROLE; PERFORM geo_test.agir('ger');
  INSERT INTO terrain.regles (entreprise_id, site_id, nom, grandeur, agregat, fenetre_heures, operateur, seuil, gravite, message, conseil)
    VALUES (ent, p1, 'Sol trop sec', 'humidite_sol_pct', 'derniere', 24, '<', 30, 'urgent', 'Le sol de P1 est sec.', 'Arrose ce soir.')
    RETURNING id INTO reg;
  BEGIN
    INSERT INTO terrain.regles (entreprise_id, nom, grandeur, operateur, seuil, message) VALUES (ent, 'Mauvaise', 'inconnue', '<', 1, 'Message test'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23503', 'règle sur grandeur inconnue refusée : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM geo_test.agir('ouv');
  BEGIN
    INSERT INTO terrain.regles (entreprise_id, nom, grandeur, operateur, seuil, message) VALUES (ent, 'Ouvrier', 'ndvi', '<', 0.3, 'Message test'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''ouvrier n''écrit pas de règle : ' || COALESCE(code, 'aucune erreur'));
  SELECT count(*) INTO n FROM terrain.regles WHERE id = reg;
  PERFORM geo_test.verifier(n = 1, 'l''ouvrier lit les règles');

  -- Le service ouvre l'alerte ; la même clé n'ouvre pas une seconde alerte.
  RESET ROLE; PERFORM geo_test.service();
  INSERT INTO terrain.alertes (entreprise_id, site_id, regle_id, origine, gravite, titre, message, conseil, grandeur, valeur, cle)
    VALUES (ent, p1, reg, 'regle', 'urgent', 'Sol trop sec', 'Le sol de P1 est sec (29 %).', 'Arrose ce soir.', 'humidite_sol_pct', 29,
            'regle:' || reg || ':' || p1) RETURNING id INTO al;
  INSERT INTO terrain.alertes (entreprise_id, site_id, regle_id, origine, gravite, titre, message, cle)
    VALUES (ent, p1, reg, 'regle', 'urgent', 'Sol trop sec', 'Encore sec.', 'regle:' || reg || ':' || p1)
    ON CONFLICT (entreprise_id, cle) WHERE statut IN ('ouverte', 'vue') DO NOTHING;
  SELECT count(*) INTO n FROM terrain.alertes WHERE regle_id = reg;
  PERFORM geo_test.verifier(n = 1, 'une seule alerte ouverte par clé');

  RESET ROLE; PERFORM geo_test.agir('ouv');
  BEGIN
    INSERT INTO terrain.alertes (entreprise_id, origine, gravite, titre, message, cle) VALUES (ent, 'regle', 'info', 'Fausse', 'Fausse alerte', 'faux'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'l''équipe n''écrit pas d''alerte : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE terrain.alertes SET message = 'Changé' WHERE id = al; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'le message d''une alerte ne change pas : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE terrain.alertes SET statut = 'traitee', traitee_par = geo_test.id('ger'), traitee_le = now() WHERE id = al; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'on ne traite pas au nom d''un autre : ' || COALESCE(code, 'aucune erreur'));
  UPDATE terrain.alertes SET statut = 'traitee', traitee_par = geo_test.id('ouv'), traitee_le = now() WHERE id = al;
  SELECT statut, traitee_par INTO st, par FROM terrain.alertes WHERE id = al;
  PERFORM geo_test.verifier(st = 'traitee' AND par = geo_test.id('ouv'), 'l''ouvrier traite l''alerte');

  -- Traitée : la même clé peut rouvrir une alerte.
  RESET ROLE; PERFORM geo_test.service();
  INSERT INTO terrain.alertes (entreprise_id, site_id, regle_id, origine, gravite, titre, message, cle)
    VALUES (ent, p1, reg, 'regle', 'urgent', 'Sol trop sec', 'De nouveau sec.', 'regle:' || reg || ':' || p1);

  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM terrain.alertes WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 0, 'isolation des alertes');
  SELECT count(*) INTO n FROM terrain.regles WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 0, 'isolation des règles');
END $$;

-- 6. Rendements, atlas, demandes de calcul, images, appareils muets.
DO $$
DECLARE
  ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); app UUID := geo_test.id('app');
  n INT; code TEXT; d UUID;
BEGIN
  RESET ROLE; PERFORM geo_test.service();
  INSERT INTO terrain.rendements_site (site_id, entreprise_id, speculation_code, mois_semis, p10_kg_ha, p50_kg_ha, p90_kg_ha, annees, modele, version_calcul)
    VALUES (p1, ent, 'mais', 4, 1800, 3200, 4100, '[{"annee":2019,"kg_ha":3100}]', 'AquaCrop-OSPy', 'perception-0.1');
  BEGIN
    INSERT INTO terrain.rendements_site (site_id, entreprise_id, speculation_code, mois_semis, p10_kg_ha, p50_kg_ha, p90_kg_ha, modele, version_calcul)
      VALUES (p1, ent, 'mais', 5, 3000, 2000, 4000, 'AquaCrop-OSPy', 'x'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'quantiles dans l''ordre : ' || COALESCE(code, 'aucune erreur'));
  INSERT INTO ref.atlas_rendement (cellule, speculation_code, mois_semis, classe_sol, p10_kg_ha, p50_kg_ha, p90_kg_ha, n_annees, modele, version_calcul)
    VALUES ('6.9_0.6', 'mais', 4, 'limono_sableux', 1700, 3000, 4000, 20, 'AquaCrop-OSPy', 'perception-0.1');
  BEGIN
    INSERT INTO ref.atlas_rendement (cellule, speculation_code, mois_semis, classe_sol, p10_kg_ha, p50_kg_ha, p90_kg_ha, n_annees, modele, version_calcul)
      VALUES ('6.9123_0.6', 'mais', 4, 'x_y', 1, 2, 3, 1, 'm', 'v'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'l''atlas reste à la maille de 0,1 degré : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    INSERT INTO terrain.imageries (entreprise_id, site_id, type, chemin, prise_le, source)
      VALUES (ent, p1, 'drone_rgb', 'autre-entreprise/p1/ortho.tif', now(), 'Drone test'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '23514', 'une image est rangée sous le dossier de son entreprise : ' || COALESCE(code, 'aucune erreur'));
  INSERT INTO terrain.imageries (entreprise_id, site_id, type, chemin, prise_le, source, indices)
    VALUES (ent, p1, 'drone_rgb', ent || '/' || p1 || '/ortho.tif', now(), 'Drone test', '{"vari_moyen":0.12}');

  -- Appareil muet : vu par le service seulement.
  UPDATE terrain.appareils SET derniere_mesure_le = now() - interval '2 days' WHERE id = app;
  SELECT count(*) INTO n FROM terrain.appareils_muets() WHERE appareil_id = app;
  PERFORM geo_test.verifier(n = 1, 'appareil muet depuis plus de 6 h repéré');

  RESET ROLE; PERFORM geo_test.agir('ouv');
  SELECT count(*) INTO n FROM terrain.rendements_site WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 1, 'l''équipe lit les rendements du site');
  SELECT count(*) INTO n FROM ref.atlas_rendement WHERE cellule = '6.9_0.6';
  PERFORM geo_test.verifier(n = 1, 'l''atlas anonyme est lisible');
  SELECT count(*) INTO n FROM terrain.imageries WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 1, 'l''équipe voit les images');
  INSERT INTO terrain.demandes_calcul (entreprise_id, site_id, type, parametres, demandee_par)
    VALUES (ent, p1, 'satellite', '{"depuis":"2026-09-01"}', geo_test.id('ouv')) RETURNING id INTO d;
  BEGIN
    INSERT INTO terrain.demandes_calcul (entreprise_id, site_id, type, statut, demandee_par)
      VALUES (ent, p1, 'fiche', 'terminee', geo_test.id('ouv')); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'une demande naît en attente : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE terrain.demandes_calcul SET statut = 'terminee' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'seul le service fait avancer une demande : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    PERFORM count(*) FROM terrain.appareils_muets(); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'liste des appareils muets réservée au service : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    DELETE FROM terrain.imageries WHERE site_id = p1; code := NULL;
    GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code IS NULL AND n = 0, 'l''ouvrier ne retire pas d''image (rien supprimé)');

  RESET ROLE; PERFORM geo_test.agir('etranger');
  SELECT count(*) INTO n FROM terrain.rendements_site WHERE site_id = p1;
  PERFORM geo_test.verifier(n = 0, 'isolation des rendements');
  SELECT count(*) INTO n FROM terrain.demandes_calcul WHERE entreprise_id = ent;
  PERFORM geo_test.verifier(n = 0, 'isolation des demandes');
  BEGIN
    INSERT INTO terrain.demandes_calcul (entreprise_id, site_id, type, demandee_par) VALUES (ent, p1, 'fiche', geo_test.id('etranger')); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM geo_test.verifier(code = '42501', 'un étranger ne demande pas de calcul : ' || COALESCE(code, 'aucune erreur'));
END $$;

-- 7. Stockage « terrain » : chemin rangé par entreprise.
DO $$
DECLARE ent UUID := geo_test.id('ent'); p1 UUID := geo_test.id('p1'); code TEXT; n INT;
BEGIN
  RESET ROLE;
  IF to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'Stockage absent : section ignorée';
  ELSE
    PERFORM geo_test.verifier(terrain.entreprise_du_chemin(ent || '/x.jpg') = ent AND terrain.entreprise_du_chemin('nimporte/quoi') IS NULL,
                              'lecture de l''entreprise dans le chemin');
    PERFORM geo_test.agir('ouv');
    INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('terrain', ent || '/' || p1 || '/photo.jpg', geo_test.id('ouv')::text);
    SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'terrain' AND name LIKE ent || '/%';
    PERFORM geo_test.verifier(n = 1, 'l''équipe dépose et lit dans le dossier de son entreprise');
    RESET ROLE; PERFORM geo_test.agir('etranger');
    BEGIN
      INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('terrain', ent || '/' || p1 || '/intrus.jpg', geo_test.id('etranger')::text); code := NULL;
    EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
    PERFORM geo_test.verifier(code = '42501', 'un étranger ne dépose pas chez une autre entreprise : ' || COALESCE(code, 'aucune erreur'));
    SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'terrain' AND name LIKE ent || '/%';
    PERFORM geo_test.verifier(n = 0, 'un étranger ne lit pas les fichiers d''une autre entreprise');
  END IF;
  RESET ROLE;
  RAISE NOTICE 'PERCEPTION_OK';
END $$;
