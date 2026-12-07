-- Scénario SQL du test d'intégration de T3 (renommage physique), du schéma conseil et du schéma compte (voir v03-t3-conseil-compte-base-locale.test.ts).
-- Joué dans une transaction que le test annule : aucune donnée ne reste dans la base locale.
-- Chaque rôle est simulé comme le fait PostgREST : claims JWT + SET ROLE, donc la RLS s'applique.

CREATE SCHEMA t3_test;
GRANT USAGE ON SCHEMA t3_test TO authenticated, service_role;

CREATE FUNCTION t3_test.verifier(p_condition BOOLEAN, p_message TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF p_condition IS NOT TRUE THEN RAISE EXCEPTION 'ECHEC : %', p_message; END IF;
END $$;
CREATE FUNCTION t3_test.id(p_nom TEXT) RETURNS UUID LANGUAGE sql AS $$ SELECT current_setting('t3.' || p_nom)::uuid $$;
CREATE FUNCTION t3_test.agir(p_nom TEXT) RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', t3_test.id(p_nom), 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
END $$;
-- La clé de service : aucun utilisateur (auth.uid() nul), rôle service_role.
CREATE FUNCTION t3_test.servir() RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  SET LOCAL ROLE service_role;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA t3_test TO authenticated, service_role;

DO $$
DECLARE
  nom TEXT;
  u UUID;
BEGIN
  FOREACH nom IN ARRAY ARRAY['prop', 'ger', 'chef', 'ouv', 'compta', 'cons', 'cons2', 'etranger', 'seul'] LOOP
    u := gen_random_uuid();
    INSERT INTO auth.users (id, aud, role, email) VALUES (u, 'authenticated', 'authenticated', nom || '-' || u || '@cultiso.test');
    PERFORM set_config('t3.' || nom, u::text, true);
  END LOOP;
  INSERT INTO ref.speculations (code, nom, secteur, unite_echelle) VALUES ('test_t3_tomate', 'Test t3 tomate', 'vegetal', 'ha');
END $$;

-- 1. T3 : les tables sont dans core, les anciens noms sont des vues qui marchent encore.
DO $$
DECLARE
  ent UUID; ent2 UUID; act UUID; n INT; k TEXT; nom_lu TEXT; role_lu TEXT;
BEGIN
  FOREACH k IN ARRAY ARRAY['core.entreprises', 'core.membres', 'core.activites'] LOOP
    PERFORM t3_test.verifier((SELECT relkind FROM pg_class WHERE oid = k::regclass) = 'r', k || ' est une table');
  END LOOP;
  FOREACH k IN ARRAY ARRAY['public.cultisos', 'public.cultiso_members', 'public.ateliers'] LOOP
    PERFORM t3_test.verifier((SELECT relkind FROM pg_class WHERE oid = k::regclass) = 'v', k || ' est une vue de compatibilité');
  END LOOP;

  -- Écriture par l'ancien nom (comme l'API Cultiplan) : le propriétaire est créé par le déclencheur, dans core.membres.
  RESET ROLE; PERFORM t3_test.agir('prop');
  INSERT INTO public.cultisos (user_id, name, location) VALUES (t3_test.id('prop'), 'Ferme T3 test', 'Kpalimé') RETURNING id INTO ent;
  PERFORM set_config('t3.ent', ent::text, true);
  SELECT nom INTO nom_lu FROM core.entreprises WHERE id = ent;
  PERFORM t3_test.verifier(nom_lu = 'Ferme T3 test', 'lecture par core.entreprises d''une écriture par public.cultisos');
  PERFORM t3_test.verifier(core.role_effectif(ent) = 'proprietaire', 'le créateur est propriétaire');
  SELECT role, role_v03 INTO nom_lu, role_lu FROM core.membres WHERE entreprise_id = ent AND user_id = t3_test.id('prop');
  PERFORM t3_test.verifier(nom_lu = 'owner' AND role_lu = 'proprietaire', 'le rôle stocké reste owner, la colonne calculée donne proprietaire');
  UPDATE public.cultisos SET status = 'active' WHERE id = ent;
  PERFORM t3_test.verifier((SELECT statut FROM core.entreprises WHERE id = ent) = 'active', 'mise à jour par l''ancien nom');
  -- Et par le nouveau nom.
  INSERT INTO core.entreprises (proprietaire_id, nom, created_at) VALUES (t3_test.id('prop'), 'Deuxième ferme', now() + interval '1 minute') RETURNING id INTO ent2;
  PERFORM set_config('t3.ent2', ent2::text, true);
  PERFORM t3_test.verifier((SELECT count(*) FROM public.cultisos WHERE id IN (ent, ent2)) = 2, 'écriture par core.entreprises, lecture par public.cultisos');

  -- Équipe, par l'ancien et le nouveau nom.
  INSERT INTO public.cultiso_members (cultiso_id, user_id, role) VALUES
    (ent, t3_test.id('ger'), 'gerant'), (ent, t3_test.id('chef'), 'chef_equipe'), (ent, t3_test.id('compta'), 'comptable'),
    (ent, t3_test.id('cons'), 'conseiller');
  INSERT INTO core.membres (entreprise_id, user_id, role) VALUES (ent, t3_test.id('ouv'), 'ouvrier'), (ent, t3_test.id('cons2'), 'conseiller');

  -- Activité par l'ancien nom (colonnes libelle et unite).
  RESET ROLE; PERFORM t3_test.agir('ger');
  INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, libelle) VALUES (ent, 'test_t3_tomate', 2, 'ha', 'Tomate T3') RETURNING id INTO act;
  PERFORM set_config('t3.act', act::text, true);
  SELECT count(*) INTO n FROM core.activites WHERE id = act AND nom = 'Tomate T3' AND taille_unite = 'ha' AND type_activite = 'vegetal';
  PERFORM t3_test.verifier(n = 1, 'activité écrite par public.ateliers, type rempli par le déclencheur');

  -- Les clés étrangères suivent : l'étranger ne voit rien, le chef sans accès ne voit pas l'activité.
  RESET ROLE; PERFORM t3_test.agir('etranger');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.ateliers WHERE cultiso_id = ent) = 0, 'isolation entre entreprises conservée');
  RESET ROLE; PERFORM t3_test.agir('chef');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.ateliers WHERE cultiso_id = ent) = 0, 'le chef d''équipe sans accès ne voit pas l''activité par l''ancien nom');
  RESET ROLE; PERFORM t3_test.agir('prop');
  INSERT INTO core.acces_activites (entreprise_id, user_id, activite_id) VALUES (ent, t3_test.id('chef'), act);
  RESET ROLE; PERFORM t3_test.agir('chef');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.ateliers WHERE cultiso_id = ent) = 1, 'avec l''accès, le chef d''équipe voit son activité');
  -- PostgREST relit les ateliers d'une exploitation : mes_exploitations suit le renommage.
  PERFORM t3_test.verifier(ent IN (SELECT public.mes_exploitations()), 'mes_exploitations lit core.membres');
END $$;

-- 2. Plan, cycle (pour les pièces jointes).
DO $$
DECLARE
  ent UUID := current_setting('t3.ent')::uuid; act UUID := current_setting('t3.act')::uuid;
  p UUID; p2 UUID; cycle UUID;
BEGIN
  RESET ROLE; PERFORM t3_test.agir('ger');
  INSERT INTO public.plans (cultiso_id, titre) VALUES (ent, 'Plan joint') RETURNING id INTO p;
  INSERT INTO public.plans (cultiso_id, titre) VALUES (ent, 'Plan non joint') RETURNING id INTO p2;
  INSERT INTO public.plan_lignes (plan_id, atelier_id, sens, type, libelle, unite, quantite, prix_unitaire, nature, classe, origine)
    VALUES (p, act, 'charge', 'intrants', 'Engrais', 'sac', 4, 18000, 'variable', 'exploitation', 'reference');
  INSERT INTO public.plan_lignes (plan_id, atelier_id, sens, type, libelle, unite, quantite, prix_unitaire, nature, classe, origine)
    VALUES (p2, act, 'charge', 'intrants', 'Semences secrètes', 'kg', 1, 5000, 'variable', 'exploitation', 'reference');
  UPDATE public.plans SET resultats = '{}'::jsonb, version_moteur = 'test' WHERE id = p;
  SELECT id INTO cycle FROM plan.lancer(p, DATE '2030-12-01');
  PERFORM set_config('t3.p', p::text, true);
  PERFORM set_config('t3.p2', p2::text, true);
  PERFORM set_config('t3.cy', cycle::text, true);
  INSERT INTO ops.taches (entreprise_id, cycle_id, titre, categorie, debut) VALUES (ent, cycle, 'Semis', 'preparation', DATE '2030-12-02');
  INSERT INTO ops.operations (entreprise_id, cycle_id, type, libelle, montant) VALUES (ent, cycle, 'depense', 'Achat d''engrais', 72000);
END $$;

-- 3. Conseil : le conseiller ne voit rien avant la demande, puis seulement le dossier joint.
DO $$
DECLARE
  ent UUID := current_setting('t3.ent')::uuid; act UUID := current_setting('t3.act')::uuid;
  p UUID := current_setting('t3.p')::uuid; p2 UUID := current_setting('t3.p2')::uuid; cy UUID := current_setting('t3.cy')::uuid;
  d UUID; n INT; code TEXT;
BEGIN
  RESET ROLE; PERFORM t3_test.agir('cons');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.entreprises WHERE id = ent) = 0, 'le conseiller ne voit pas l''entreprise sans demande');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plans WHERE cultiso_id = ent) = 0, 'le conseiller ne voit aucun plan sans demande');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.activites WHERE entreprise_id = ent) = 0, 'le conseiller ne voit aucune activité sans demande');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.membres WHERE entreprise_id = ent) = 1, 'le conseiller ne voit que sa propre ligne de membre');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.transactions WHERE cultiso_id = ent) = 0, 'le conseiller ne voit aucune écriture');

  -- Le comptable ne demande pas ; le gérant demande.
  RESET ROLE; PERFORM t3_test.agir('compta');
  BEGIN
    INSERT INTO conseil.demandes (entreprise_id, objet, type_expertise) VALUES (ent, 'Je ne peux pas', 'diagnostic'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'le comptable ne fait pas de demande : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM t3_test.agir('ger');
  -- Un conseiller doit être invité avec ce rôle : le chef d'équipe est refusé.
  BEGIN
    INSERT INTO conseil.demandes (entreprise_id, objet, type_expertise, conseiller_id) VALUES (ent, 'Mauvais conseiller', 'diagnostic', t3_test.id('chef')); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23514', 'seul un membre conseiller peut être conseiller d''une demande : ' || COALESCE(code, 'aucune erreur'));
  INSERT INTO conseil.demandes (entreprise_id, objet, type_expertise, message, conseiller_id)
    VALUES (ent, 'Avis sur ma campagne de tomate', 'avis_technique', 'Mon engrais est-il adapté ?', t3_test.id('cons')) RETURNING id INTO d;
  PERFORM set_config('t3.d', d::text, true);
  INSERT INTO conseil.pieces (demande_id, entreprise_id, nature, plan_id) VALUES (d, ent, 'plan', p);
  INSERT INTO conseil.pieces (demande_id, entreprise_id, nature, cycle_id) VALUES (d, ent, 'cycle', cy);
  -- Une pièce d'une autre entreprise est refusée.
  BEGIN
    INSERT INTO conseil.pieces (demande_id, entreprise_id, nature, plan_id)
      VALUES (d, ent, 'plan', gen_random_uuid()); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code IN ('23503', '42501'), 'un plan inconnu ne se joint pas : ' || COALESCE(code, 'aucune erreur'));

  RESET ROLE; PERFORM t3_test.agir('prop');
  INSERT INTO public.business_plans (user_id, cultiso_id, title) VALUES (t3_test.id('prop'), ent, 'Ancien plan d''affaires');
  RESET ROLE; PERFORM t3_test.agir('ger');

  -- Brouillon : le conseiller ne le voit pas encore.
  RESET ROLE; PERFORM t3_test.agir('cons');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 0, 'un brouillon est invisible du conseiller');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plans WHERE id = p) = 0, 'un brouillon n''ouvre aucun plan');

  -- Envoi.
  RESET ROLE; PERFORM t3_test.agir('ger');
  UPDATE conseil.demandes SET statut = 'envoyee' WHERE id = d;
  PERFORM t3_test.verifier((SELECT envoyee_le IS NOT NULL FROM conseil.demandes WHERE id = d), 'la date d''envoi est posée');
  BEGIN
    INSERT INTO conseil.pieces (demande_id, entreprise_id, nature, plan_id) VALUES (d, ent, 'plan', p2); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23514', 'le dossier d''une demande envoyée ne change plus : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE conseil.demandes SET objet = 'Autre objet' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23514', 'une demande envoyée ne se réécrit pas : ' || COALESCE(code, 'aucune erreur'));

  -- Le conseiller assigné voit le dossier joint, et seulement lui.
  RESET ROLE; PERFORM t3_test.agir('cons');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 1, 'le conseiller lit sa demande');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.pieces WHERE demande_id = d) = 2, 'le conseiller lit les pièces');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.entreprises WHERE id = ent) = 1, 'le conseiller lit le nom de l''entreprise de la demande');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plans WHERE id = p) = 1, 'le conseiller lit le plan joint');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plan_lignes WHERE plan_id = p) = 1, 'le conseiller lit les lignes du plan joint');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plans WHERE id = p2) = 0, 'le conseiller ne lit pas le plan non joint');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plan_lignes WHERE plan_id = p2) = 0, 'ni ses lignes');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.cycles WHERE id = cy) = 1, 'le conseiller lit le cycle joint');
  PERFORM t3_test.verifier((SELECT count(*) FROM ops.taches WHERE cycle_id = cy) = 1, 'et ses tâches');
  PERFORM t3_test.verifier((SELECT count(*) FROM ops.operations WHERE cycle_id = cy) = 1, 'et ses opérations');
  PERFORM t3_test.verifier((SELECT count(*) FROM core.activites WHERE entreprise_id = ent) = 0, 'l''activité n''est pas jointe : invisible');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.business_plans WHERE cultiso_id = ent) = 0, 'les anciens plans d''affaires restent fermés');
  -- Lecture seule.
  UPDATE public.plans SET titre = 'Piraté' WHERE id = p;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM t3_test.verifier(n = 0, 'le conseiller ne modifie pas le plan joint');
  DELETE FROM ops.operations WHERE cycle_id = cy;
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM t3_test.verifier(n = 0, 'le conseiller n''efface aucune opération');

  -- Un autre conseiller de l'entreprise, non assigné, ne voit rien. L'étranger non plus.
  RESET ROLE; PERFORM t3_test.agir('cons2');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 0 AND (SELECT count(*) FROM public.plans WHERE id = p) = 0, 'un conseiller non assigné ne voit rien');
  RESET ROLE; PERFORM t3_test.agir('etranger');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 0 AND (SELECT count(*) FROM conseil.pieces WHERE demande_id = d) = 0, 'un étranger ne voit pas la demande');
  -- Le chef d'équipe et l'ouvrier ne voient pas les demandes.
  RESET ROLE; PERFORM t3_test.agir('chef');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 0, 'le chef d''équipe ne voit pas les demandes');

  -- Le conseiller répond : transitions permises seulement.
  RESET ROLE; PERFORM t3_test.agir('cons');
  BEGIN
    UPDATE conseil.demandes SET statut = 'cloturee' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23514', 'le conseiller ne clôture pas : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE conseil.demandes SET objet = 'Détourné' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'le conseiller ne change pas l''objet : ' || COALESCE(code, 'aucune erreur'));
  UPDATE conseil.demandes SET statut = 'acceptee' WHERE id = d;
  UPDATE conseil.demandes SET statut = 'en_cours' WHERE id = d;
  BEGIN
    UPDATE conseil.demandes SET statut = 'repondue' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23514', 'une réponse vide est refusée : ' || COALESCE(code, 'aucune erreur'));
  UPDATE conseil.demandes SET statut = 'repondue', reponse = 'Cet engrais convient, fractionne en deux apports.' WHERE id = d;
  PERFORM t3_test.verifier((SELECT repondue_le IS NOT NULL FROM conseil.demandes WHERE id = d), 'la date de réponse est posée');

  -- Le demandeur lit la réponse, ne l'écrit pas, puis clôt.
  RESET ROLE; PERFORM t3_test.agir('ger');
  PERFORM t3_test.verifier((SELECT reponse FROM conseil.demandes WHERE id = d) LIKE 'Cet engrais%', 'le gérant lit la réponse');
  BEGIN
    UPDATE conseil.demandes SET reponse = 'Réponse falsifiée' WHERE id = d; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'le demandeur n''écrit pas la réponse : ' || COALESCE(code, 'aucune erreur'));
  UPDATE conseil.demandes SET statut = 'cloturee' WHERE id = d;
  PERFORM t3_test.verifier((SELECT cloturee_le IS NOT NULL FROM conseil.demandes WHERE id = d), 'la date de clôture est posée');

  -- Demande close : le conseiller perd tout accès.
  RESET ROLE; PERFORM t3_test.agir('cons');
  PERFORM t3_test.verifier((SELECT count(*) FROM public.plans WHERE id = p) = 0 AND (SELECT count(*) FROM core.cycles WHERE id = cy) = 0
    AND (SELECT count(*) FROM core.entreprises WHERE id = ent) = 0, 'demande clôturée : le conseiller n''a plus accès');

  -- Un conseiller retiré de l'équipe perd l'accès même si la demande reste ouverte.
  RESET ROLE; PERFORM t3_test.agir('ger');
  INSERT INTO conseil.demandes (entreprise_id, objet, type_expertise, conseiller_id, statut)
    VALUES (ent, 'Seconde demande', 'diagnostic', t3_test.id('cons2'), 'envoyee') RETURNING id INTO d;
  RESET ROLE; PERFORM t3_test.agir('prop');
  DELETE FROM core.membres WHERE entreprise_id = ent AND user_id = t3_test.id('cons2');
  RESET ROLE; PERFORM t3_test.agir('cons2');
  PERFORM t3_test.verifier((SELECT count(*) FROM conseil.demandes WHERE id = d) = 0, 'conseiller retiré de l''équipe : plus de demande visible');
  RESET ROLE;
END $$;

-- 4. Compte : crédits par entreprise.
DO $$
DECLARE
  ent UUID := current_setting('t3.ent')::uuid; ent2 UUID := current_setting('t3.ent2')::uuid;
  n INT; code TEXT; s INTEGER; ancien INTEGER;
BEGIN
  RESET ROLE; PERFORM t3_test.servir();
  -- Création d'une entreprise : portefeuille ouvert, 20 000 jetons offerts à la première seulement.
  PERFORM t3_test.verifier((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ent) = 20000, 'la première entreprise reçoit les 20 000 jetons offerts');
  PERFORM t3_test.verifier((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ent2) = 0, 'la deuxième entreprise du même utilisateur démarre à zéro');
  PERFORM t3_test.verifier((SELECT motif FROM compte.mouvements WHERE entreprise_id = ent) = 'offert', 'le versement est un mouvement offert');

  -- Débit : l'ouvrier paie sur le portefeuille de l'entreprise demandée.
  s := compte.debiter(t3_test.id('ouv'), 120, ent);
  PERFORM t3_test.verifier(s = 19880, 'débit de 120 jetons : 19880 (obtenu : ' || s || ')');
  s := compte.debiter(t3_test.id('prop'), 80);
  PERFORM t3_test.verifier(s = 19800, 'sans entreprise indiquée, la première entreprise du propriétaire paie : ' || s);
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.mouvements WHERE entreprise_id = ent AND delta < 0) = 2, 'deux mouvements de débit');
  PERFORM t3_test.verifier((SELECT solde_apres FROM compte.mouvements WHERE entreprise_id = ent AND delta = -80) = 19800, 'solde_apres tient le compte');
  BEGIN
    PERFORM compte.debiter(t3_test.id('prop'), -5); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code IS NOT NULL, 'un montant négatif est refusé');
  -- Le conseiller ne paie pas sur le portefeuille de l'entreprise (il n'est pas de l'équipe) : repli sur son solde personnel.
  s := compte.debiter(t3_test.id('cons'), 10, ent);
  PERFORM t3_test.verifier(s = 19990, 'un conseiller ne débite pas l''entreprise : repli sur le solde personnel (' || s || ')');
  PERFORM t3_test.verifier((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ent) = 19800, 'portefeuille intact');
  -- Utilisateur sans entreprise : ancien solde personnel (20 000 offerts, débit atomique d'avant).
  PERFORM t3_test.verifier(compte.solde(t3_test.id('seul')) = 20000, 'sans entreprise : 20 000 jetons personnels');
  s := compte.debiter(t3_test.id('seul'), 500);
  PERFORM t3_test.verifier(s = 19500 AND compte.solde(t3_test.id('seul')) = 19500, 'sans entreprise : débit sur l''ancien solde personnel');
  -- Crédit.
  s := compte.crediter(ent, 5000, 'achat', 'ref-test', t3_test.id('prop'));
  PERFORM t3_test.verifier(s = 24800, 'crédit d''achat');
  BEGIN
    PERFORM compte.crediter(ent, 5000, 'conversation'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code IS NOT NULL, 'un crédit ne prend pas le motif d''un débit');

  -- Même la clé de service ne modifie pas le solde ni le grand livre en direct.
  BEGIN
    UPDATE compte.portefeuilles SET solde = 999999 WHERE entreprise_id = ent; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'le solde ne se modifie pas directement : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    DELETE FROM compte.mouvements WHERE entreprise_id = ent; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'un mouvement ne s''efface pas : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE compte.mouvements SET delta = 1 WHERE entreprise_id = ent; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'un mouvement ne se modifie pas : ' || COALESCE(code, 'aucune erreur'));

  -- Les utilisateurs n'appellent pas les fonctions de débit.
  RESET ROLE; PERFORM t3_test.agir('prop');
  BEGIN
    PERFORM compte.debiter(t3_test.id('prop'), 1, ent); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'un utilisateur n''appelle pas compte.debiter : ' || COALESCE(code, 'aucune erreur'));
  BEGIN
    UPDATE compte.portefeuilles SET solde = 1000000 WHERE entreprise_id = ent; code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '42501', 'un utilisateur n''écrit pas le solde : ' || COALESCE(code, 'aucune erreur'));

  -- Lecture : propriétaire et gérant seulement.
  PERFORM t3_test.verifier((SELECT solde FROM compte.portefeuilles WHERE entreprise_id = ent) = 24800, 'le propriétaire lit le portefeuille');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.mouvements WHERE entreprise_id = ent) = 4, 'le propriétaire lit les mouvements');
  RESET ROLE; PERFORM t3_test.agir('ger');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.portefeuilles WHERE entreprise_id = ent) = 1, 'le gérant lit le portefeuille');
  RESET ROLE; PERFORM t3_test.agir('compta');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.portefeuilles WHERE entreprise_id = ent) = 0 AND (SELECT count(*) FROM compte.mouvements WHERE entreprise_id = ent) = 0,
    'le comptable ne lit ni le portefeuille ni les mouvements');
  RESET ROLE; PERFORM t3_test.agir('ouv');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.portefeuilles) = 0, 'l''ouvrier ne lit pas le portefeuille');
  RESET ROLE; PERFORM t3_test.agir('etranger');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.portefeuilles WHERE entreprise_id = ent) = 0, 'un étranger ne lit pas le portefeuille');

  -- Abonnement : le propriétaire seul le lit.
  RESET ROLE; PERFORM t3_test.servir();
  INSERT INTO compte.abonnements (entreprise_id, formule, statut, renouvellement) VALUES (ent, 'essentiel', 'actif', CURRENT_DATE + 30);
  BEGIN
    INSERT INTO compte.abonnements (entreprise_id, formule) VALUES (ent, 'pro'); code := NULL;
  EXCEPTION WHEN OTHERS THEN code := SQLSTATE; END;
  PERFORM t3_test.verifier(code = '23505', 'un seul abonnement non résilié par entreprise : ' || COALESCE(code, 'aucune erreur'));
  RESET ROLE; PERFORM t3_test.agir('prop');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.abonnements WHERE entreprise_id = ent) = 1, 'le propriétaire lit l''abonnement');
  RESET ROLE; PERFORM t3_test.agir('ger');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.abonnements WHERE entreprise_id = ent) = 0, 'le gérant ne lit pas l''abonnement');

  -- Un compte supprimé s'anonymise dans le grand livre (user_id nul), sans effacer le mouvement.
  RESET ROLE;
  DELETE FROM auth.users WHERE id = t3_test.id('ouv');
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.mouvements WHERE entreprise_id = ent AND delta = -120 AND user_id IS NULL) = 1,
    'compte supprimé : le mouvement reste, anonymisé');

  -- Suppression de l'entreprise : le portefeuille, les mouvements et les demandes partent avec elle (cascade).
  RESET ROLE; PERFORM t3_test.agir('prop');
  DELETE FROM public.cultisos WHERE id = ent2;
  RESET ROLE; PERFORM t3_test.servir();
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.portefeuilles WHERE entreprise_id = ent2) = 0, 'le portefeuille part avec l''entreprise');
  DELETE FROM core.entreprises WHERE id = ent;
  PERFORM t3_test.verifier((SELECT count(*) FROM compte.mouvements WHERE entreprise_id = ent) = 0
    AND (SELECT count(*) FROM conseil.demandes WHERE entreprise_id = ent) = 0
    AND (SELECT count(*) FROM core.activites WHERE entreprise_id = ent) = 0
    AND (SELECT count(*) FROM ops.operations WHERE entreprise_id = ent) = 0, 'suppression en cascade complète (mouvements, demandes, activités, opérations)');
  RESET ROLE;
  RAISE NOTICE 'T3_CONSEIL_COMPTE_OK';
END $$;
