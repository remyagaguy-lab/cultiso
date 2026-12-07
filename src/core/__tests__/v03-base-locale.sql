-- Scénario SQL du test d'intégration des tables v0.3 (voir v03-base-locale.test.ts).
-- Joué dans une transaction que le test annule : aucune donnée ne reste dans la base locale.
-- Chaque rôle est simulé comme le fait PostgREST : claims JWT + SET ROLE authenticated, donc la RLS s'applique.

CREATE SCHEMA v03_test;
GRANT USAGE ON SCHEMA v03_test TO authenticated;

CREATE FUNCTION v03_test.verifier(p_condition BOOLEAN, p_message TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF p_condition IS NOT TRUE THEN RAISE EXCEPTION 'ECHEC : %', p_message; END IF;
END $$;

-- Passe à l'utilisateur nommé (identifiant lu dans un paramètre de session).
CREATE FUNCTION v03_test.id(p_nom TEXT) RETURNS UUID LANGUAGE sql AS $$ SELECT current_setting('v03.' || p_nom)::uuid $$;
CREATE FUNCTION v03_test.agir(p_nom TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v03_test.id(p_nom), 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA v03_test TO authenticated;

DO $$
DECLARE
  nom TEXT;
  u UUID;
BEGIN
  FOREACH nom IN ARRAY ARRAY['prop', 'ger', 'chef', 'ouv', 'compta', 'cons', 'etranger', 'ancien'] LOOP
    u := gen_random_uuid();
    INSERT INTO auth.users (id, aud, role, email) VALUES (u, 'authenticated', 'authenticated', nom || '-' || u || '@cultiso.test');
    PERFORM set_config('v03.' || nom, u::text, true);
  END LOOP;
  INSERT INTO ref.speculations (code, nom, secteur, unite_echelle) VALUES ('test_v03_tomate', 'Test v03 tomate', 'vegetal', 'ha');
END $$;

-- 1. Entreprise, équipe, rôles.
DO $$
DECLARE
  ent UUID; autre UUID; n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('prop');
  INSERT INTO public.cultisos (user_id, name) VALUES (v03_test.id('prop'), 'Entreprise v03 test') RETURNING id INTO ent;
  PERFORM set_config('v03.ent', ent::text, true);
  PERFORM v03_test.verifier(core.role_effectif(ent) = 'proprietaire', 'le créateur est propriétaire (owner devient proprietaire)');

  INSERT INTO public.cultiso_members (cultiso_id, user_id, role, poste) VALUES
    (ent, v03_test.id('ger'), 'gerant', 'Gérant'),
    (ent, v03_test.id('chef'), 'chef_equipe', NULL),
    (ent, v03_test.id('ouv'), 'ouvrier', NULL),
    (ent, v03_test.id('compta'), 'comptable', NULL),
    (ent, v03_test.id('cons'), 'conseiller', NULL),
    (ent, v03_test.id('ancien'), 'collaborator', NULL);

  -- Le gérant ne gère pas les membres.
  RESET ROLE; PERFORM v03_test.agir('ger');
  BEGIN
    INSERT INTO public.cultiso_members (cultiso_id, user_id, role) VALUES (ent, v03_test.id('etranger'), 'ouvrier'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'un gérant n''ajoute pas de membre : ' || COALESCE(code, 'aucune erreur'));
  UPDATE public.cultiso_members SET role = 'proprietaire' WHERE cultiso_id = ent AND user_id = v03_test.id('ger');
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM v03_test.verifier(n = 0, 'un gérant ne change pas les rôles');

  -- Dernier propriétaire protégé.
  RESET ROLE; PERFORM v03_test.agir('prop');
  BEGIN
    DELETE FROM public.cultiso_members WHERE cultiso_id = ent AND user_id = v03_test.id('prop'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'le dernier propriétaire ne part pas : ' || COALESCE(code, 'aucune erreur'));

  -- Deuxième entreprise, étrangère.
  RESET ROLE; PERFORM v03_test.agir('etranger');
  INSERT INTO public.cultisos (user_id, name) VALUES (v03_test.id('etranger'), 'Entreprise étrangère') RETURNING id INTO autre;
  PERFORM set_config('v03.autre', autre::text, true);
  SELECT count(*) INTO n FROM core.entreprises WHERE id = ent;
  PERFORM v03_test.verifier(n = 0, 'isolation : l''étranger ne voit pas l''entreprise');

  RESET ROLE; PERFORM v03_test.agir('cons');
  SELECT count(*) INTO n FROM core.entreprises WHERE id = ent;
  PERFORM v03_test.verifier(n = 0, 'le conseiller ne voit pas l''entreprise sans demande (migration conseil)');
  RESET ROLE; PERFORM v03_test.agir('prop');
  SELECT count(*) INTO n FROM core.membres WHERE entreprise_id = ent AND role_v03 = 'gerant';
  PERFORM v03_test.verifier(n = 2, 'core.membres : gérant et ancien collaborateur normalisés');
END $$;

-- 2. Sites emboîtés, activités (modèle et libre).
DO $$
DECLARE
  ent UUID := current_setting('v03.ent')::uuid; s1 UUID; s2 UUID; a1 UUID; a2 UUID; n INT; code TEXT; typ TEXT;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('prop');
  INSERT INTO core.sites (entreprise_id, nom, type_site, surface_ha) VALUES (ent, 'Domaine', 'ferme', 3) RETURNING id INTO s1;
  INSERT INTO core.sites (entreprise_id, parent_id, nom, type_site, capacite_valeur, capacite_unite) VALUES (ent, s1, 'Parcelle P1', 'parcelle', 500, 'sujets') RETURNING id INTO s2;
  BEGIN
    UPDATE core.sites SET parent_id = s2 WHERE id = s1; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'boucle de sites refusée : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    INSERT INTO core.sites (entreprise_id, nom, type_site, capacite_valeur) VALUES (ent, 'Sans unité', 'batiment', 10); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'capacité sans unité refusée');

  -- Activité d'après un modèle : le type vient du référentiel ; l'ancienne API (ateliers) continue de marcher.
  INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, site_id) VALUES (ent, 'test_v03_tomate', 1, 'ha', s2) RETURNING id, type_activite INTO a1, typ;
  PERFORM v03_test.verifier(typ = 'vegetal', 'type_activite copié du référentiel');
  -- Activité libre (labour).
  INSERT INTO public.ateliers (cultiso_id, speculation_code, libre, libelle, type_activite, taille, unite, niveau_accompagnement, libelle_cycle)
    VALUES (ent, NULL, true, 'Labour au motoculteur', 'services', 1, 'motoculteur', 'autonome', 'mission') RETURNING id INTO a2;
  BEGIN
    INSERT INTO public.ateliers (cultiso_id, speculation_code, libre, taille, unite) VALUES (ent, NULL, true, 1, 'u'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'activité libre sans nom ni type refusée');
  BEGIN
    INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, libelle_cycle) VALUES (ent, 'test_v03_tomate', 1, 'ha', 'campagne'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'libellé de cycle propre réservé à l''activité libre');
  BEGIN
    INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite) VALUES (ent, 'inconnue_v03', 1, 'ha'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23503', 'spéculation inconnue : toujours 23503 pour l''API : ' || COALESCE(code, 'aucune erreur'));
  PERFORM set_config('v03.a1', a1::text, true);
  PERFORM set_config('v03.a2', a2::text, true);
  PERFORM set_config('v03.s2', s2::text, true);

  -- Accès par activité : le chef et l'ouvrier voient la tomate seulement.
  INSERT INTO core.acces_activites (entreprise_id, user_id, activite_id) VALUES
    (ent, v03_test.id('chef'), a1), (ent, v03_test.id('ouv'), a1);

  RESET ROLE; PERFORM v03_test.agir('ger');
  SELECT count(*) INTO n FROM core.activites WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 2, 'le gérant voit les deux activités');
  RESET ROLE; PERFORM v03_test.agir('compta');
  SELECT count(*) INTO n FROM core.activites WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 2, 'le comptable voit les deux activités');
  RESET ROLE; PERFORM v03_test.agir('chef');
  SELECT count(*) INTO n FROM core.activites WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 1, 'le chef d''équipe ne voit que son activité');
  RESET ROLE; PERFORM v03_test.agir('ouv');
  SELECT count(*) INTO n FROM public.ateliers WHERE cultiso_id = ent;
  PERFORM v03_test.verifier(n = 1, 'l''ouvrier ne voit que son activité (ancien nom)');
  RESET ROLE; PERFORM v03_test.agir('cons');
  SELECT count(*) INTO n FROM core.activites WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'le conseiller ne voit aucune activité');
  RESET ROLE; PERFORM v03_test.agir('chef');
  BEGIN
    INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite) VALUES (ent, 'test_v03_tomate', 1, 'ha'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'un chef d''équipe ne crée pas d''activité');
  RESET ROLE; PERFORM v03_test.agir('ancien');
  INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite) VALUES (ent, 'test_v03_tomate', 2, 'ha');
END $$;

-- 3. Plan, lancement, gel.
DO $$
DECLARE
  ent UUID := current_setting('v03.ent')::uuid; a1 UUID := current_setting('v03.a1')::uuid;
  p UUID; l UUID; n INT; code TEXT; st TEXT; lance TIMESTAMPTZ; cycle UUID;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('prop');
  INSERT INTO public.plans (cultiso_id, titre) VALUES (ent, 'Tomate 1 ha') RETURNING id INTO p;
  INSERT INTO public.plan_lignes (plan_id, atelier_id, sens, type, libelle, unite, quantite, prix_unitaire, nature, classe, origine)
    VALUES (p, a1, 'charge', 'intrants', 'Engrais ajouté par une règle', 'sac', 4, 18000, 'variable', 'exploitation', 'ajoutee_terrain') RETURNING id INTO l;
  PERFORM set_config('v03.p', p::text, true);
  PERFORM set_config('v03.l', l::text, true);

  -- Lecture des plans : gestion seulement.
  RESET ROLE; PERFORM v03_test.agir('compta');
  SELECT count(*) INTO n FROM public.plans WHERE cultiso_id = ent;
  PERFORM v03_test.verifier(n = 1, 'le comptable lit les plans');
  RESET ROLE; PERFORM v03_test.agir('chef');
  SELECT count(*) INTO n FROM public.plans WHERE cultiso_id = ent;
  PERFORM v03_test.verifier(n = 0, 'le chef d''équipe ne lit pas les plans');
  SELECT count(*) INTO n FROM public.plan_lignes WHERE plan_id = p;
  PERFORM v03_test.verifier(n = 0, 'le chef d''équipe ne lit pas les lignes');

  -- Lancer exige un plan calculé, un gérant ou propriétaire.
  RESET ROLE; PERFORM v03_test.agir('ger');
  BEGIN
    PERFORM plan.lancer(p, DATE '2030-12-01'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'plan non calculé : lancement refusé : ' || COALESCE(code, 'aucune erreur'));
  UPDATE public.plans SET resultats = '{}'::jsonb, version_moteur = 'test' WHERE id = p;
  RESET ROLE; PERFORM v03_test.agir('compta');
  BEGIN
    PERFORM plan.lancer(p, DATE '2030-12-01'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'le comptable ne lance pas un plan');
  RESET ROLE; PERFORM v03_test.agir('ger');
  SELECT id INTO cycle FROM plan.lancer(p, DATE '2030-12-01');
  PERFORM v03_test.verifier(cycle IS NOT NULL, 'plan.lancer renvoie le cycle');
  PERFORM set_config('v03.cy', cycle::text, true);
  SELECT statut, lance_le INTO st, lance FROM public.plans WHERE id = p;
  PERFORM v03_test.verifier(st = 'lance' AND lance IS NOT NULL, 'plan lancé avec sa date');
  SELECT statut INTO st FROM core.cycles WHERE id = cycle;
  PERFORM v03_test.verifier(st = 'prevu', 'cycle futur : prévu');
  BEGIN
    PERFORM plan.lancer(p, DATE '2030-12-01'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'un plan lancé ne se relance pas');

  -- Gel : même avec la clé de service (aucune politique), la base refuse.
  RESET ROLE;
  BEGIN
    UPDATE public.plan_lignes SET quantite = 1 WHERE id = l; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'ligne d''un plan lancé figée, même pour le service : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    DELETE FROM public.plan_lignes WHERE id = l; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'suppression de ligne figée');
  BEGIN
    UPDATE public.plans SET statut = 'brouillon' WHERE id = p; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'un plan lancé ne redevient pas brouillon');
  -- Le titre reste modifiable (comme avant).
  UPDATE public.plans SET titre = 'Tomate 1 ha (banque)' WHERE id = p;
END $$;

-- 4. Cycles, tâches, fiches.
DO $$
DECLARE
  ent UUID := current_setting('v03.ent')::uuid; cy UUID := current_setting('v03.cy')::uuid; l UUID := current_setting('v03.l')::uuid;
  t1 UUID; t2 UUID; t3 UUID; n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('chef');
  SELECT count(*) INTO n FROM core.cycles WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 1, 'le chef d''équipe voit le cycle de son activité');
  BEGIN
    UPDATE core.cycles SET nom = 'Piraté' WHERE id = cy; GET DIAGNOSTICS n = ROW_COUNT; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(n = 0, 'le chef d''équipe ne modifie pas un cycle');
  RESET ROLE; PERFORM v03_test.agir('cons');
  SELECT count(*) INTO n FROM core.cycles WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'le conseiller ne voit pas les cycles');

  RESET ROLE; PERFORM v03_test.agir('ger');
  INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut, assigne_a, criticite, plan_ligne_id)
    VALUES (ent, cy, 1, 'Préparer le terrain', 'preparation', DATE '2030-12-01', v03_test.id('ouv'), 'critique', l) RETURNING id INTO t1;
  INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut) VALUES (ent, cy, 2, 'Traitement préventif', 'sanitaire', DATE '2030-12-10') RETURNING id INTO t2;
  PERFORM v03_test.verifier((SELECT activite_id FROM ops.taches WHERE id = t1) = current_setting('v03.a1')::uuid, 'l''activité de la tâche est recopiée du cycle');
  BEGIN
    INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut, assigne_a)
      VALUES (ent, cy, 3, 'Mauvais assigné', 'preparation', DATE '2030-12-01', v03_test.id('etranger')); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'assigner à un non-membre refusé');
  BEGIN
    INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut) VALUES (ent, cy, 3, 'Catégorie', 'Mauvaise Catégorie', DATE '2030-12-01'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'catégorie hors format refusée');

  -- Le chef d'équipe crée une tâche dans son activité ; le comptable non.
  RESET ROLE; PERFORM v03_test.agir('chef');
  INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut) VALUES (ent, cy, 4, 'Désherber', 'entretien', DATE '2030-12-15') RETURNING id INTO t3;
  RESET ROLE; PERFORM v03_test.agir('compta');
  BEGIN
    INSERT INTO ops.taches (entreprise_id, cycle_id, ordre, titre, categorie, debut) VALUES (ent, cy, 5, 'Interdit', 'entretien', DATE '2030-12-15'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'le comptable ne crée pas de tâche');
  SELECT count(*) INTO n FROM ops.taches WHERE cycle_id = cy;
  PERFORM v03_test.verifier(n = 3, 'le comptable lit les tâches');

  -- L'ouvrier : ses tâches, l'état seulement.
  RESET ROLE; PERFORM v03_test.agir('ouv');
  SELECT count(*) INTO n FROM ops.taches WHERE cycle_id = cy;
  PERFORM v03_test.verifier(n = 3, 'l''ouvrier voit les tâches de son activité');
  UPDATE ops.taches SET etat = 'terminee', terminee_le = now() WHERE id = t1;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM v03_test.verifier(n = 1, 'l''ouvrier termine sa tâche');
  BEGIN
    UPDATE ops.taches SET titre = 'Autre titre' WHERE id = t1; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'l''ouvrier ne change pas le titre : ' || COALESCE(code, 'aucune erreur'));
  UPDATE ops.taches SET etat = 'terminee', terminee_le = now() WHERE id = t2;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM v03_test.verifier(n = 0 OR NOT EXISTS (SELECT 1 FROM ops.taches WHERE id = t2 AND etat = 'terminee'), 'l''ouvrier ne termine pas la tâche d''un autre');
  RESET ROLE; PERFORM v03_test.agir('ger');
  BEGIN
    UPDATE ops.taches SET etat = 'terminee' WHERE id = t2; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'tâche terminée sans date refusée');

  -- Fiches : statut de contenu et blocage produit et dose.
  INSERT INTO ops.fiches_tache (tache_id, entreprise_id, statut_contenu, produit_et_dose_bloques, action)
    VALUES (t2, ent, 'a_valider_par_expert', true, 'Produit, dose et moment : en attente de validation par un expert.');
  BEGIN
    INSERT INTO ops.fiches_tache (tache_id, entreprise_id, statut_contenu, source, valide_le) VALUES (t1, ent, 'validee', 'Source', now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'un membre ne valide pas une fiche : ' || COALESCE(code, 'aucune erreur'));
  INSERT INTO ops.fiches_tache (tache_id, entreprise_id, action, interet, erreurs, indicateur, materiel)
    VALUES (t1, ent, 'Labourer.', 'Ameublir.', 'Trop profond.', 'Sol meuble.', 'Houe.');
  PERFORM v03_test.verifier((SELECT statut_contenu FROM ops.fiches_tache WHERE tache_id = t1) = 'brouillon_ia', 'une fiche naît en brouillon_ia');
  RESET ROLE; PERFORM v03_test.agir('chef');
  SELECT count(*) INTO n FROM ops.fiches_tache WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 2, 'le chef d''équipe lit les fiches de son activité');
  RESET ROLE; PERFORM v03_test.agir('cons');
  SELECT count(*) INTO n FROM ops.fiches_tache WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'le conseiller ne lit pas les fiches');

  -- Le serveur (sans utilisateur) valide ; le blocage ne peut pas coexister avec « validee ».
  RESET ROLE; PERFORM set_config('request.jwt.claims', '', true); -- le serveur : clé de service, aucun utilisateur
  BEGIN
    UPDATE ops.fiches_tache SET statut_contenu = 'validee', source = 'Expert', valide_le = now() WHERE tache_id = t2; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'produit et dose bloqués incompatibles avec validee : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE ops.fiches_tache SET statut_contenu = 'validee', produit_et_dose_bloques = false WHERE tache_id = t1; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'validee sans source ni date refusée');
  UPDATE ops.fiches_tache SET statut_contenu = 'validee', produit_et_dose_bloques = false, source = 'Expert agronome', valide_le = now() WHERE tache_id = t2;
  RESET ROLE; PERFORM v03_test.agir('ger');
  BEGIN
    UPDATE ops.fiches_tache SET action = 'Réécrite' WHERE tache_id = t2; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'une fiche validée ne se réécrit pas depuis l''application');
  PERFORM set_config('v03.t1', t1::text, true);
END $$;

-- 5. Opérations, plan contre réel, miroir des anciennes transactions.
DO $$
DECLARE
  ent UUID := current_setting('v03.ent')::uuid; autre UUID := current_setting('v03.autre')::uuid;
  cy UUID := current_setting('v03.cy')::uuid; l UUID := current_setting('v03.l')::uuid; p UUID := current_setting('v03.p')::uuid;
  n INT; code TEXT; dep NUMERIC; tr UUID; m NUMERIC;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('chef');
  INSERT INTO ops.operations (entreprise_id, cycle_id, type, date_operation, libelle, montant, plan_ligne_id)
    VALUES (ent, cy, 'depense', DATE '2030-12-02', 'Engrais NPK payé 480', 72000, l);
  INSERT INTO ops.operations (entreprise_id, cycle_id, type, date_operation, libelle, montant, plan_ligne_id)
    VALUES (ent, cy, 'transfert_interne', DATE '2030-12-02', 'Litière cédée', 30000, l);
  INSERT INTO ops.operations (entreprise_id, cycle_id, type, date_operation, libelle, donnees)
    VALUES (ent, cy, 'observation', DATE '2030-12-03', 'Morts de la semaine 1', '{"morts": 9}');
  BEGIN
    INSERT INTO ops.operations (entreprise_id, cycle_id, type, libelle) VALUES (ent, cy, 'depense', 'Sans montant'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23514', 'une dépense sans montant est refusée');
  BEGIN
    INSERT INTO ops.operations (entreprise_id, cycle_id, type, libelle, montant, rapprochee_le) VALUES (ent, cy, 'depense', 'Rapprochée', 1, now()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'un membre ne rapproche pas lui-même');

  RESET ROLE; PERFORM v03_test.agir('compta');
  SELECT count(*) INTO n FROM ops.operations WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 3, 'le comptable lit les opérations');
  BEGIN
    INSERT INTO ops.operations (entreprise_id, cycle_id, type, libelle, montant) VALUES (ent, cy, 'depense', 'Interdit', 10); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '42501', 'le comptable ne saisit pas');
  RESET ROLE; PERFORM v03_test.agir('ouv');
  SELECT count(*) INTO n FROM ops.operations WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'l''ouvrier ne voit aucune opération');
  RESET ROLE; PERFORM v03_test.agir('chef');
  BEGIN
    DELETE FROM ops.operations WHERE entreprise_id = ent; GET DIAGNOSTICS n = ROW_COUNT; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(n = 0, 'le chef d''équipe ne supprime pas d''opération');

  -- Une opération ne peut viser la ligne de budget d'une autre entreprise.
  RESET ROLE; PERFORM v03_test.agir('etranger');
  BEGIN
    INSERT INTO ops.operations (entreprise_id, type, libelle, montant, plan_ligne_id) VALUES (autre, 'depense', 'Intrus', 5, l); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM v03_test.verifier(code = '23503', 'ligne de budget d''une autre entreprise refusée : ' || COALESCE(code, 'aucune erreur'));
  SELECT count(*) INTO n FROM ops.operations;
  PERFORM v03_test.verifier(n = 0, 'isolation des opérations');

  -- Plan contre réel : le réel par ligne du budget de référence.
  RESET ROLE; PERFORM v03_test.agir('ger');
  SELECT depenses_reelles, transferts_internes INTO dep, m FROM plan.reel_par_ligne WHERE plan_ligne_id = l;
  PERFORM v03_test.verifier(dep = 72000 AND m = 30000, 'plan.reel_par_ligne : dépenses réelles et transferts séparés');
  RESET ROLE; PERFORM v03_test.agir('chef');
  SELECT count(*) INTO n FROM plan.reel_par_ligne;
  PERFORM v03_test.verifier(n = 0, 'le chef d''équipe ne lit pas le budget par ligne');

  -- Miroir de l'ancienne table transactions.
  RESET ROLE; PERFORM v03_test.agir('prop');
  INSERT INTO public.transactions (cultiso_id, amount, type, category, description) VALUES (ent, 25000, 'expense', 'Carburant', 'Plein du motoculteur') RETURNING id INTO tr;
  SELECT montant INTO m FROM ops.operations WHERE transaction_id = tr AND type = 'depense' AND source = 'transactions';
  PERFORM v03_test.verifier(m = 25000, 'transactions : miroir à l''insertion');
  UPDATE public.transactions SET amount = 26000 WHERE id = tr;
  SELECT montant INTO m FROM ops.operations WHERE transaction_id = tr;
  PERFORM v03_test.verifier(m = 26000, 'transactions : miroir à la mise à jour');
  DELETE FROM public.transactions WHERE id = tr;
  SELECT count(*) INTO n FROM ops.operations WHERE transaction_id = tr;
  PERFORM v03_test.verifier(n = 0, 'transactions : miroir à la suppression');
  -- Les anciennes écritures ne se lisent plus par un ouvrier.
  RESET ROLE; PERFORM v03_test.agir('ouv');
  SELECT count(*) INTO n FROM public.transactions WHERE cultiso_id = ent;
  PERFORM v03_test.verifier(n = 0, 'l''ouvrier ne lit pas les anciennes écritures');
END $$;

-- 6. Suppression en cascade : l'entreprise part avec ses plans lancés, cycles, tâches et opérations.
DO $$
DECLARE ent UUID := current_setting('v03.ent')::uuid; n INT;
BEGIN
  RESET ROLE; PERFORM v03_test.agir('prop');
  DELETE FROM public.cultisos WHERE id = ent;
  RESET ROLE;
  SELECT count(*) INTO n FROM ops.operations WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'cascade : opérations supprimées');
  SELECT count(*) INTO n FROM public.plan_lignes WHERE plan_id = current_setting('v03.p')::uuid;
  PERFORM v03_test.verifier(n = 0, 'cascade : lignes du plan lancé supprimées avec lui');
  SELECT count(*) INTO n FROM core.sites WHERE entreprise_id = ent;
  PERFORM v03_test.verifier(n = 0, 'cascade : sites emboîtés supprimés');
  RAISE NOTICE 'V03_OK';
END $$;
