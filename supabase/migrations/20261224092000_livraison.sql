-- Cultiso, lot 1 du développement complet : la livraison (sociétés, livreurs, courses, preuves).
-- Références : TYPES-UTILISATEURS-ET-LIVRAISON.md §3 ; CARTE-INTERACTIONS-ECOSYSTEME-2026-12-22.md §6.8, §7.
-- PAS appliqué en ligne : attend le feu vert de Remyaga. Même appliqué, tout reste fermé par les drapeaux.
--
-- Décisions tenues ici : Cultiso choisit la société, la société attribue (C14) ; double vérification du livreur ;
-- la part de livraison revient à la société, qui paie ses livreurs (C15) ; position partagée en service seulement.

CREATE SCHEMA livraison;
GRANT USAGE ON SCHEMA livraison TO authenticated, service_role;

INSERT INTO socle.drapeaux (cle, actif, note) VALUES ('marche.livraison', false, 'Sociétés de livraison, livreurs et courses') ON CONFLICT (cle) DO NOTHING;
INSERT INTO socle.parametres (cle, valeur, note) VALUES
  ('livraison_reponse_secondes', '60', 'Temps laissé à un livreur pour accepter (valeur de départ, à tester)'),
  ('livraison_position_minutes', '15', 'Au-delà, la position d''un livreur n''est plus considérée comme fraîche'),
  ('livraison_essais_code', '5', 'Essais permis pour un code d''enlèvement ou de remise'),
  ('livraison_ecart_adresse_m', '40', 'Écart entre l''adresse et le point réel au-delà duquel on propose de corriger'),
  ('livraison_chemin_heures', '24', 'Durée d''un signalement de chemin coupé, avant de le redemander')
ON CONFLICT (cle) DO NOTHING;

-- ============================================================================
-- 1. LA SOCIÉTÉ, SES ZONES, SES TARIFS, SES VÉHICULES, SES LIVREURS
-- ============================================================================
CREATE TABLE livraison.societes (
  entreprise_id UUID PRIMARY KEY REFERENCES org.entreprises(id) ON DELETE CASCADE,
  statut TEXT NOT NULL DEFAULT 'candidature' CHECK (statut IN ('candidature', 'en_verification', 'active', 'suspendue', 'fermee')),
  attribution TEXT NOT NULL DEFAULT 'automatique' CHECK (attribution IN ('automatique', 'manuelle')),
  froid BOOLEAN NOT NULL DEFAULT false,
  vivant BOOLEAN NOT NULL DEFAULT false,
  horaires TEXT CHECK (horaires IS NULL OR length(horaires) <= 240),
  -- Tarif fixé par la société. Distance à vol d'oiseau tant que le calculateur de trajet n'est pas branché.
  tarif_base NUMERIC NOT NULL CHECK (tarif_base >= 0),
  tarif_km NUMERIC NOT NULL CHECK (tarif_km >= 0),
  supplement_froid NUMERIC NOT NULL DEFAULT 0 CHECK (supplement_froid >= 0),
  supplement_vivant NUMERIC NOT NULL DEFAULT 0 CHECK (supplement_vivant >= 0),
  priorite INT NOT NULL DEFAULT 100,
  derniere_course_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON livraison.societes FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER auditer AFTER INSERT OR UPDATE OF statut ON livraison.societes FOR EACH ROW EXECUTE FUNCTION socle.auditer();

CREATE TABLE livraison.zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES livraison.societes(entreprise_id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 120),
  centre extensions.geography(Point, 4326) NOT NULL,
  rayon_km NUMERIC NOT NULL CHECK (rayon_km > 0 AND rayon_km <= 600)
);
CREATE INDEX idx_zones_societe ON livraison.zones (entreprise_id);

CREATE TABLE livraison.vehicules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES livraison.societes(entreprise_id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('moto', 'tricycle', 'pickup', 'camion', 'betaillere', 'camion_froid')),
  immatriculation TEXT CHECK (immatriculation IS NULL OR length(immatriculation) <= 30),
  charge_max_kg NUMERIC NOT NULL CHECK (charge_max_kg > 0),
  froid BOOLEAN NOT NULL DEFAULT false,
  vivant BOOLEAN NOT NULL DEFAULT false,
  actif BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (entreprise_id, id)
);

CREATE TABLE livraison.livreurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES livraison.societes(entreprise_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 120),
  vehicule_id UUID,
  peut_encaisser BOOLEAN NOT NULL DEFAULT false,
  -- Double vérification : la société, puis Cultiso (décision du 20/12/2026).
  verifie_societe_le TIMESTAMPTZ,
  verifie_cultiso_le TIMESTAMPTZ,
  suspendu_le TIMESTAMPTZ,
  service TEXT NOT NULL DEFAULT 'hors_service' CHECK (service IN ('en_service', 'pause', 'hors_service')),
  position extensions.geography(Point, 4326),
  position_le TIMESTAMPTZ,
  UNIQUE (entreprise_id, user_id),
  UNIQUE (entreprise_id, id),
  FOREIGN KEY (entreprise_id, vehicule_id) REFERENCES livraison.vehicules(entreprise_id, id) ON DELETE SET NULL (vehicule_id),
  -- Hors service, aucune position n'est gardée.
  CHECK (service <> 'hors_service' OR position IS NULL)
);
CREATE INDEX idx_livreurs_user ON livraison.livreurs (user_id);

-- ============================================================================
-- 2. LA COURSE
-- ============================================================================
CREATE TABLE livraison.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID NOT NULL REFERENCES marche.commandes(id) ON DELETE CASCADE,
  societe_id UUID NOT NULL REFERENCES livraison.societes(entreprise_id) ON DELETE RESTRICT,
  livreur_id UUID REFERENCES livraison.livreurs(id) ON DELETE SET NULL,
  statut TEXT NOT NULL DEFAULT 'a_attribuer' CHECK (statut IN ('a_attribuer', 'proposee', 'acceptee', 'enlevee', 'livree', 'echec', 'annulee')),
  enlevement_id UUID NOT NULL REFERENCES socle.lieux(id) ON DELETE RESTRICT,
  remise_id UUID NOT NULL REFERENCES socle.lieux(id) ON DELETE RESTRICT,
  distance_km NUMERIC NOT NULL,
  poids_kg NUMERIC,
  froid BOOLEAN NOT NULL DEFAULT false,
  vivant BOOLEAN NOT NULL DEFAULT false,
  prix NUMERIC NOT NULL CHECK (prix >= 0),
  a_encaisser NUMERIC NOT NULL DEFAULT 0 CHECK (a_encaisser >= 0),
  encaisse NUMERIC NOT NULL DEFAULT 0 CHECK (encaisse >= 0),
  reverse_le TIMESTAMPTZ,
  acceptee_le TIMESTAMPTZ,
  enlevee_le TIMESTAMPTZ,
  livree_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_course_vivante ON livraison.courses (commande_id) WHERE statut NOT IN ('echec', 'annulee');
CREATE INDEX idx_courses_societe ON livraison.courses (societe_id, statut, cree_le DESC);
CREATE INDEX idx_courses_livreur ON livraison.courses (livreur_id, statut);
CREATE TRIGGER horodater BEFORE UPDATE ON livraison.courses FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- Les codes ne sont lisibles par personne : chacun demande le sien (mon_code).
CREATE TABLE livraison.codes (
  course_id UUID NOT NULL REFERENCES livraison.courses(id) ON DELETE CASCADE,
  moment TEXT NOT NULL CHECK (moment IN ('enlevement', 'remise')),
  code TEXT NOT NULL,
  essais INT NOT NULL DEFAULT 0,
  PRIMARY KEY (course_id, moment)
);

CREATE TABLE livraison.propositions (
  course_id UUID NOT NULL REFERENCES livraison.courses(id) ON DELETE CASCADE,
  livreur_id UUID NOT NULL REFERENCES livraison.livreurs(id) ON DELETE CASCADE,
  expire_le TIMESTAMPTZ NOT NULL,
  reponse TEXT CHECK (reponse IN ('acceptee', 'refusee', 'expiree')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, livreur_id)
);
CREATE UNIQUE INDEX uq_proposition_ouverte ON livraison.propositions (course_id) WHERE reponse IS NULL;

-- Le carnet de la course : preuves et incidents, avec l'heure du terrain (le téléphone peut envoyer plus tard).
CREATE TABLE livraison.etapes (
  id BIGSERIAL PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES livraison.courses(id) ON DELETE CASCADE,
  etape TEXT NOT NULL CHECK (etape IN ('acceptee', 'enlevee', 'livree', 'echec', 'incident', 'reattribuee')),
  motif TEXT CHECK (motif IS NULL OR motif IN ('absent', 'refus', 'adresse_introuvable', 'avarie', 'panne', 'accident', 'retard', 'autre')),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  photo TEXT,
  poids_kg NUMERIC CHECK (poids_kg IS NULL OR poids_kg > 0),
  temperature_c NUMERIC,
  position extensions.geography(Point, 4326),
  terrain_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  recu_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  par UUID,
  -- Identifiant donné par le téléphone : le même signalement renvoyé après une coupure ne compte qu'une fois.
  envoi UUID UNIQUE
);
CREATE INDEX idx_etapes_course ON livraison.etapes (course_id, terrain_le);

CREATE TABLE livraison.chemins_coupes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  position extensions.geography(Point, 4326) NOT NULL,
  motif TEXT NOT NULL CHECK (motif IN ('pont', 'inondation', 'boue', 'arbre', 'travaux', 'autre')),
  note TEXT CHECK (note IS NULL OR length(note) <= 300),
  signale_par UUID,
  expire_le TIMESTAMPTZ NOT NULL,
  confirmations INT NOT NULL DEFAULT 1,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chemins_position ON livraison.chemins_coupes USING gist (position);

-- ============================================================================
-- 3. QUI VOIT QUOI
-- ============================================================================
CREATE FUNCTION livraison.est_livreur_de(p_livreur UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison AS $$
  SELECT EXISTS (SELECT 1 FROM livraison.livreurs WHERE id = p_livreur AND user_id = auth.uid());
$$;
CREATE FUNCTION livraison.est_du_metier()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison AS $$
  SELECT EXISTS (SELECT 1 FROM livraison.livreurs WHERE user_id = auth.uid() AND suspendu_le IS NULL)
      OR EXISTS (SELECT 1 FROM livraison.societes s WHERE org.peut_gerer(s.entreprise_id));
$$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['societes', 'zones', 'vehicules'] LOOP
    EXECUTE format('ALTER TABLE livraison.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY lecture ON livraison.%I FOR SELECT TO authenticated USING (org.est_membre(entreprise_id))', t);
    EXECUTE format('CREATE POLICY creation ON livraison.%I FOR INSERT TO authenticated WITH CHECK (org.peut_gerer(entreprise_id))', t);
    EXECUTE format('CREATE POLICY modification ON livraison.%I FOR UPDATE TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['zones', 'vehicules'] LOOP
    EXECUTE format('CREATE POLICY suppression ON livraison.%I FOR DELETE TO authenticated USING (org.peut_gerer(entreprise_id))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['livreurs', 'courses', 'codes', 'propositions', 'etapes', 'chemins_coupes'] LOOP
    EXECUTE format('ALTER TABLE livraison.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
CREATE POLICY lecture ON livraison.livreurs FOR SELECT TO authenticated USING (user_id = auth.uid() OR org.peut_gerer(entreprise_id));
CREATE POLICY lecture ON livraison.courses FOR SELECT TO authenticated
  USING (org.peut_gerer(societe_id) OR livraison.est_livreur_de(livreur_id) OR marche.voit_commande(commande_id));
CREATE POLICY lecture ON livraison.propositions FOR SELECT TO authenticated USING (livraison.est_livreur_de(livreur_id));
CREATE POLICY lecture ON livraison.etapes FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM livraison.courses c WHERE c.id = course_id));
CREATE POLICY lecture ON livraison.chemins_coupes FOR SELECT TO authenticated USING (expire_le > now() AND livraison.est_du_metier());

REVOKE ALL ON ALL TABLES IN SCHEMA livraison FROM anon, authenticated;
GRANT SELECT ON livraison.societes, livraison.zones, livraison.vehicules, livraison.livreurs, livraison.courses, livraison.propositions, livraison.etapes, livraison.chemins_coupes TO authenticated;
GRANT INSERT (entreprise_id, attribution, froid, vivant, horaires, tarif_base, tarif_km, supplement_froid, supplement_vivant) ON livraison.societes TO authenticated;
GRANT UPDATE (attribution, froid, vivant, horaires, tarif_base, tarif_km, supplement_froid, supplement_vivant) ON livraison.societes TO authenticated;
GRANT INSERT, UPDATE, DELETE ON livraison.zones, livraison.vehicules TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA livraison TO service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA livraison TO service_role;

-- Ajouter une zone avec des coordonnées en clair.
CREATE FUNCTION livraison.ajouter_zone(p_entreprise UUID, p_nom TEXT, p_lat NUMERIC, p_lng NUMERIC, p_rayon_km NUMERIC)
RETURNS UUID LANGUAGE sql SECURITY INVOKER SET search_path = livraison, extensions AS $$
  INSERT INTO livraison.zones (entreprise_id, nom, centre, rayon_km) VALUES (p_entreprise, p_nom, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, p_rayon_km) RETURNING id;
$$;

-- ============================================================================
-- 4. LES LIVREURS
-- ============================================================================
CREATE FUNCTION livraison.inscrire_livreur(p_entreprise UUID, p_user UUID, p_nom TEXT, p_vehicule UUID DEFAULT NULL, p_encaisse BOOLEAN DEFAULT false)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE v UUID;
BEGIN
  IF NOT org.peut_gerer(p_entreprise) THEN RAISE EXCEPTION 'Tu ne diriges pas cette société.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF NOT EXISTS (SELECT 1 FROM org.membres WHERE entreprise_id = p_entreprise AND user_id = p_user) THEN
    RAISE EXCEPTION 'Invite d''abord cette personne dans ton équipe.' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO livraison.livreurs (entreprise_id, user_id, nom, vehicule_id, peut_encaisser, verifie_societe_le) VALUES (p_entreprise, p_user, p_nom, p_vehicule, p_encaisse, now())
  ON CONFLICT (entreprise_id, user_id) DO UPDATE SET nom = EXCLUDED.nom, vehicule_id = EXCLUDED.vehicule_id, peut_encaisser = EXCLUDED.peut_encaisser
  RETURNING id INTO v;
  PERFORM socle.publier('livreur.inscrit', p_entreprise, 'livreur', v, '{}');
  RETURN v;
END;
$$;

CREATE FUNCTION livraison.suspendre_livreur(p_livreur UUID, p_suspendre BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
BEGIN
  UPDATE livraison.livreurs SET suspendu_le = CASE WHEN p_suspendre THEN now() END, service = 'hors_service', position = NULL, position_le = NULL
   WHERE id = p_livreur AND org.peut_gerer(entreprise_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Livreur introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
END;
$$;

CREATE FUNCTION livraison.changer_service(p_livreur UUID, p_service TEXT, p_lat NUMERIC DEFAULT NULL, p_lng NUMERIC DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison, extensions AS $$
DECLARE l livraison.livreurs; v_societe TEXT;
BEGIN
  SELECT * INTO l FROM livraison.livreurs WHERE id = p_livreur AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Livreur introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  SELECT statut INTO v_societe FROM livraison.societes WHERE entreprise_id = l.entreprise_id;
  IF p_service = 'en_service' AND (l.verifie_societe_le IS NULL OR l.verifie_cultiso_le IS NULL OR l.suspendu_le IS NOT NULL OR v_societe <> 'active') THEN
    RAISE EXCEPTION 'Ton inscription n''est pas encore vérifiée.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_service = 'hors_service' AND EXISTS (SELECT 1 FROM livraison.courses WHERE livreur_id = p_livreur AND statut IN ('acceptee', 'enlevee')) THEN
    RAISE EXCEPTION 'Termine d''abord ta course.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE livraison.livreurs SET service = p_service,
    position = CASE WHEN p_service = 'hors_service' THEN NULL WHEN p_lat IS NULL OR p_lng IS NULL THEN position ELSE ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography END,
    position_le = CASE WHEN p_service = 'hors_service' THEN NULL WHEN p_lat IS NULL OR p_lng IS NULL THEN position_le ELSE now() END
  WHERE id = p_livreur;
END;
$$;

-- ============================================================================
-- 5. LE CHOIX DE LA SOCIÉTÉ ET LE PRIX, connus avant de commander.
-- ============================================================================
CREATE FUNCTION livraison.devis(p_depart UUID, p_arrivee UUID, p_poids_kg NUMERIC, p_froid BOOLEAN, p_vivant BOOLEAN)
RETURNS TABLE (societe_id UUID, distance_km NUMERIC, prix NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison, extensions AS $$
  WITH t AS (SELECT a.position AS de, b.position AS vers, round((ST_Distance(a.position, b.position) / 1000)::NUMERIC, 1) AS km
             FROM socle.lieux a, socle.lieux b WHERE a.id = p_depart AND b.id = p_arrivee AND a.position IS NOT NULL AND b.position IS NOT NULL)
  SELECT s.entreprise_id, t.km, round(s.tarif_base + s.tarif_km * t.km + CASE WHEN p_froid THEN s.supplement_froid ELSE 0 END + CASE WHEN p_vivant THEN s.supplement_vivant ELSE 0 END)
  FROM livraison.societes s, t
  WHERE socle.drapeau_actif('marche.livraison') AND s.statut = 'active' AND (NOT p_froid OR s.froid) AND (NOT p_vivant OR s.vivant)
    AND EXISTS (SELECT 1 FROM livraison.zones z WHERE z.entreprise_id = s.entreprise_id AND ST_DWithin(z.centre, t.de, z.rayon_km * 1000))
    AND EXISTS (SELECT 1 FROM livraison.zones z WHERE z.entreprise_id = s.entreprise_id AND ST_DWithin(z.centre, t.vers, z.rayon_km * 1000))
    AND EXISTS (SELECT 1 FROM livraison.vehicules v WHERE v.entreprise_id = s.entreprise_id AND v.actif AND v.charge_max_kg >= COALESCE(p_poids_kg, 0)
                AND (NOT p_froid OR v.froid) AND (NOT p_vivant OR v.vivant))
  ORDER BY s.priorite, s.derniere_course_le NULLS FIRST, s.entreprise_id;
$$;

CREATE FUNCTION livraison.besoin_commande(p_commande UUID)
RETURNS TABLE (depart UUID, arrivee UUID, poids_kg NUMERIC, froid BOOLEAN, vivant BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche AS $$
  SELECT b.lieu_retrait_id, c.lieu_remise_id, sum(l.quantite * u.facteur_base) FILTER (WHERE u.unite_base = 'kg'), bool_or(o.froid), bool_or(o.vivant)
  FROM marche.commandes c JOIN marche.boutiques b ON b.entreprise_id = c.vendeur_id JOIN marche.commande_lignes l ON l.commande_id = c.id
  JOIN marche.offres o ON o.id = l.offre_id JOIN ref.unites u ON u.code = l.unite WHERE c.id = p_commande GROUP BY 1, 2;
$$;
CREATE FUNCTION livraison.devis_commande(p_commande UUID)
RETURNS TABLE (societe_id UUID, distance_km NUMERIC, prix NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison AS $$
  SELECT d.* FROM livraison.besoin_commande(p_commande) b, LATERAL livraison.devis(b.depart, b.arrivee, b.poids_kg, b.froid, b.vivant) d;
$$;
-- Ce que l'acheteur voit dans son panier, avant de s'engager.
CREATE FUNCTION livraison.estimer(p_vendeur UUID, p_lieu UUID, p_poids_kg NUMERIC DEFAULT NULL, p_froid BOOLEAN DEFAULT false, p_vivant BOOLEAN DEFAULT false)
RETURNS TABLE (distance_km NUMERIC, prix NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison AS $$
  SELECT d.distance_km, d.prix FROM marche.boutiques b, LATERAL livraison.devis(b.lieu_retrait_id, p_lieu, p_poids_kg, p_froid, p_vivant) d
  WHERE b.entreprise_id = p_vendeur AND marche.boutique_visible(p_vendeur)
    AND EXISTS (SELECT 1 FROM socle.lieux x WHERE x.id = p_lieu AND (x.user_id = auth.uid() OR org.est_membre(x.entreprise_id))) LIMIT 1;
$$;

-- ============================================================================
-- 6. CRÉER, PROPOSER, ACCEPTER
-- ============================================================================
CREATE FUNCTION livraison.proposer_suivant(p_course UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison, extensions AS $$
DECLARE c livraison.courses; v_livreur UUID; v_depart extensions.geography; v_ev TEXT;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course FOR UPDATE;
  IF c.statut NOT IN ('a_attribuer', 'proposee') THEN RETURN NULL; END IF;
  UPDATE livraison.propositions SET reponse = 'expiree' WHERE course_id = p_course AND reponse IS NULL AND expire_le <= now();
  IF EXISTS (SELECT 1 FROM livraison.propositions WHERE course_id = p_course AND reponse IS NULL) THEN RETURN NULL; END IF;
  IF (SELECT attribution FROM livraison.societes WHERE entreprise_id = c.societe_id) = 'automatique' THEN
    SELECT position INTO v_depart FROM socle.lieux WHERE id = c.enlevement_id;
    SELECT l.id INTO v_livreur FROM livraison.livreurs l JOIN livraison.vehicules v ON v.id = l.vehicule_id AND v.actif
     WHERE l.entreprise_id = c.societe_id AND l.service = 'en_service' AND l.suspendu_le IS NULL AND l.verifie_societe_le IS NOT NULL AND l.verifie_cultiso_le IS NOT NULL
       AND l.position_le > now() - make_interval(mins => socle.parametre_entier('livraison_position_minutes', 15))
       AND v.charge_max_kg >= COALESCE(c.poids_kg, 0) AND (NOT c.froid OR v.froid) AND (NOT c.vivant OR v.vivant) AND (c.a_encaisser = 0 OR l.peut_encaisser)
       AND NOT EXISTS (SELECT 1 FROM livraison.courses x WHERE x.livreur_id = l.id AND x.statut IN ('acceptee', 'enlevee'))
       AND NOT EXISTS (SELECT 1 FROM livraison.propositions x WHERE x.livreur_id = l.id AND (x.course_id = p_course OR (x.reponse IS NULL AND x.expire_le > now())))
     ORDER BY ST_Distance(l.position, v_depart), l.id LIMIT 1 FOR UPDATE OF l SKIP LOCKED;
  END IF;
  IF v_livreur IS NULL THEN
    UPDATE livraison.courses SET statut = 'a_attribuer' WHERE id = p_course;
    -- La société est prévenue une fois, pas à chaque passage du relais.
    IF NOT EXISTS (SELECT 1 FROM socle.evenements WHERE entreprise_id = c.societe_id AND cree_le >= c.cree_le AND type = 'course.sans_livreur' AND objet_id = p_course) THEN
      PERFORM socle.publier('course.sans_livreur', c.societe_id, 'course', p_course, '{}');
    END IF;
    RETURN NULL;
  END IF;
  INSERT INTO livraison.propositions (course_id, livreur_id, expire_le)
  VALUES (p_course, v_livreur, now() + make_interval(secs => socle.parametre_entier('livraison_reponse_secondes', 60)));
  UPDATE livraison.courses SET statut = 'proposee' WHERE id = p_course;
  PERFORM socle.publier('course.proposee', c.societe_id, 'course', p_course, jsonb_build_object('livreur', v_livreur));
  RETURN v_livreur;
END;
$$;

-- Réaction au signal « commande.prete » : la course naît toute seule.
CREATE FUNCTION livraison.creer_course(ev socle.evenements)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c marche.commandes; b RECORD; d RECORD; v UUID;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = ev.objet_id FOR UPDATE;
  IF NOT FOUND OR c.remise <> 'livraison' OR c.statut <> 'prete'
     OR EXISTS (SELECT 1 FROM livraison.courses WHERE commande_id = c.id AND statut NOT IN ('echec', 'annulee')) THEN RETURN; END IF;
  SELECT * INTO b FROM livraison.besoin_commande(c.id);
  -- D'abord la société choisie à la commande ; si elle ne peut plus, une autre au même prix pour l'acheteur.
  SELECT * INTO d FROM livraison.devis(b.depart, b.arrivee, b.poids_kg, b.froid, b.vivant) x ORDER BY (x.societe_id = c.societe_livraison_id) DESC LIMIT 1;
  IF d.societe_id IS NULL THEN
    PERFORM socle.publier('livraison.impossible', c.vendeur_id, 'commande', c.id, '{}');
    RETURN;
  END IF;
  INSERT INTO livraison.courses (commande_id, societe_id, enlevement_id, remise_id, distance_km, poids_kg, froid, vivant, prix, a_encaisser)
  VALUES (c.id, d.societe_id, b.depart, b.arrivee, d.distance_km, b.poids_kg, b.froid, b.vivant, c.frais_livraison,
          CASE WHEN c.paiement = 'a_la_remise' THEN c.frais_livraison + (SELECT round(sum(l.quantite * l.prix_unitaire)) FROM marche.commande_lignes l WHERE l.commande_id = c.id) ELSE 0 END)
  RETURNING id INTO v;
  INSERT INTO livraison.codes (course_id, moment, code)
  SELECT v, m, lpad((('x' || left(gen_random_uuid()::TEXT, 8))::BIT(32)::BIGINT % 10000)::TEXT, 4, '0') FROM unnest(ARRAY['enlevement', 'remise']) m;
  UPDATE livraison.societes SET derniere_course_le = now() WHERE entreprise_id = d.societe_id;
  PERFORM livraison.proposer_suivant(v);
END;
$$;

CREATE FUNCTION livraison.accepter(p_course UUID, p_livreur UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c livraison.courses;
BEGIN
  UPDATE livraison.courses SET livreur_id = p_livreur, statut = 'acceptee', acceptee_le = now() WHERE id = p_course RETURNING * INTO c;
  INSERT INTO livraison.etapes (course_id, etape, par) VALUES (p_course, 'acceptee', auth.uid());
  PERFORM socle.publier('course.acceptee', c.societe_id, 'course', p_course, '{}');
END;
$$;

CREATE FUNCTION livraison.repondre(p_course UUID, p_accepte BOOLEAN)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE p livraison.propositions; c livraison.courses;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course FOR UPDATE;
  SELECT x.* INTO p FROM livraison.propositions x WHERE x.course_id = p_course AND livraison.est_livreur_de(x.livreur_id) ORDER BY x.cree_le DESC LIMIT 1;
  IF p.livreur_id IS NULL THEN RAISE EXCEPTION 'Cette course ne t''est pas proposée.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p.reponse = 'acceptee' AND c.livreur_id = p.livreur_id THEN RETURN 'acceptee'; END IF;
  IF p.reponse IS NOT NULL OR p.expire_le <= now() OR c.statut <> 'proposee' THEN
    PERFORM livraison.proposer_suivant(p_course);
    RETURN 'trop_tard';
  END IF;
  UPDATE livraison.propositions SET reponse = CASE WHEN p_accepte THEN 'acceptee' ELSE 'refusee' END WHERE course_id = p_course AND livreur_id = p.livreur_id;
  IF p_accepte THEN PERFORM livraison.accepter(p_course, p.livreur_id); RETURN 'acceptee'; END IF;
  PERFORM livraison.proposer_suivant(p_course);
  RETURN 'refusee';
END;
$$;

-- Le répartiteur attribue à la main (mode manuel, ou aucun livreur trouvé).
CREATE FUNCTION livraison.attribuer(p_course UUID, p_livreur UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c livraison.courses; l livraison.livreurs; v livraison.vehicules;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course FOR UPDATE;
  IF NOT FOUND OR NOT org.peut_gerer(c.societe_id) THEN RAISE EXCEPTION 'Course introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut NOT IN ('a_attribuer', 'proposee', 'acceptee') THEN RAISE EXCEPTION 'Cette course est déjà partie.' USING ERRCODE = 'check_violation'; END IF;
  SELECT * INTO l FROM livraison.livreurs WHERE id = p_livreur AND entreprise_id = c.societe_id AND suspendu_le IS NULL AND verifie_cultiso_le IS NOT NULL AND verifie_societe_le IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ce livreur n''est pas vérifié.' USING ERRCODE = 'check_violation'; END IF;
  SELECT * INTO v FROM livraison.vehicules WHERE id = l.vehicule_id AND actif;
  IF NOT FOUND OR v.charge_max_kg < COALESCE(c.poids_kg, 0) OR (c.froid AND NOT v.froid) OR (c.vivant AND NOT v.vivant) THEN
    RAISE EXCEPTION 'Son véhicule ne convient pas à cette course.' USING ERRCODE = 'check_violation';
  END IF;
  IF c.a_encaisser > 0 AND NOT l.peut_encaisser THEN RAISE EXCEPTION 'Ce livreur n''est pas autorisé à encaisser.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE livraison.propositions SET reponse = 'expiree' WHERE course_id = p_course AND reponse IS NULL;
  IF c.livreur_id IS NOT NULL THEN INSERT INTO livraison.etapes (course_id, etape, par) VALUES (p_course, 'reattribuee', auth.uid()); END IF;
  PERFORM livraison.accepter(p_course, p_livreur);
END;
$$;

-- ============================================================================
-- 7. PROUVER : le code, la photo, l'heure du terrain.
-- ============================================================================
CREATE FUNCTION livraison.mon_code(p_course UUID)
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison AS $$
  SELECT k.code FROM livraison.courses c JOIN marche.commandes m ON m.id = c.commande_id JOIN livraison.codes k ON k.course_id = c.id
  WHERE c.id = p_course AND ((k.moment = 'enlevement' AND c.statut IN ('acceptee') AND marche.est_vendeur(m.vendeur_id))
                          OR (k.moment = 'remise' AND c.statut IN ('acceptee', 'enlevee') AND marche.est_acheteur(m.id)))
  ORDER BY k.moment DESC LIMIT 1;
$$;

-- Renvoie {"ok": true} ou {"ok": false, "restant": n}. Un code faux ne lève pas d'erreur, sinon l'essai ne serait pas compté.
CREATE FUNCTION livraison.controler_code(p_course UUID, p_moment TEXT, p_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE k livraison.codes; v_max INT := socle.parametre_entier('livraison_essais_code', 5);
BEGIN
  SELECT * INTO k FROM livraison.codes WHERE course_id = p_course AND moment = p_moment FOR UPDATE;
  IF k.essais >= v_max THEN RETURN jsonb_build_object('ok', false, 'restant', 0); END IF;
  IF k.code = btrim(COALESCE(p_code, '')) THEN RETURN jsonb_build_object('ok', true); END IF;
  UPDATE livraison.codes SET essais = essais + 1 WHERE course_id = p_course AND moment = p_moment;
  RETURN jsonb_build_object('ok', false, 'restant', v_max - k.essais - 1);
END;
$$;

-- p_moment : enlevement ou remise. p : {photo, poids_kg, temperature_c, lat, lng, terrain_le, encaisse}
CREATE FUNCTION livraison.prouver(p_course UUID, p_moment TEXT, p_code TEXT, p JSONB DEFAULT '{}')
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison, extensions AS $$
DECLARE
  c livraison.courses; v JSONB; v_pos extensions.geography; v_terrain TIMESTAMPTZ; v_ecart NUMERIC; v_societe UUID;
  v_apres TEXT := CASE p_moment WHEN 'enlevement' THEN 'enlevee' WHEN 'remise' THEN 'livree' END;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course FOR UPDATE;
  IF NOT FOUND OR v_apres IS NULL OR NOT livraison.est_livreur_de(c.livreur_id) THEN RAISE EXCEPTION 'Course introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  -- Le téléphone peut renvoyer la même preuve après une coupure.
  IF c.statut = v_apres OR (p_moment = 'enlevement' AND c.statut = 'livree') THEN RETURN jsonb_build_object('ok', true, 'deja', true); END IF;
  IF c.statut <> (CASE p_moment WHEN 'enlevement' THEN 'acceptee' ELSE 'enlevee' END) THEN
    RAISE EXCEPTION 'Cette étape ne correspond pas à l''état de la course.' USING ERRCODE = 'check_violation';
  END IF;
  v := livraison.controler_code(p_course, p_moment, p_code);
  IF NOT (v ->> 'ok')::BOOLEAN THEN RETURN v; END IF;
  IF p ->> 'lat' IS NOT NULL AND p ->> 'lng' IS NOT NULL THEN
    v_pos := ST_SetSRID(ST_MakePoint((p ->> 'lng')::NUMERIC, (p ->> 'lat')::NUMERIC), 4326)::geography;
  END IF;
  -- L'heure du terrain est gardée, bornée entre l'étape d'avant et maintenant.
  v_terrain := LEAST(GREATEST(COALESCE((p ->> 'terrain_le')::TIMESTAMPTZ, now()), CASE p_moment WHEN 'enlevement' THEN c.acceptee_le ELSE c.enlevee_le END), now());
  INSERT INTO livraison.etapes (course_id, etape, photo, poids_kg, temperature_c, position, terrain_le, par)
  VALUES (p_course, v_apres, p ->> 'photo', (p ->> 'poids_kg')::NUMERIC, (p ->> 'temperature_c')::NUMERIC, v_pos, v_terrain, auth.uid());

  IF p_moment = 'enlevement' THEN
    UPDATE livraison.courses SET statut = 'enlevee', enlevee_le = v_terrain WHERE id = p_course;
    UPDATE marche.commandes SET statut = 'en_livraison' WHERE id = c.commande_id;
  ELSE
    UPDATE livraison.courses SET statut = 'livree', livree_le = v_terrain,
           encaisse = CASE WHEN a_encaisser > 0 THEN COALESCE((p ->> 'encaisse')::NUMERIC, 0) ELSE 0 END WHERE id = p_course;
    UPDATE marche.commandes SET statut = 'livree' WHERE id = c.commande_id;
    IF v_pos IS NOT NULL THEN
      SELECT ST_Distance(position, v_pos) INTO v_ecart FROM socle.lieux WHERE id = c.remise_id;
      IF v_ecart > socle.parametre_entier('livraison_ecart_adresse_m', 40) THEN
        PERFORM socle.publier('lieu.a_corriger', c.societe_id, 'commande', c.commande_id,
          jsonb_build_object('lieu', c.remise_id, 'ecart_m', round(v_ecart), 'lat', (p ->> 'lat')::NUMERIC, 'lng', (p ->> 'lng')::NUMERIC));
      END IF;
    END IF;
  END IF;
  PERFORM socle.publier('course.' || v_apres, c.societe_id, 'course', p_course, '{}');
  RETURN v;
END;
$$;

-- Incident (la course continue) ou échec (le produit revient au vendeur, la commande repasse à « prête »).
CREATE FUNCTION livraison.signaler(p_course UUID, p_motif TEXT, p_echec BOOLEAN DEFAULT false, p_note TEXT DEFAULT NULL, p_photo TEXT DEFAULT NULL, p_envoi UUID DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c livraison.courses;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course FOR UPDATE;
  IF NOT FOUND OR NOT (livraison.est_livreur_de(c.livreur_id) OR org.peut_gerer(c.societe_id)) THEN RAISE EXCEPTION 'Course introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF EXISTS (SELECT 1 FROM livraison.etapes WHERE envoi = p_envoi AND course_id = p_course) THEN RETURN; END IF;
  IF c.statut NOT IN ('acceptee', 'enlevee') THEN RAISE EXCEPTION 'Cette course n''est pas en cours.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO livraison.etapes (course_id, etape, motif, note, photo, par, envoi) VALUES (p_course, CASE WHEN p_echec THEN 'echec' ELSE 'incident' END, p_motif, p_note, p_photo, auth.uid(), p_envoi);
  IF p_echec THEN
    UPDATE livraison.courses SET statut = 'echec' WHERE id = p_course;
    UPDATE marche.commandes SET statut = 'prete' WHERE id = c.commande_id AND statut IN ('prete', 'en_livraison');
  END IF;
  PERFORM socle.publier(CASE WHEN p_echec THEN 'course.echec' ELSE 'course.incident' END, c.societe_id, 'course', p_course, jsonb_build_object('motif', p_motif));
END;
$$;

-- Après un échec, le vendeur relance une course.
CREATE FUNCTION livraison.relancer(p_commande UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c marche.commandes;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande;
  IF NOT FOUND OR NOT marche.est_vendeur(c.vendeur_id) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut <> 'prete' OR c.remise <> 'livraison' THEN RAISE EXCEPTION 'Rien à relancer.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM socle.publier('commande.prete', c.vendeur_id, 'commande', c.id, jsonb_build_object('remise', c.remise));
END;
$$;

-- Le livreur voit l'adresse de l'acceptation à la remise ; ensuite elle disparaît de son écran.
CREATE FUNCTION livraison.feuille_de_route(p_course UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = livraison, extensions AS $$
DECLARE c livraison.courses; v_livreur BOOLEAN; v_propose BOOLEAN; v_ouvert BOOLEAN;
BEGIN
  SELECT * INTO c FROM livraison.courses WHERE id = p_course;
  v_livreur := livraison.est_livreur_de(c.livreur_id);
  v_propose := EXISTS (SELECT 1 FROM livraison.propositions x WHERE x.course_id = p_course AND x.reponse IS NULL AND x.expire_le > now() AND livraison.est_livreur_de(x.livreur_id));
  IF c.id IS NULL OR NOT (v_livreur OR v_propose OR org.peut_gerer(c.societe_id)) THEN RAISE EXCEPTION 'Course introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  v_ouvert := c.statut IN ('acceptee', 'enlevee') AND (v_livreur OR org.peut_gerer(c.societe_id));
  RETURN jsonb_build_object('id', c.id, 'statut', c.statut, 'distance_km', c.distance_km, 'poids_kg', c.poids_kg, 'froid', c.froid, 'vivant', c.vivant,
    'prix', c.prix, 'a_encaisser', c.a_encaisser, 'expire_le', (SELECT expire_le FROM livraison.propositions WHERE course_id = p_course AND reponse IS NULL),
    'enlevement', (SELECT CASE WHEN v_ouvert THEN jsonb_build_object('nom', nom, 'ville', ville, 'quartier', quartier, 'repere', repere, 'code_court', code_court,
        'lat', ST_Y(position::geometry), 'lng', ST_X(position::geometry)) ELSE jsonb_build_object('ville', ville, 'quartier', quartier) END FROM socle.lieux WHERE id = c.enlevement_id),
    'remise', (SELECT CASE WHEN v_ouvert THEN jsonb_build_object('nom', nom, 'ville', ville, 'quartier', quartier, 'repere', repere, 'repere_photo', repere_photo, 'note_vocale', note_vocale,
        'code_court', code_court, 'lat', ST_Y(position::geometry), 'lng', ST_X(position::geometry)) ELSE jsonb_build_object('ville', ville, 'quartier', quartier) END FROM socle.lieux WHERE id = c.remise_id));
END;
$$;

-- Le client suit la position pendant la course seulement.
CREATE FUNCTION livraison.suivre(p_commande UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = livraison, extensions AS $$
  SELECT jsonb_build_object('course', c.id, 'statut', c.statut, 'livreur', l.nom, 'vehicule', v.type, 'acceptee_le', c.acceptee_le, 'enlevee_le', c.enlevee_le, 'livree_le', c.livree_le,
    'position', CASE WHEN c.statut = 'enlevee' AND l.position IS NOT NULL THEN jsonb_build_object('lat', ST_Y(l.position::geometry), 'lng', ST_X(l.position::geometry), 'le', l.position_le) END)
  FROM livraison.courses c LEFT JOIN livraison.livreurs l ON l.id = c.livreur_id LEFT JOIN livraison.vehicules v ON v.id = l.vehicule_id
  WHERE c.commande_id = p_commande AND marche.voit_commande(p_commande) ORDER BY c.cree_le DESC LIMIT 1;
$$;

CREATE FUNCTION livraison.signaler_chemin(p_lat NUMERIC, p_lng NUMERIC, p_motif TEXT, p_note TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison, extensions AS $$
DECLARE v UUID; v_pos extensions.geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
        v_fin TIMESTAMPTZ := now() + make_interval(hours => socle.parametre_entier('livraison_chemin_heures', 24));
BEGIN
  IF NOT livraison.est_du_metier() THEN RAISE EXCEPTION 'Réservé aux livreurs et à leurs sociétés.' USING ERRCODE = 'insufficient_privilege'; END IF;
  -- Le même endroit signalé par un autre : une confirmation, pas un doublon.
  UPDATE livraison.chemins_coupes SET confirmations = confirmations + (signale_par IS DISTINCT FROM auth.uid())::INT, expire_le = v_fin
   WHERE id = (SELECT id FROM livraison.chemins_coupes WHERE expire_le > now() AND ST_DWithin(position, v_pos, 200) ORDER BY ST_Distance(position, v_pos) LIMIT 1) RETURNING id INTO v;
  IF v IS NULL THEN
    INSERT INTO livraison.chemins_coupes (position, motif, note, signale_par, expire_le) VALUES (v_pos, p_motif, p_note, auth.uid(), v_fin) RETURNING id INTO v;
  END IF;
  PERFORM socle.publier('chemin.coupe', NULL, 'chemin', v, '{}');
  RETURN v;
END;
$$;

-- Appelé par le relais : les propositions sans réponse passent au suivant.
CREATE FUNCTION livraison.relancer_propositions()
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE x RECORD; n INT := 0;
BEGIN
  FOR x IN SELECT course_id FROM livraison.propositions WHERE reponse IS NULL AND expire_le <= now() LOOP PERFORM livraison.proposer_suivant(x.course_id); n := n + 1; END LOOP;
  -- Une course restée sans livreur repart dès que l'un d'eux prend son service ou se libère.
  FOR x IN SELECT c.id FROM livraison.courses c JOIN livraison.societes s ON s.entreprise_id = c.societe_id AND s.attribution = 'automatique'
            WHERE c.statut = 'a_attribuer' AND EXISTS (SELECT 1 FROM livraison.livreurs l WHERE l.entreprise_id = c.societe_id AND l.service = 'en_service')
            ORDER BY c.cree_le LIMIT 200 LOOP
    IF livraison.proposer_suivant(x.id) IS NOT NULL THEN n := n + 1; END IF;
  END LOOP;
  RETURN n;
END;
$$;

-- ============================================================================
-- 8. LES RÉACTIONS
-- ============================================================================
CREATE FUNCTION livraison.prevenir(ev socle.evenements)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = livraison AS $$
DECLARE c livraison.courses; m marche.commandes; v_user UUID; x RECORD;
BEGIN
  IF ev.type = 'chemin.coupe' THEN
    FOR x IN SELECT DISTINCT l.user_id, l.entreprise_id FROM livraison.livreurs l, livraison.chemins_coupes k WHERE k.id = ev.objet_id AND l.service = 'en_service'
             AND l.user_id IS DISTINCT FROM ev.auteur AND extensions.ST_DWithin(l.position, k.position, 30000) LOOP
      PERFORM socle.notifier(x.user_id, x.entreprise_id, ev.type, 'Chemin coupé près de toi', 'Regarde la carte avant de partir.', '/livreur', ev.id);
    END LOOP;
    RETURN;
  END IF;
  IF ev.objet_type = 'commande' THEN SELECT * INTO m FROM marche.commandes WHERE id = ev.objet_id;
  ELSE SELECT * INTO c FROM livraison.courses WHERE id = ev.objet_id; SELECT * INTO m FROM marche.commandes WHERE id = c.commande_id; END IF;
  CASE ev.type
    WHEN 'course.proposee' THEN
      SELECT user_id INTO v_user FROM livraison.livreurs WHERE id = (ev.donnees ->> 'livreur')::UUID;
      PERFORM socle.notifier(v_user, c.societe_id, ev.type, 'Nouvelle course', c.distance_km || ' km. Réponds vite, elle passe au suivant.', '/livreur', ev.id);
    WHEN 'course.sans_livreur' THEN
      PERFORM socle.notifier_direction(c.societe_id, ev.type, 'Course à attribuer', 'Commande ' || m.reference || ' : aucun livreur n''a pris la course.', '/livreur/societe', ev.id);
    WHEN 'course.acceptee' THEN
      PERFORM socle.notifier_direction(m.vendeur_id, ev.type, 'Un livreur arrive', 'Prépare le code d''enlèvement de ' || m.reference || '.', '/marche/boutique?c=' || m.id, ev.id);
      PERFORM socle.notifier(m.acheteur_user_id, m.acheteur_entreprise_id, ev.type, 'Livreur trouvé', 'Ta commande ' || m.reference || ' part bientôt.', '/marche/commandes?c=' || m.id, ev.id);
    WHEN 'course.enlevee' THEN
      PERFORM socle.notifier(m.acheteur_user_id, m.acheteur_entreprise_id, ev.type, 'Ta commande est en route', 'Donne ton code au livreur quand tu as tout reçu.', '/marche/commandes?c=' || m.id, ev.id);
    WHEN 'course.livree' THEN
      PERFORM socle.notifier(m.acheteur_user_id, m.acheteur_entreprise_id, ev.type, 'Commande livrée', 'Vérifie et confirme ce que tu as reçu.', '/marche/commandes?c=' || m.id, ev.id);
      PERFORM socle.notifier_direction(m.vendeur_id, ev.type, 'Commande livrée ' || m.reference, NULL, '/marche/boutique?c=' || m.id, ev.id);
    WHEN 'course.echec', 'livraison.impossible' THEN
      PERFORM socle.notifier_direction(m.vendeur_id, ev.type, 'Livraison à relancer ' || m.reference, 'La livraison n''a pas pu se faire.', '/marche/boutique?c=' || m.id, ev.id);
      PERFORM socle.notifier(m.acheteur_user_id, m.acheteur_entreprise_id, ev.type, 'Livraison retardée', 'On cherche une solution pour ' || m.reference || '.', '/marche/commandes?c=' || m.id, ev.id);
    WHEN 'course.incident' THEN
      PERFORM socle.notifier_direction(c.societe_id, ev.type, 'Incident sur une course', 'Commande ' || m.reference || '.', '/livreur/societe', ev.id);
    WHEN 'lieu.a_corriger' THEN
      PERFORM socle.notifier(m.acheteur_user_id, NULL, ev.type, 'Corriger ton adresse ?', 'Le livreur t''a trouvé à ' || (ev.donnees ->> 'ecart_m') || ' m du point enregistré.', '/marche/commandes?c=' || m.id, ev.id);
    ELSE NULL;
  END CASE;
END;
$$;
INSERT INTO socle.abonnements (type, reaction) VALUES ('commande.prete', 'livraison.creer_course');
INSERT INTO socle.abonnements (type, reaction) SELECT t, 'livraison.prevenir' FROM unnest(ARRAY['course.proposee', 'course.sans_livreur', 'course.acceptee', 'course.enlevee',
  'course.livree', 'course.echec', 'course.incident', 'livraison.impossible', 'lieu.a_corriger', 'chemin.coupe']) t;

-- Une commande annulée arrête sa course.
CREATE FUNCTION livraison.arreter_course(ev socle.evenements)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = livraison AS $$
  UPDATE livraison.courses SET statut = 'annulee' WHERE commande_id = ev.objet_id AND statut IN ('a_attribuer', 'proposee', 'acceptee');
$$;
INSERT INTO socle.abonnements (type, reaction) VALUES ('commande.annulee', 'livraison.arreter_course');

-- Le vendeur a tout reçu : la société ne lui doit plus l'argent encaissé par son livreur.
CREATE FUNCTION livraison.solder_course(ev socle.evenements)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = livraison AS $$
  UPDATE livraison.courses SET reverse_le = now() WHERE commande_id = ev.objet_id AND encaisse > 0 AND reverse_le IS NULL;
$$;
INSERT INTO socle.abonnements (type, reaction) VALUES ('commande.reglee', 'livraison.solder_course');

DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'livraison' LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
    IF f.proname = ANY (ARRAY['est_livreur_de', 'est_du_metier', 'ajouter_zone', 'inscrire_livreur', 'suspendre_livreur', 'changer_service', 'estimer', 'repondre', 'attribuer',
        'mon_code', 'prouver', 'signaler', 'relancer', 'feuille_de_route', 'suivre', 'signaler_chemin']) THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    END IF;
  END LOOP;
END $$;

-- L'application lit deux schémas de plus.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticator') THEN
    EXECUTE format($s$ALTER ROLE authenticator IN DATABASE %I SET pgrst.db_schemas =
      'public, graphql_public, socle, ref, org, exploitation, prix, plan, ops, terrain, conseil, compte, ia, site, partage, marche, livraison'$s$, current_database());
  END IF;
END $$;
NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
