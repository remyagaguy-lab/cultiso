-- Cultiso, tous les types d'utilisateurs (2 sur 2) : la personne (casquette « Moi »), les experts et l'équipe Cultiso.
-- Références : INTERFACES-PAR-TYPE-D-UTILISATEUR.md §5, §6, §7, §13, §14, §17, §19 ; CASQUETTES-ET-PASSAGES.md §7.
-- PAS appliqué en ligne : attend le feu vert de Remyaga. Même appliqué, tout reste fermé par les drapeaux.

CREATE SCHEMA personne;
GRANT USAGE ON SCHEMA personne TO authenticated, service_role;
INSERT INTO socle.drapeaux (cle, actif, note) VALUES
  ('personne.foyer', false, 'Cuisine et foyer'),
  ('personne.travail', false, 'Travail saisonnier'),
  ('personne.formation', false, 'Formations et devoirs de terrain'),
  ('personne.releves', false, 'Missions de relevé de prix'),
  ('reseau.experts', false, 'Espace des experts'),
  ('marche.approvisionnement', false, 'Listes d''achat des professionnels')
ON CONFLICT (cle) DO NOTHING;

-- ============================================================================
-- 1. LA CUISINE ET LE FOYER
-- ============================================================================
CREATE TABLE ref.ingredients (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL,
  -- Le mot à chercher sur le Marché. Absent : ingrédient de placard, qu'on n'y cherche pas.
  recherche TEXT,
  -- Sert aux interdits du foyer.
  famille TEXT NOT NULL CHECK (famille IN ('cereale', 'racine', 'legume', 'feuille', 'fruit', 'legumineuse', 'viande', 'porc', 'volaille', 'poisson', 'oeuf', 'lait', 'gras', 'condiment'))
);
CREATE TABLE ref.plats (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL,
  description TEXT NOT NULL,
  -- Les ingrédients seulement : aucune quantité ni durée tant qu'une recette n'a pas été vérifiée.
  essentiels TEXT[] NOT NULL,
  possibles TEXT[] NOT NULL DEFAULT '{}',
  statut TEXT NOT NULL DEFAULT 'a_valider' CHECK (statut IN ('a_valider', 'valide', 'retire'))
);
INSERT INTO ref.ingredients (code, nom, recherche, famille) VALUES
  ('mais', 'Maïs ou farine de maïs', 'maïs', 'cereale'), ('riz', 'Riz', 'riz', 'cereale'), ('sorgho', 'Sorgho ou mil', 'sorgho', 'cereale'),
  ('igname', 'Igname', 'igname', 'racine'), ('manioc', 'Manioc', 'manioc', 'racine'), ('gari', 'Gari', 'gari', 'racine'), ('patate_douce', 'Patate douce', 'patate', 'racine'),
  ('plantain', 'Banane plantain', 'plantain', 'fruit'), ('tomate', 'Tomate', 'tomate', 'legume'), ('oignon', 'Oignon', 'oignon', 'legume'), ('piment', 'Piment', 'piment', 'legume'),
  ('gombo', 'Gombo', 'gombo', 'legume'), ('aubergine', 'Aubergine', 'aubergine', 'legume'), ('carotte', 'Carotte', 'carotte', 'legume'), ('chou', 'Chou', 'chou', 'legume'),
  ('gboma', 'Feuilles de gboma', 'gboma', 'feuille'), ('ademe', 'Feuilles d''adémè', 'adémè', 'feuille'), ('epinard', 'Épinard ou amarante', 'amarante', 'feuille'), ('salade', 'Laitue', 'laitue', 'feuille'),
  ('niebe', 'Haricot niébé', 'niébé', 'legumineuse'), ('arachide', 'Arachide ou pâte d''arachide', 'arachide', 'legumineuse'), ('soja', 'Soja ou fromage de soja', 'soja', 'legumineuse'),
  ('poulet', 'Poulet ou pintade', 'poulet', 'volaille'), ('boeuf', 'Bœuf', 'bœuf', 'viande'), ('mouton', 'Mouton ou chèvre', 'mouton', 'viande'), ('porc', 'Porc', 'porc', 'porc'),
  ('poisson', 'Poisson frais, fumé ou séché', 'poisson', 'poisson'), ('oeuf', 'Œufs', 'œuf', 'oeuf'), ('wagashi', 'Fromage peuhl', 'wagashi', 'lait'), ('lait', 'Lait ou yaourt', 'lait', 'lait'),
  ('huile', 'Huile', NULL, 'gras'), ('huile_rouge', 'Huile rouge', 'huile de palme', 'gras'), ('noix_palme', 'Noix de palme', 'noix de palme', 'gras'), ('gingembre', 'Gingembre et ail', 'gingembre', 'condiment');
INSERT INTO ref.plats (code, nom, description, essentiels, possibles) VALUES
  ('gboma_dessi', 'Gboma dessi', 'Sauce de feuilles de gboma, avec une pâte ou du riz.', '{gboma,tomate,oignon,huile}', '{piment,poisson,boeuf,wagashi,gingembre}'),
  ('ademe_dessi', 'Adémè dessi', 'Sauce gluante de feuilles d''adémè, avec une pâte de maïs.', '{ademe,mais}', '{gombo,poisson,piment,oignon,boeuf}'),
  ('fufu_arachide', 'Foufou, sauce arachide', 'Igname pilée et sauce à la pâte d''arachide.', '{igname,arachide,tomate,oignon}', '{poulet,piment,gingembre,mouton}'),
  ('fufu_sauce_claire', 'Foufou, sauce claire', 'Igname pilée et bouillon épicé.', '{igname,tomate,oignon,piment}', '{poulet,mouton,poisson,gingembre}'),
  ('pate_gombo', 'Pâte de maïs, sauce gombo', 'Pâte de maïs et sauce de gombo frais.', '{mais,gombo}', '{poisson,oignon,tomate,piment,huile_rouge}'),
  ('djenkoume', 'Djenkoumé', 'Pâte rouge de maïs cuite dans un jus de tomate.', '{mais,tomate,oignon,huile}', '{poulet,piment,gingembre}'),
  ('riz_gras', 'Riz au gras', 'Riz cuit dans une sauce tomate.', '{riz,tomate,oignon,huile}', '{poulet,boeuf,poisson,carotte,chou,piment}'),
  ('ayimolou', 'Ayimolou', 'Riz et haricot cuits ensemble.', '{riz,niebe}', '{tomate,oignon,piment,poisson,oeuf,huile}'),
  ('veyi', 'Haricot et gari', 'Haricot cuit, huile rouge et gari.', '{niebe,gari}', '{huile_rouge,oignon,piment}'),
  ('riz_arachide', 'Riz, sauce arachide', 'Riz blanc et sauce à la pâte d''arachide.', '{riz,arachide,tomate,oignon}', '{poulet,boeuf,mouton,chou,carotte}'),
  ('ragout_igname', 'Ragoût d''igname', 'Igname mijotée dans une sauce tomate.', '{igname,tomate,oignon,huile}', '{poisson,boeuf,piment,oeuf}'),
  ('igname_oeuf', 'Igname frite et œufs', 'Igname frite avec une omelette.', '{igname,oeuf,huile}', '{oignon,tomate,piment}'),
  ('koliko', 'Koliko', 'Frites d''igname ou de patate douce, avec du piment.', '{igname,huile,piment}', '{patate_douce,poisson,tomate,oignon}'),
  ('alloco', 'Banane plantain frite', 'Plantain mûr frit.', '{plantain,huile}', '{oignon,tomate,piment,poisson,oeuf}'),
  ('graine', 'Sauce graine', 'Sauce de noix de palme, avec du foufou ou une pâte.', '{noix_palme,oignon,piment}', '{poisson,boeuf,poulet,aubergine,igname,mais}'),
  ('epinard_wagashi', 'Sauce feuille au fromage', 'Amarante et fromage peuhl.', '{epinard,wagashi,tomate,oignon}', '{huile,piment,mais,riz}'),
  ('poisson_braise', 'Poisson braisé', 'Poisson grillé, avec un accompagnement.', '{poisson,oignon,tomate}', '{piment,gingembre,plantain,manioc,gari}'),
  ('poulet_braise', 'Poulet braisé', 'Poulet grillé, avec un accompagnement.', '{poulet,oignon}', '{piment,gingembre,riz,igname,tomate}'),
  ('pate_sorgho', 'Pâte de sorgho, sauce feuille', 'Pâte de sorgho et feuilles.', '{sorgho,epinard}', '{oignon,tomate,arachide,poisson}'),
  ('soja_sauce', 'Fromage de soja en sauce', 'Soja frit dans une sauce tomate, sans viande.', '{soja,tomate,oignon,huile}', '{piment,riz,mais,carotte}'),
  ('salade_oeuf', 'Salade composée', 'Laitue, tomate et œufs.', '{salade,tomate,oeuf}', '{oignon,carotte,huile}'),
  ('bouillie', 'Bouillie de maïs', 'Bouillie du matin.', '{mais}', '{lait,arachide,soja}');

CREATE TABLE personne.foyers (
  user_id UUID PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  adultes INT NOT NULL DEFAULT 1 CHECK (adultes BETWEEN 1 AND 40),
  enfants INT NOT NULL DEFAULT 0 CHECK (enfants BETWEEN 0 AND 40),
  -- Des familles d'ingrédients, choisies par la personne. Jamais la raison.
  sans TEXT[] NOT NULL DEFAULT '{}',
  sans_piment BOOLEAN NOT NULL DEFAULT false,
  budget_semaine NUMERIC CHECK (budget_semaine IS NULL OR budget_semaine > 0),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE personne.reserves (
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  ingredient TEXT NOT NULL REFERENCES ref.ingredients(code) ON DELETE CASCADE,
  PRIMARY KEY (user_id, ingredient)
);
CREATE TABLE personne.menus (
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  jour DATE NOT NULL,
  moment TEXT NOT NULL CHECK (moment IN ('matin', 'midi', 'soir')),
  plat TEXT NOT NULL REFERENCES ref.plats(code) ON DELETE CASCADE,
  PRIMARY KEY (user_id, jour, moment)
);
CREATE TABLE personne.recettes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  texte TEXT NOT NULL CHECK (length(texte) BETWEEN 2 AND 5000),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- « Mes producteurs » : être prévenu quand ils publient.
CREATE TABLE personne.producteurs_suivis (
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  depuis TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entreprise_id)
);
CREATE FUNCTION personne.prevenir_abonnes() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE s RECORD;
BEGIN
  IF NEW.statut = 'publiee' THEN
    FOR s IN SELECT p.user_id, b.nom FROM personne.producteurs_suivis p JOIN marche.boutiques b ON b.entreprise_id = p.entreprise_id AND b.ouverte AND b.verifiee_le IS NOT NULL WHERE p.entreprise_id = NEW.entreprise_id LOOP
      PERFORM socle.signaler('offre.suivie', 'offre', NEW.id, NULL, s.user_id, s.nom || ' vient de publier', NEW.titre, '/marche/catalogue');
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER prevenir_abonnes AFTER INSERT ON marche.offres FOR EACH ROW EXECUTE FUNCTION personne.prevenir_abonnes();

-- ============================================================================
-- 2. LE TRAVAIL SAISONNIER : la mission, le pointage, la paie notée des deux côtés
-- ============================================================================
CREATE TABLE personne.travailleurs (
  user_id UUID PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  telephone TEXT NOT NULL CHECK (telephone ~ '^\+?[0-9 ]{8,20}$'),
  ville TEXT NOT NULL CHECK (length(btrim(ville)) BETWEEN 2 AND 120),
  competences TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(competences) <= 15),
  presentation TEXT CHECK (presentation IS NULL OR length(presentation) <= 800),
  majeur BOOLEAN NOT NULL CHECK (majeur),
  disponible BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE personne.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  titre TEXT NOT NULL CHECK (length(btrim(titre)) BETWEEN 3 AND 160),
  description TEXT CHECK (description IS NULL OR length(description) <= 2000),
  ville TEXT NOT NULL CHECK (length(btrim(ville)) BETWEEN 2 AND 120),
  debut DATE NOT NULL,
  fin DATE NOT NULL,
  places INT NOT NULL CHECK (places BETWEEN 1 AND 500),
  paie NUMERIC NOT NULL CHECK (paie > 0),
  paie_par TEXT NOT NULL CHECK (paie_par IN ('jour', 'tache')),
  repas BOOLEAN NOT NULL DEFAULT false,
  transport BOOLEAN NOT NULL DEFAULT false,
  statut TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'complete', 'terminee', 'annulee')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin >= debut AND fin - debut <= 184)
);
CREATE INDEX idx_missions_ouvertes ON personne.missions (statut, debut);
CREATE TABLE personne.engagements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES personne.missions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  statut TEXT NOT NULL DEFAULT 'demande' CHECK (statut IN ('demande', 'retenu', 'refuse', 'retire', 'termine')),
  montant_paye NUMERIC CHECK (montant_paye IS NULL OR montant_paye > 0),
  paye_le DATE,
  -- Le travailleur confirme avoir reçu : tant que ce n'est pas fait, la paie reste « annoncée ».
  recu_le DATE,
  note INT CHECK (note IS NULL OR note BETWEEN 1 AND 5),
  avis TEXT CHECK (avis IS NULL OR length(avis) <= 500),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mission_id, user_id)
);
CREATE INDEX idx_engagements_user ON personne.engagements (user_id, statut);
CREATE TABLE personne.presences (
  engagement_id UUID NOT NULL REFERENCES personne.engagements(id) ON DELETE CASCADE,
  jour DATE NOT NULL,
  part NUMERIC NOT NULL DEFAULT 1 CHECK (part IN (0.5, 1)),
  note_par UUID DEFAULT auth.uid(),
  PRIMARY KEY (engagement_id, jour)
);
CREATE FUNCTION personne.employeur_de(p_engagement UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT EXISTS (SELECT 1 FROM personne.engagements e JOIN personne.missions m ON m.id = e.mission_id WHERE e.id = p_engagement AND org.peut_gerer(m.entreprise_id));
$$;
CREATE FUNCTION personne.voit_travailleur(p_user UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT EXISTS (SELECT 1 FROM personne.engagements e JOIN personne.missions m ON m.id = e.mission_id WHERE e.user_id = p_user AND e.statut IN ('retenu', 'termine') AND org.peut_gerer(m.entreprise_id));
$$;
CREATE FUNCTION personne.demander_mission(p_mission UUID) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE m personne.missions; v UUID;
BEGIN
  PERFORM socle.exiger_drapeau('personne.travail');
  SELECT * INTO m FROM personne.missions WHERE id = p_mission;
  IF m.id IS NULL OR m.statut <> 'ouverte' OR m.fin < current_date THEN RAISE EXCEPTION 'Cette mission n''est plus ouverte.' USING ERRCODE = 'check_violation'; END IF;
  IF org.peut_gerer(m.entreprise_id) THEN RAISE EXCEPTION 'C''est ta propre mission.' USING ERRCODE = 'check_violation'; END IF;
  IF NOT EXISTS (SELECT 1 FROM personne.travailleurs WHERE user_id = auth.uid()) THEN RAISE EXCEPTION 'Remplis d''abord ton profil de travail.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO personne.engagements (mission_id, user_id) VALUES (p_mission, auth.uid())
  ON CONFLICT (mission_id, user_id) DO UPDATE SET statut = 'demande' WHERE personne.engagements.statut = 'retire' RETURNING id INTO v;
  IF v IS NOT NULL THEN PERFORM socle.signaler('mission.demandee', 'engagement', v, m.entreprise_id, NULL, 'Quelqu''un veut travailler avec toi', m.titre, '/gestion/missions'); END IF;
  RETURN v;
END;
$$;
CREATE FUNCTION personne.repondre_engagement(p_engagement UUID, p_retenir BOOLEAN) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE e personne.engagements; m personne.missions; v_pris INT;
BEGIN
  SELECT * INTO e FROM personne.engagements WHERE id = p_engagement;
  -- La mission est verrouillée : deux réponses en même temps ne dépassent pas le nombre de places.
  SELECT * INTO m FROM personne.missions WHERE id = e.mission_id FOR UPDATE;
  IF m.id IS NULL OR NOT org.peut_gerer(m.entreprise_id) THEN RAISE EXCEPTION 'Demande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  SELECT count(*) INTO v_pris FROM personne.engagements WHERE mission_id = m.id AND statut IN ('retenu', 'termine');
  IF p_retenir AND v_pris >= m.places THEN RAISE EXCEPTION 'Toutes les places sont prises.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE personne.engagements SET statut = CASE WHEN p_retenir THEN 'retenu' ELSE 'refuse' END WHERE id = p_engagement AND statut = 'demande';
  IF NOT FOUND THEN RAISE EXCEPTION 'Cette demande a déjà reçu une réponse.' USING ERRCODE = 'check_violation'; END IF;
  IF p_retenir AND v_pris + 1 = m.places THEN UPDATE personne.missions SET statut = 'complete' WHERE id = m.id; END IF;
  PERFORM socle.signaler(CASE WHEN p_retenir THEN 'mission.retenue' ELSE 'mission.refusee' END, 'engagement', e.id, NULL, e.user_id, CASE WHEN p_retenir THEN 'Tu es retenu' ELSE 'Mission non retenue' END, m.titre, '/moi/travail');
END;
$$;
CREATE FUNCTION personne.retirer_demande(p_engagement UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE v UUID;
BEGIN
  UPDATE personne.engagements e SET statut = 'retire' WHERE e.id = p_engagement AND e.user_id = auth.uid() AND e.statut IN ('demande', 'retenu') AND e.paye_le IS NULL
    AND NOT EXISTS (SELECT 1 FROM personne.presences p WHERE p.engagement_id = e.id) RETURNING mission_id INTO v;
  IF v IS NULL THEN RAISE EXCEPTION 'Cette mission a commencé : vois avec l''employeur.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE personne.missions SET statut = 'ouverte' WHERE id = v AND statut = 'complete';
END;
$$;
CREATE FUNCTION personne.pointer(p_engagement UUID, p_jour DATE, p_part NUMERIC) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
BEGIN
  IF NOT personne.employeur_de(p_engagement) THEN RAISE EXCEPTION 'Travailleur introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_jour > current_date OR NOT EXISTS (SELECT 1 FROM personne.engagements e JOIN personne.missions m ON m.id = e.mission_id WHERE e.id = p_engagement AND e.statut = 'retenu' AND e.paye_le IS NULL AND p_jour BETWEEN m.debut AND m.fin) THEN
    RAISE EXCEPTION 'Ce jour ne peut pas être pointé.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_part = 0 THEN DELETE FROM personne.presences WHERE engagement_id = p_engagement AND jour = p_jour;
  ELSE INSERT INTO personne.presences (engagement_id, jour, part) VALUES (p_engagement, p_jour, p_part) ON CONFLICT (engagement_id, jour) DO UPDATE SET part = EXCLUDED.part, note_par = auth.uid(); END IF;
END;
$$;
-- L'employeur note ce qu'il a payé : la dépense entre dans sa Gestion, le travailleur confirme de son côté.
CREATE FUNCTION personne.noter_paie(p_engagement UUID, p_montant NUMERIC, p_note INT DEFAULT NULL, p_avis TEXT DEFAULT NULL) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE e personne.engagements; m personne.missions;
BEGIN
  IF NOT personne.employeur_de(p_engagement) THEN RAISE EXCEPTION 'Travailleur introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  UPDATE personne.engagements SET statut = 'termine', montant_paye = p_montant, paye_le = current_date, note = p_note, avis = NULLIF(btrim(p_avis), '') WHERE id = p_engagement AND statut = 'retenu' RETURNING * INTO e;
  IF e.id IS NULL THEN RAISE EXCEPTION 'Cette paie est déjà notée.' USING ERRCODE = 'check_violation'; END IF;
  IF COALESCE(p_montant, 0) <= 0 THEN RAISE EXCEPTION 'Indique le montant payé.' USING ERRCODE = 'check_violation'; END IF;
  SELECT * INTO m FROM personne.missions WHERE id = e.mission_id;
  INSERT INTO ops.operations (entreprise_id, type_operation, libelle, montant, source) VALUES (m.entreprise_id, 'depense', left('Paie : ' || m.titre, 200), p_montant, 'formulaire');
  PERFORM socle.signaler('mission.payee', 'engagement', e.id, NULL, e.user_id, 'Paie notée par l''employeur', to_char(p_montant, 'FM999G999G990') || ' FCFA. Confirme si tu les as reçus.', '/moi/travail');
END;
$$;
CREATE FUNCTION personne.confirmer_paie(p_engagement UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
BEGIN
  UPDATE personne.engagements SET recu_le = current_date WHERE id = p_engagement AND user_id = auth.uid() AND paye_le IS NOT NULL AND recu_le IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Aucune paie à confirmer.' USING ERRCODE = 'check_violation'; END IF;
END;
$$;
-- Ce que le travailleur voit : ses missions, et de quoi faire une attestation. Le téléphone de la ferme n'y est pas.
CREATE FUNCTION personne.mes_missions()
RETURNS TABLE (id UUID, mission_id UUID, titre TEXT, employeur TEXT, ville TEXT, debut DATE, fin DATE, paie NUMERIC, paie_par TEXT, statut TEXT, jours NUMERIC, montant_paye NUMERIC, paye_le DATE, recu_le DATE, note INT, avis TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT e.id, m.id, m.titre, o.nom, m.ville, m.debut, m.fin, m.paie, m.paie_par, e.statut, COALESCE((SELECT sum(part) FROM personne.presences p WHERE p.engagement_id = e.id), 0), e.montant_paye, e.paye_le, e.recu_le, e.note, e.avis
  FROM personne.engagements e JOIN personne.missions m ON m.id = e.mission_id JOIN org.entreprises o ON o.id = m.entreprise_id WHERE e.user_id = auth.uid() ORDER BY m.debut DESC;
$$;
CREATE FUNCTION personne.missions_ouvertes()
RETURNS TABLE (id UUID, titre TEXT, description TEXT, employeur TEXT, ville TEXT, debut DATE, fin DATE, places INT, prises BIGINT, paie NUMERIC, paie_par TEXT, repas BOOLEAN, transport BOOLEAN, deja BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT m.id, m.titre, m.description, o.nom, m.ville, m.debut, m.fin, m.places, (SELECT count(*) FROM personne.engagements e WHERE e.mission_id = m.id AND e.statut = 'retenu'), m.paie, m.paie_par, m.repas, m.transport,
    EXISTS (SELECT 1 FROM personne.engagements e WHERE e.mission_id = m.id AND e.user_id = auth.uid() AND e.statut <> 'retire')
  FROM personne.missions m JOIN org.entreprises o ON o.id = m.entreprise_id
  WHERE auth.uid() IS NOT NULL AND socle.drapeau_actif('personne.travail') AND m.statut = 'ouverte' AND m.fin >= current_date AND NOT org.peut_gerer(m.entreprise_id) ORDER BY m.debut LIMIT 100;
$$;
-- Ce que l'employeur voit d'une demande : les compétences et les avis ; le téléphone seulement une fois la personne retenue.
CREATE FUNCTION personne.demandes_recues(p_entreprise UUID)
RETURNS TABLE (id UUID, mission_id UUID, nom TEXT, ville TEXT, telephone TEXT, competences TEXT[], presentation TEXT, statut TEXT, jours NUMERIC, presences JSONB, montant_paye NUMERIC, recu_le DATE, missions_faites BIGINT, note_moyenne NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT e.id, m.id, t.nom, t.ville, CASE WHEN e.statut IN ('retenu', 'termine') THEN t.telephone END, t.competences, t.presentation, e.statut,
    COALESCE((SELECT sum(part) FROM personne.presences p WHERE p.engagement_id = e.id), 0), COALESCE((SELECT jsonb_object_agg(jour, part) FROM personne.presences p WHERE p.engagement_id = e.id), '{}'), e.montant_paye, e.recu_le,
    (SELECT count(*) FROM personne.engagements x WHERE x.user_id = e.user_id AND x.statut = 'termine'), (SELECT round(avg(x.note), 1) FROM personne.engagements x WHERE x.user_id = e.user_id AND x.note IS NOT NULL)
  FROM personne.engagements e JOIN personne.missions m ON m.id = e.mission_id JOIN personne.travailleurs t ON t.user_id = e.user_id
  WHERE m.entreprise_id = p_entreprise AND org.peut_gerer(p_entreprise) AND e.statut <> 'retire' ORDER BY e.cree_le;
$$;

-- ============================================================================
-- 3. LA FORMATION : apprendre en faisant, et un certificat donné par le formateur
-- ============================================================================
CREATE TABLE personne.formations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  titre TEXT NOT NULL CHECK (length(btrim(titre)) BETWEEN 3 AND 160),
  resume TEXT NOT NULL CHECK (length(btrim(resume)) BETWEEN 10 AND 1500),
  formateur TEXT CHECK (formateur IS NULL OR length(formateur) <= 120),
  debut DATE,
  ouverte BOOLEAN NOT NULL DEFAULT false,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE personne.modules_formation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formation_id UUID NOT NULL REFERENCES personne.formations(id) ON DELETE CASCADE,
  ordre INT NOT NULL CHECK (ordre > 0),
  titre TEXT NOT NULL CHECK (length(btrim(titre)) BETWEEN 2 AND 160),
  contenu TEXT NOT NULL CHECK (length(contenu) BETWEEN 10 AND 20000),
  devoir TEXT CHECK (devoir IS NULL OR length(devoir) BETWEEN 5 AND 2000),
  -- Où le devoir se fait dans Cultiso.
  lien TEXT CHECK (lien IS NULL OR lien ~ '^/(gestion|projets|marche|cultisia)(/[a-z0-9/_-]*)?$'),
  UNIQUE (formation_id, ordre)
);
CREATE TABLE personne.inscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formation_id UUID NOT NULL REFERENCES personne.formations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  certificat TEXT UNIQUE,
  certifie_le DATE,
  certifie_par UUID,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (formation_id, user_id)
);
CREATE TABLE personne.devoirs (
  inscription_id UUID NOT NULL REFERENCES personne.inscriptions(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES personne.modules_formation(id) ON DELETE CASCADE,
  reponse TEXT CHECK (reponse IS NULL OR length(reponse) <= 5000),
  statut TEXT NOT NULL DEFAULT 'rendu' CHECK (statut IN ('rendu', 'a_reprendre', 'valide')),
  retour TEXT CHECK (retour IS NULL OR length(retour) <= 2000),
  rendu_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (inscription_id, module_id)
);
CREATE FUNCTION personne.forme(p_formation UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT EXISTS (SELECT 1 FROM personne.formations f WHERE f.id = p_formation AND org.peut_gerer(f.organisation_id));
$$;
CREATE FUNCTION personne.inscrit(p_formation UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = personne AS $$
  SELECT EXISTS (SELECT 1 FROM personne.inscriptions i WHERE i.formation_id = p_formation AND i.user_id = auth.uid());
$$;
CREATE FUNCTION personne.rendre_devoir(p_module UUID, p_reponse TEXT) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE i personne.inscriptions; m personne.modules_formation;
BEGIN
  PERFORM socle.exiger_drapeau('personne.formation');
  SELECT * INTO m FROM personne.modules_formation WHERE id = p_module;
  SELECT * INTO i FROM personne.inscriptions WHERE formation_id = m.formation_id AND user_id = auth.uid();
  IF i.id IS NULL THEN RAISE EXCEPTION 'Inscris-toi d''abord à cette formation.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF m.devoir IS NOT NULL AND length(btrim(COALESCE(p_reponse, ''))) < 3 THEN RAISE EXCEPTION 'Raconte en une phrase ce que tu as fait.' USING ERRCODE = 'check_violation'; END IF;
  -- Un module sans devoir est acquis dès qu'il est lu.
  INSERT INTO personne.devoirs (inscription_id, module_id, reponse, statut) VALUES (i.id, p_module, NULLIF(btrim(p_reponse), ''), CASE WHEN m.devoir IS NULL THEN 'valide' ELSE 'rendu' END)
  ON CONFLICT (inscription_id, module_id) DO UPDATE SET reponse = EXCLUDED.reponse, statut = EXCLUDED.statut, rendu_le = now() WHERE personne.devoirs.statut <> 'valide';
  IF m.devoir IS NOT NULL THEN PERFORM socle.signaler('devoir.rendu', 'devoir', p_module, f.organisation_id, NULL, 'Devoir à lire', i.nom || ' : ' || m.titre, '/partenaire/formations') FROM personne.formations f WHERE f.id = m.formation_id; END IF;
END;
$$;
CREATE FUNCTION personne.corriger_devoir(p_inscription UUID, p_module UUID, p_valide BOOLEAN, p_retour TEXT DEFAULT NULL) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE i personne.inscriptions;
BEGIN
  SELECT * INTO i FROM personne.inscriptions WHERE id = p_inscription;
  IF i.id IS NULL OR NOT personne.forme(i.formation_id) THEN RAISE EXCEPTION 'Devoir introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF i.user_id = auth.uid() THEN RAISE EXCEPTION 'On ne corrige pas son propre devoir.' USING ERRCODE = 'insufficient_privilege'; END IF;
  UPDATE personne.devoirs SET statut = CASE WHEN p_valide THEN 'valide' ELSE 'a_reprendre' END, retour = NULLIF(btrim(p_retour), '') WHERE inscription_id = p_inscription AND module_id = p_module AND statut <> 'valide';
  IF NOT FOUND THEN RAISE EXCEPTION 'Ce devoir est déjà validé, ou pas encore rendu.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM socle.signaler('devoir.corrige', 'devoir', p_module, NULL, i.user_id, CASE WHEN p_valide THEN 'Devoir validé' ELSE 'Devoir à reprendre' END, NULLIF(btrim(p_retour), ''), '/moi/formations');
END;
$$;
CREATE FUNCTION personne.certifier(p_inscription UUID) RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE i personne.inscriptions; v TEXT;
BEGIN
  SELECT * INTO i FROM personne.inscriptions WHERE id = p_inscription FOR UPDATE;
  IF i.id IS NULL OR NOT personne.forme(i.formation_id) OR i.user_id = auth.uid() THEN RAISE EXCEPTION 'Le certificat est donné par le formateur, jamais par soi-même.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF i.certificat IS NOT NULL THEN RETURN i.certificat; END IF;
  IF NOT EXISTS (SELECT 1 FROM personne.modules_formation WHERE formation_id = i.formation_id) OR EXISTS (SELECT 1 FROM personne.modules_formation m WHERE m.formation_id = i.formation_id
      AND NOT EXISTS (SELECT 1 FROM personne.devoirs d WHERE d.module_id = m.id AND d.inscription_id = i.id AND d.statut = 'valide')) THEN
    RAISE EXCEPTION 'Tous les modules doivent d''abord être validés.' USING ERRCODE = 'check_violation';
  END IF;
  v := 'CUL-' || to_char(current_date, 'YYYY') || '-' || upper(left(replace(gen_random_uuid()::TEXT, '-', ''), 8));
  UPDATE personne.inscriptions SET certificat = v, certifie_le = current_date, certifie_par = auth.uid() WHERE id = p_inscription;
  PERFORM socle.signaler('certificat.donne', 'inscription', p_inscription, NULL, i.user_id, 'Ton certificat est prêt', v, '/moi/formations');
  RETURN v;
END;
$$;

-- ============================================================================
-- 4. LES MISSIONS DE RELEVÉ DE PRIX
-- ============================================================================
CREATE TABLE personne.missions_prix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  marche_id UUID NOT NULL REFERENCES prix.marches(id) ON DELETE CASCADE,
  produit_id UUID NOT NULL REFERENCES ref.produits(id) ON DELETE CASCADE,
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  jour DATE NOT NULL,
  statut TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'prise', 'faite', 'annulee')),
  pris_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  releve_id UUID REFERENCES prix.releves(id) ON DELETE SET NULL,
  UNIQUE (marche_id, produit_id, jour, unite)
);
CREATE FUNCTION personne.prendre_releve(p_mission UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
BEGIN
  PERFORM socle.exiger_drapeau('personne.releves');
  UPDATE personne.missions_prix SET statut = 'prise', pris_par = auth.uid() WHERE id = p_mission AND statut = 'ouverte' AND jour >= current_date;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ce relevé vient d''être pris par quelqu''un d''autre.' USING ERRCODE = 'check_violation'; END IF;
END;
$$;
CREATE FUNCTION personne.rendre_releve(p_mission UUID, p_prix NUMERIC) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = personne AS $$
DECLARE m personne.missions_prix; v UUID;
BEGIN
  SELECT * INTO m FROM personne.missions_prix WHERE id = p_mission AND statut = 'prise' AND pris_par = auth.uid() FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'Prends d''abord ce relevé.' USING ERRCODE = 'check_violation'; END IF;
  IF m.jour > current_date THEN RAISE EXCEPTION 'Ce relevé se fait le jour du marché.' USING ERRCODE = 'check_violation'; END IF;
  -- Le relevé reste « proposé » : un modérateur le valide avant qu'il soit public.
  INSERT INTO prix.releves (produit_id, marche_id, prix, unite, circuit, date_releve, contributeur) VALUES (m.produit_id, m.marche_id, p_prix, m.unite, 'detail', current_date, auth.uid()) RETURNING id INTO v;
  UPDATE personne.missions_prix SET statut = 'faite', releve_id = v WHERE id = p_mission;
END;
$$;

-- ============================================================================
-- 5. LES LISTES D'ACHAT DU RESTAURANT, DE L'HÔTEL, DE LA CANTINE
-- ============================================================================
CREATE TABLE marche.listes_achat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  -- [{ "produit_id", "produit", "quantite", "unite" }] : les produits, pas les offres. L'offre du jour est choisie au moment de commander.
  lignes JSONB NOT NULL CHECK (jsonb_typeof(lignes) = 'array' AND jsonb_array_length(lignes) BETWEEN 1 AND 50),
  tous_les_jours INT CHECK (tous_les_jours IS NULL OR tous_les_jours BETWEEN 1 AND 90),
  prochaine_le DATE,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. LES EXPERTS
-- ============================================================================
CREATE TABLE conseil.experts (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  specialites TEXT[] NOT NULL DEFAULT '{}',
  ville TEXT,
  presentation TEXT CHECK (presentation IS NULL OR length(presentation) <= 1500),
  disponible BOOLEAN NOT NULL DEFAULT true,
  verifie_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  suspendu_le TIMESTAMPTZ
);
ALTER TABLE conseil.demandes ADD COLUMN visite_le TIMESTAMPTZ, ADD COLUMN honoraires NUMERIC CHECK (honoraires IS NULL OR honoraires >= 0), ADD COLUMN honoraires_recus_le DATE,
  ADD COLUMN note INT CHECK (note IS NULL OR note BETWEEN 1 AND 5);
CREATE TABLE conseil.installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  demande_id UUID NOT NULL,
  expert_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  appareil TEXT NOT NULL CHECK (length(btrim(appareil)) BETWEEN 2 AND 160),
  reference TEXT CHECK (reference IS NULL OR length(reference) <= 120),
  pose_le DATE NOT NULL DEFAULT current_date,
  entretien_le DATE,
  etat TEXT NOT NULL DEFAULT 'relie' CHECK (etat IN ('relie', 'muet', 'a_reparer', 'retire')),
  note TEXT CHECK (note IS NULL OR length(note) <= 1000),
  FOREIGN KEY (demande_id, entreprise_id) REFERENCES conseil.demandes(id, entreprise_id) ON DELETE CASCADE
);
CREATE OR REPLACE FUNCTION conseil.garder_demande()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, conseil
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF NEW.conseiller_id IS NOT NULL AND org.role_effectif_de(NEW.entreprise_id, NEW.conseiller_id) IS DISTINCT FROM 'conseiller' THEN
    RAISE EXCEPTION 'Le conseiller d''une demande doit être invité dans l''entreprise avec le rôle conseiller.' USING ERRCODE = 'check_violation';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      IF NEW.statut NOT IN ('brouillon', 'envoyee') OR NEW.reponse IS NOT NULL THEN
        RAISE EXCEPTION 'Une demande commence en brouillon ou envoyée, sans réponse.' USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.demandeur_id <> auth.uid() THEN
        RAISE EXCEPTION 'Tu ne peux faire une demande qu''en ton propre nom.' USING ERRCODE = 'insufficient_privilege';
      END IF;
    END IF;
    IF NEW.statut = 'envoyee' AND NEW.envoyee_le IS NULL THEN NEW.envoyee_le := now(); END IF;
    RETURN NEW;
  END IF;

  -- Mise à jour.
  IF NEW.entreprise_id <> OLD.entreprise_id OR NEW.demandeur_id <> OLD.demandeur_id THEN
    RAISE EXCEPTION 'L''entreprise et le demandeur d''une demande ne changent pas.' USING ERRCODE = 'check_violation';
  END IF;
  IF auth.uid() IS NOT NULL THEN
    v_role := org.role_effectif(OLD.entreprise_id);
    -- Les honoraires sont dits et encaissés par l'expert ; la note est donnée par l'entreprise.
    IF (NEW.honoraires, NEW.honoraires_recus_le, NEW.visite_le) IS DISTINCT FROM (OLD.honoraires, OLD.honoraires_recus_le, OLD.visite_le) AND OLD.conseiller_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'La visite et les honoraires sont notés par l''expert.' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NEW.note IS DISTINCT FROM OLD.note AND (NOT org.peut_gerer(OLD.entreprise_id) OR OLD.statut NOT IN ('repondue', 'cloturee')) THEN
      RAISE EXCEPTION 'L''entreprise donne son avis une fois la réponse reçue.' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF site.est_admin() AND NOT org.est_membre(OLD.entreprise_id) AND OLD.statut = 'envoyee' AND NEW.statut = 'envoyee'
       AND (NEW.objet, NEW.type_expertise, NEW.message, NEW.reponse) IS NOT DISTINCT FROM (OLD.objet, OLD.type_expertise, OLD.message, OLD.reponse) THEN
      -- L'équipe Cultiso choisit l'expert, et ne touche à rien d'autre.
      RETURN NEW;
    ELSIF OLD.conseiller_id = auth.uid() AND v_role = 'conseiller' THEN
      -- Le conseiller ne touche qu'au statut et à sa réponse.
      IF NEW.objet <> OLD.objet OR NEW.type_expertise <> OLD.type_expertise OR NEW.message IS DISTINCT FROM OLD.message
         OR NEW.conseiller_id IS DISTINCT FROM OLD.conseiller_id THEN
        RAISE EXCEPTION 'Le conseiller ne modifie que le statut et la réponse.' USING ERRCODE = 'insufficient_privilege';
      END IF;
      IF NOT ((OLD.statut = 'envoyee' AND NEW.statut IN ('acceptee', 'refusee'))
           OR (OLD.statut = 'acceptee' AND NEW.statut = 'en_cours')
           OR (OLD.statut IN ('acceptee', 'en_cours') AND NEW.statut = 'repondue')
           OR (OLD.statut = NEW.statut AND OLD.statut IN ('en_cours', 'repondue'))) THEN
        RAISE EXCEPTION 'Transition non permise pour le conseiller : % vers %.', OLD.statut, NEW.statut USING ERRCODE = 'check_violation';
      END IF;
    ELSIF org.peut_gerer(OLD.entreprise_id) THEN
      IF NEW.reponse IS DISTINCT FROM OLD.reponse OR NEW.repondue_le IS DISTINCT FROM OLD.repondue_le THEN
        RAISE EXCEPTION 'La réponse est écrite par le conseiller.' USING ERRCODE = 'insufficient_privilege';
      END IF;
      IF OLD.statut <> 'brouillon' AND (NEW.objet <> OLD.objet OR NEW.type_expertise <> OLD.type_expertise
         OR NEW.message IS DISTINCT FROM OLD.message OR NEW.conseiller_id IS DISTINCT FROM OLD.conseiller_id) THEN
        RAISE EXCEPTION 'Une demande envoyée ne se réécrit pas : annule-la et fais-en une autre.' USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.statut <> OLD.statut AND NOT ((OLD.statut = 'brouillon' AND NEW.statut IN ('envoyee', 'annulee'))
           OR (OLD.statut IN ('envoyee', 'acceptee', 'en_cours') AND NEW.statut = 'annulee')
           OR (OLD.statut = 'repondue' AND NEW.statut = 'cloturee')) THEN
        RAISE EXCEPTION 'Transition non permise pour le demandeur : % vers %.', OLD.statut, NEW.statut USING ERRCODE = 'check_violation';
      END IF;
    ELSE
      RAISE EXCEPTION 'Tu ne peux pas modifier cette demande.' USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  IF NEW.statut = 'envoyee' AND OLD.statut <> 'envoyee' THEN NEW.envoyee_le := now(); END IF;
  IF NEW.statut = 'repondue' AND OLD.statut <> 'repondue' THEN NEW.repondue_le := COALESCE(NEW.repondue_le, now()); END IF;
  IF NEW.statut = 'cloturee' AND OLD.statut <> 'cloturee' THEN NEW.cloturee_le := now(); END IF;
  RETURN NEW;
END;
$$;

-- L'expert retenu entre comme conseiller : il ne lit que le dossier joint à la demande.
CREATE FUNCTION conseil.affecter(p_demande UUID, p_expert UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = conseil AS $$
DECLARE d conseil.demandes;
BEGIN
  IF NOT site.est_admin() THEN RAISE EXCEPTION 'Réservé à l''équipe Cultiso.' USING ERRCODE = 'insufficient_privilege'; END IF;
  SELECT * INTO d FROM conseil.demandes WHERE id = p_demande FOR UPDATE;
  IF d.id IS NULL OR d.statut <> 'envoyee' THEN RAISE EXCEPTION 'Cette demande n''attend pas d''expert.' USING ERRCODE = 'check_violation'; END IF;
  IF org.est_membre(d.entreprise_id) THEN RAISE EXCEPTION 'Tu fais partie de cette entreprise : un collègue doit choisir.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF NOT EXISTS (SELECT 1 FROM conseil.experts WHERE user_id = p_expert AND suspendu_le IS NULL) THEN RAISE EXCEPTION 'Cet expert n''est pas vérifié.' USING ERRCODE = 'check_violation'; END IF;
  -- Pas de juge et partie : quelqu'un de l'entreprise ne peut pas l'expertiser.
  IF COALESCE(org.role_effectif_de(d.entreprise_id, p_expert), 'conseiller') <> 'conseiller' THEN RAISE EXCEPTION 'Cette personne travaille déjà dans l''entreprise.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO org.membres (entreprise_id, user_id, role) VALUES (d.entreprise_id, p_expert, 'conseiller') ON CONFLICT DO NOTHING;
  UPDATE conseil.demandes SET conseiller_id = p_expert WHERE id = p_demande;
  PERFORM socle.signaler('demande.affectee', 'demande', p_demande, NULL, p_expert, 'Nouvelle mission', d.objet, '/expert/missions');
END;
$$;
CREATE FUNCTION conseil.mes_missions()
RETURNS TABLE (id UUID, entreprise_id UUID, entreprise TEXT, ville TEXT, objet TEXT, type_expertise TEXT, message TEXT, statut TEXT, reponse TEXT, visite_le TIMESTAMPTZ, honoraires NUMERIC, honoraires_recus_le DATE, note INT, envoyee_le TIMESTAMPTZ, pieces JSONB)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = conseil AS $$
  SELECT d.id, e.id, e.nom, e.ville, d.objet, d.type_expertise, d.message, d.statut, d.reponse, d.visite_le, d.honoraires, d.honoraires_recus_le, d.note, d.envoyee_le,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('nature', p.nature, 'libelle', COALESCE(p.libelle, v.libelle, c.nom, a.libelle), 'plan_id', p.plan_id)) FROM conseil.pieces p LEFT JOIN plan.versions v ON v.id = p.plan_id
      LEFT JOIN exploitation.cycles c ON c.id = p.cycle_id LEFT JOIN exploitation.activites a ON a.id = p.activite_id WHERE p.demande_id = d.id), '[]')
  FROM conseil.demandes d JOIN org.entreprises e ON e.id = d.entreprise_id
  WHERE d.conseiller_id = auth.uid() AND d.statut NOT IN ('brouillon', 'annulee', 'refusee') ORDER BY (d.statut IN ('repondue', 'cloturee')), d.visite_le NULLS LAST, d.envoyee_le;
$$;

-- ============================================================================
-- 7. L'ÉQUIPE CULTISO : une seule file, et personne ne se vérifie soi-même
-- ============================================================================
CREATE FUNCTION reseau.a_verifier()
RETURNS TABLE (genre TEXT, id UUID, nom TEXT, detail TEXT, depuis TIMESTAMPTZ, conflit BOOLEAN) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT * FROM (
    SELECT 'boutique', b.entreprise_id, b.nom, concat_ws(' · ', e.nom, b.ville), b.cree_le, org.est_membre(e.id) FROM marche.boutiques b JOIN org.entreprises e ON e.id = b.entreprise_id WHERE b.verifiee_le IS NULL AND b.ouverte
    UNION ALL SELECT 'societe', s.entreprise_id, e.nom, concat_ws(' · ', 'Société de livraison', e.ville), s.cree_le, org.est_membre(e.id) FROM livraison.societes s JOIN org.entreprises e ON e.id = s.entreprise_id WHERE s.statut IN ('candidature', 'en_verification')
    UNION ALL SELECT 'livreur', l.id, l.nom, 'Livreur de ' || e.nom, l.verifie_societe_le, l.user_id = auth.uid() OR org.est_membre(e.id) FROM livraison.livreurs l JOIN org.entreprises e ON e.id = l.entreprise_id WHERE l.verifie_cultiso_le IS NULL AND l.verifie_societe_le IS NOT NULL AND l.suspendu_le IS NULL
    UNION ALL SELECT 'candidature', c.id, c.nom, concat_ws(' · ', CASE c.genre WHEN 'financeur' THEN 'Banque ou microfinance' WHEN 'programme' THEN 'Programme ou ONG' ELSE 'Expert' END, c.ville, NULLIF(array_to_string(c.specialites, ', '), ''), c.message), c.cree_le, c.user_id = auth.uid() FROM reseau.candidatures c WHERE c.statut = 'envoyee'
    UNION ALL SELECT 'module', m.entreprise_id, e.nom, CASE m.module WHEN 'agrofourniture' THEN 'Vente d''intrants : contrôler l''agrément' WHEN 'conservation' THEN 'Lieu de conservation' ELSE m.module END, m.allume_le, org.est_membre(e.id) FROM org.modules_entreprise m JOIN org.entreprises e ON e.id = m.entreprise_id WHERE m.etat = 'en_attente' AND m.module <> 'livraison'
    UNION ALL SELECT 'demande_expert', d.id, d.objet, concat_ws(' · ', e.nom, e.ville), d.envoyee_le, org.est_membre(e.id) FROM conseil.demandes d JOIN org.entreprises e ON e.id = d.entreprise_id WHERE d.statut = 'envoyee' AND d.conseiller_id IS NULL
  ) x(genre, id, nom, detail, depuis, conflit) WHERE site.est_admin() ORDER BY x.depuis;
$$;
CREATE FUNCTION reseau.verifier(p_genre TEXT, p_id UUID, p_accepter BOOLEAN, p_motif TEXT DEFAULT NULL) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v_ent UUID; v_user UUID; c reseau.candidatures; v_org UUID; v_module TEXT; v_motif TEXT := NULLIF(btrim(p_motif), '');
BEGIN
  IF NOT site.est_admin() THEN RAISE EXCEPTION 'Réservé à l''équipe Cultiso.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF NOT p_accepter AND v_motif IS NULL THEN RAISE EXCEPTION 'Dis pourquoi en une phrase : la personne la lira.' USING ERRCODE = 'check_violation'; END IF;
  IF p_genre = 'livreur' THEN SELECT entreprise_id, user_id INTO v_ent, v_user FROM livraison.livreurs WHERE id = p_id;
  ELSIF p_genre = 'candidature' THEN SELECT * INTO c FROM reseau.candidatures WHERE id = p_id AND statut = 'envoyee' FOR UPDATE; v_user := c.user_id;
  ELSE v_ent := p_id; END IF;
  IF COALESCE(v_ent, v_user) IS NULL THEN RAISE EXCEPTION 'Demande introuvable ou déjà traitée.' USING ERRCODE = 'no_data_found'; END IF;
  IF v_user = auth.uid() OR (v_ent IS NOT NULL AND org.est_membre(v_ent)) THEN RAISE EXCEPTION 'Cette demande te concerne : un collègue doit la vérifier.' USING ERRCODE = 'insufficient_privilege'; END IF;

  IF p_genre = 'boutique' THEN UPDATE marche.boutiques SET verifiee_le = CASE WHEN p_accepter THEN now() END, ouverte = p_accepter WHERE entreprise_id = p_id AND verifiee_le IS NULL;
  ELSIF p_genre = 'societe' THEN
    UPDATE livraison.societes SET statut = CASE WHEN p_accepter THEN 'active' ELSE 'fermee' END WHERE entreprise_id = p_id AND statut IN ('candidature', 'en_verification');
    IF FOUND AND p_accepter THEN INSERT INTO org.modules_entreprise (entreprise_id, module, etat, verifie_le) VALUES (p_id, 'livraison', 'actif', now()) ON CONFLICT (entreprise_id, module) DO UPDATE SET etat = 'actif', verifie_le = now(); END IF;
  ELSIF p_genre = 'livreur' THEN UPDATE livraison.livreurs SET verifie_cultiso_le = CASE WHEN p_accepter THEN now() END, suspendu_le = CASE WHEN p_accepter THEN suspendu_le ELSE now() END WHERE id = p_id AND verifie_cultiso_le IS NULL;
  ELSIF p_genre = 'module' THEN
    SELECT module INTO v_module FROM org.modules_entreprise WHERE entreprise_id = p_id AND etat = 'en_attente' AND module <> 'livraison' ORDER BY allume_le LIMIT 1;
    UPDATE org.modules_entreprise SET etat = CASE WHEN p_accepter THEN 'actif' ELSE 'eteint' END, verifie_le = CASE WHEN p_accepter THEN now() END WHERE entreprise_id = p_id AND module = v_module;
  ELSIF p_genre = 'candidature' THEN
    IF p_accepter AND c.genre = 'expert' THEN
      INSERT INTO conseil.experts (user_id, nom, specialites, ville) VALUES (c.user_id, c.nom, c.specialites, c.ville) ON CONFLICT (user_id) DO UPDATE SET suspendu_le = NULL, specialites = EXCLUDED.specialites;
    ELSIF p_accepter THEN
      INSERT INTO org.entreprises (nom, ville, statut, famille, genre_partenaire, cree_par) VALUES (btrim(c.nom), c.ville, 'active', 'partenaire', c.genre, c.user_id) RETURNING org.entreprises.id INTO v_org;
      -- Le déclencheur a donné l'organisation à qui vérifie : elle revient tout de suite à la personne qui l'a demandée.
      INSERT INTO org.membres (entreprise_id, user_id, role) VALUES (v_org, c.user_id, 'proprietaire');
      DELETE FROM org.membres WHERE entreprise_id = v_org AND user_id = auth.uid();
    END IF;
    UPDATE reseau.candidatures SET statut = CASE WHEN p_accepter THEN 'acceptee' ELSE 'refusee' END, motif = v_motif, organisation_id = v_org, decide_par = auth.uid(), decide_le = now() WHERE id = p_id;
  ELSE RAISE EXCEPTION 'Vérification inconnue.' USING ERRCODE = 'check_violation'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Déjà traitée.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM socle.signaler('verification.' || CASE WHEN p_accepter THEN 'acceptee' ELSE 'refusee' END, p_genre, p_id, v_ent, CASE WHEN p_genre = 'candidature' THEN v_user END,
    CASE WHEN p_accepter THEN 'Vérification réussie' ELSE 'Vérification refusée' END, COALESCE(v_motif, 'Tu peux commencer.'), CASE WHEN p_genre = 'candidature' THEN '/accueil' ELSE '/gestion/parametres' END);
END;
$$;
REVOKE ALL ON FUNCTION conseil.affecter(UUID, UUID), conseil.mes_missions(), reseau.a_verifier(), reseau.verifier(TEXT, UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION conseil.affecter(UUID, UUID), conseil.mes_missions(), reseau.a_verifier(), reseau.verifier(TEXT, UUID, BOOLEAN, TEXT) TO authenticated, service_role;

-- ============================================================================
-- 8. QUI LIT ET QUI ÉCRIT
-- ============================================================================
DO $$
DECLARE t TEXT; r RECORD; f REGPROCEDURE;
BEGIN
  -- À moi seul : le foyer, les réserves, le menu, les recettes, les producteurs suivis.
  FOREACH t IN ARRAY ARRAY['foyers', 'reserves', 'menus', 'recettes', 'producteurs_suivis'] LOOP
    EXECUTE format('ALTER TABLE personne.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY a_moi ON personne.%I FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t);
    EXECUTE format('REVOKE ALL ON personne.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON personne.%I TO authenticated', t);
  END LOOP;
  FOR r IN SELECT * FROM (VALUES
    ('ref.ingredients', 'true'), ('ref.plats', 'statut <> ''retire'''),
    ('personne.travailleurs', 'user_id = auth.uid() OR personne.voit_travailleur(user_id)'),
    ('personne.missions', 'org.peut_gerer(entreprise_id)'),
    ('personne.engagements', 'user_id = auth.uid() OR personne.employeur_de(id)'),
    ('personne.presences', 'personne.employeur_de(engagement_id) OR EXISTS (SELECT 1 FROM personne.engagements e WHERE e.id = engagement_id AND e.user_id = auth.uid())'),
    ('personne.formations', '(ouverte AND socle.drapeau_actif(''personne.formation'')) OR personne.inscrit(id) OR org.peut_gerer(organisation_id)'),
    ('personne.modules_formation', 'personne.inscrit(formation_id) OR personne.forme(formation_id)'),
    ('personne.inscriptions', 'user_id = auth.uid() OR personne.forme(formation_id)'),
    ('personne.devoirs', 'EXISTS (SELECT 1 FROM personne.inscriptions i WHERE i.id = inscription_id)'),
    ('personne.missions_prix', 'site.est_admin() OR (socle.drapeau_actif(''personne.releves'') AND (statut = ''ouverte'' OR pris_par = auth.uid()))'),
    ('marche.listes_achat', 'marche.a_delegation(entreprise_id, ''stocks'')'),
    ('conseil.experts', 'user_id = auth.uid() OR site.est_admin()'),
    ('conseil.installations', 'expert_id = auth.uid() OR org.est_equipe(entreprise_id)')) x(t, regle) LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', r.t);
    EXECUTE format('CREATE POLICY lecture ON %s FOR SELECT TO authenticated USING (%s)', r.t, r.regle);
    EXECUTE format('REVOKE ALL ON %s FROM anon, authenticated', r.t);
    EXECUTE format('GRANT SELECT ON %s TO authenticated', r.t);
    EXECUTE format('GRANT ALL ON %s TO service_role', r.t);
  END LOOP;
  FOR f IN SELECT p.oid::REGPROCEDURE FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'personne' LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;
GRANT ALL ON ALL TABLES IN SCHEMA personne TO service_role;
CREATE POLICY a_moi ON personne.travailleurs FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY gestion ON personne.missions FOR ALL TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id) AND socle.drapeau_actif('personne.travail'));
CREATE POLICY gestion ON personne.formations FOR ALL TO authenticated USING (org.peut_gerer(organisation_id))
  WITH CHECK (org.peut_gerer(organisation_id) AND EXISTS (SELECT 1 FROM org.entreprises e WHERE e.id = organisation_id AND e.famille IN ('partenaire', 'cultiso')));
CREATE POLICY gestion ON personne.modules_formation FOR ALL TO authenticated USING (personne.forme(formation_id)) WITH CHECK (personne.forme(formation_id));
CREATE POLICY inscription ON personne.inscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND certificat IS NULL AND certifie_le IS NULL AND certifie_par IS NULL AND EXISTS (SELECT 1 FROM personne.formations f WHERE f.id = formation_id AND f.ouverte));
CREATE POLICY gestion ON personne.missions_prix FOR ALL TO authenticated USING (site.est_admin()) WITH CHECK (site.est_admin());
CREATE POLICY gestion ON marche.listes_achat FOR ALL TO authenticated USING (marche.a_delegation(entreprise_id, 'stocks')) WITH CHECK (marche.a_delegation(entreprise_id, 'stocks'));
CREATE POLICY moi ON conseil.experts FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY pose ON conseil.installations FOR INSERT TO authenticated WITH CHECK (expert_id = auth.uid() AND EXISTS (SELECT 1 FROM conseil.demandes d WHERE d.id = demande_id AND d.conseiller_id = auth.uid() AND d.statut IN ('acceptee', 'en_cours', 'repondue')));
CREATE POLICY suivi ON conseil.installations FOR UPDATE TO authenticated USING (expert_id = auth.uid()) WITH CHECK (expert_id = auth.uid());
GRANT INSERT, UPDATE, DELETE ON personne.travailleurs, personne.modules_formation, marche.listes_achat, personne.missions_prix TO authenticated;
GRANT INSERT ON personne.missions, personne.formations, personne.inscriptions, conseil.installations TO authenticated;
GRANT UPDATE (titre, description, ville, debut, fin, places, repas, transport, statut) ON personne.missions TO authenticated;
GRANT UPDATE (titre, resume, formateur, debut, ouverte) ON personne.formations TO authenticated;
GRANT UPDATE (presentation, ville, disponible) ON conseil.experts TO authenticated;
GRANT UPDATE (entretien_le, etat, note) ON conseil.installations TO authenticated;
