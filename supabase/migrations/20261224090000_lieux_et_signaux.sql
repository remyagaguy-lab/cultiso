-- Cultiso, lot 1 du développement complet : le Lieu commun, le relais des signaux, les notifications.
-- Références : CARTE-INTERACTIONS-ECOSYSTEME-2026-12-22.md §2, §7, §9 ; PROGRAMME-DEVELOPPEMENT-COMPLET.md, lot 1.
-- Testé sur une base isolée (npm run test:socle). PAS appliqué en ligne : attend le feu vert de Remyaga.

-- ============================================================================
-- 1. LE LIEU : un point, un repère, une façon d'y accéder. Une seule table pour la parcelle,
--    l'adresse de remise, le point de retrait et le marché. Le contour reste sur exploitation.sites.
-- ============================================================================

-- Code court (Open Location Code, 10 caractères, environ 14 m) : se dit au téléphone, se calcule sans réseau.
CREATE FUNCTION socle.code_court(p_lat NUMERIC, p_lng NUMERIC)
RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  a CONSTANT TEXT := '23456789CFGHJMPQRVWX';
  y BIGINT := floor((LEAST(GREATEST(p_lat, -90), 89.999875) + 90) * 8000);
  x BIGINT := floor((((p_lng + 180) % 360 + 360) % 360) * 8000);
  c TEXT := '';
BEGIN
  IF p_lat IS NULL OR p_lng IS NULL THEN RETURN NULL; END IF;
  FOR i IN 1..5 LOOP
    c := substr(a, (y % 20)::INT + 1, 1) || substr(a, (x % 20)::INT + 1, 1) || c;
    y := y / 20; x := x / 20;
  END LOOP;
  RETURN substr(c, 1, 8) || '+' || substr(c, 9, 2);
END;
$$;
GRANT EXECUTE ON FUNCTION socle.code_court(NUMERIC, NUMERIC) TO anon, authenticated, service_role;

CREATE TABLE socle.lieux (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID REFERENCES org.entreprises(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nature TEXT NOT NULL CHECK (nature IN ('site', 'parcelle', 'adresse', 'retrait')),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 120),
  position extensions.geography(Point, 4326),
  precision_m NUMERIC CHECK (precision_m IS NULL OR precision_m >= 0),
  code_court TEXT,
  ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  canton TEXT CHECK (canton IS NULL OR length(canton) <= 120),
  quartier TEXT CHECK (quartier IS NULL OR length(quartier) <= 120),
  repere TEXT CHECK (repere IS NULL OR length(repere) <= 300),
  repere_photo TEXT,
  note_vocale TEXT,
  -- Le Grand Lomé prépare une numérotation des rues : le champ attend.
  adresse_officielle TEXT CHECK (adresse_officielle IS NULL OR length(adresse_officielle) <= 200),
  site_id UUID UNIQUE REFERENCES exploitation.sites(id) ON DELETE CASCADE,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((entreprise_id IS NULL) <> (user_id IS NULL)),
  CHECK (site_id IS NULL OR entreprise_id IS NOT NULL)
);
CREATE INDEX idx_lieux_entreprise ON socle.lieux (entreprise_id);
CREATE INDEX idx_lieux_user ON socle.lieux (user_id);
CREATE INDEX idx_lieux_position ON socle.lieux USING gist (position);

CREATE FUNCTION socle.preparer_lieu()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = socle, extensions AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.site_id IS NOT NULL AND pg_trigger_depth() = 1
     AND (NEW.nom, NEW.ville) IS DISTINCT FROM (OLD.nom, OLD.ville) THEN
    RAISE EXCEPTION 'Ce lieu est un site de ta ferme : change-le dans Gestion.' USING ERRCODE = 'check_violation';
  END IF;
  NEW.maj_le := now();
  NEW.code_court := CASE WHEN NEW.position IS NULL THEN NULL
    ELSE socle.code_court(ST_Y(NEW.position::geometry)::NUMERIC, ST_X(NEW.position::geometry)::NUMERIC) END;
  RETURN NEW;
END;
$$;
CREATE TRIGGER preparer BEFORE INSERT OR UPDATE ON socle.lieux FOR EACH ROW EXECUTE FUNCTION socle.preparer_lieu();

ALTER TABLE socle.lieux ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON socle.lieux FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (entreprise_id IS NOT NULL AND org.est_equipe(entreprise_id)));
-- Le lieu d'un site se modifie dans Gestion, jamais ici : un objet a une seule source.
CREATE POLICY creation ON socle.lieux FOR INSERT TO authenticated
  WITH CHECK (site_id IS NULL AND (user_id = auth.uid() OR (entreprise_id IS NOT NULL AND org.peut_gerer(entreprise_id))));
CREATE POLICY modification ON socle.lieux FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR (entreprise_id IS NOT NULL AND org.peut_gerer(entreprise_id)))
  WITH CHECK (user_id = auth.uid() OR (entreprise_id IS NOT NULL AND org.peut_gerer(entreprise_id)));
CREATE POLICY suppression ON socle.lieux FOR DELETE TO authenticated
  USING (site_id IS NULL AND (user_id = auth.uid() OR (entreprise_id IS NOT NULL AND org.peut_gerer(entreprise_id))));
REVOKE ALL ON socle.lieux FROM anon, authenticated;
GRANT SELECT, DELETE ON socle.lieux TO authenticated;
GRANT INSERT (id, entreprise_id, user_id, nature, nom, position, precision_m, ville, canton, quartier, repere, repere_photo, note_vocale, adresse_officielle)
  ON socle.lieux TO authenticated;
GRANT UPDATE (nom, position, precision_m, ville, canton, quartier, repere, repere_photo, note_vocale, adresse_officielle)
  ON socle.lieux TO authenticated;
GRANT ALL ON socle.lieux TO service_role;

-- Chaque site a son lieu, tenu à jour tout seul.
CREATE FUNCTION socle.suivre_site()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = socle, exploitation, extensions AS $$
BEGIN
  INSERT INTO socle.lieux (entreprise_id, nature, nom, position, ville, site_id)
  VALUES (NEW.entreprise_id, CASE WHEN NEW.type_site IN ('parcelle', 'serre') THEN 'parcelle' ELSE 'site' END,
          NEW.nom, NEW.position, NEW.ville, NEW.id)
  ON CONFLICT (site_id) DO UPDATE SET nature = EXCLUDED.nature, nom = EXCLUDED.nom, position = EXCLUDED.position, ville = EXCLUDED.ville;
  RETURN NULL;
END;
$$;
CREATE TRIGGER suivre_lieu AFTER INSERT OR UPDATE OF nom, type_site, position, contour, ville ON exploitation.sites
  FOR EACH ROW EXECUTE FUNCTION socle.suivre_site();
INSERT INTO socle.lieux (entreprise_id, nature, nom, position, ville, site_id)
SELECT entreprise_id, CASE WHEN type_site IN ('parcelle', 'serre') THEN 'parcelle' ELSE 'site' END, nom, position, ville, id
FROM exploitation.sites;

-- Enregistrer un lieu depuis un téléphone ou un ordinateur : latitude et longitude en clair.
CREATE FUNCTION socle.enregistrer_lieu(
  p_nom TEXT, p_nature TEXT DEFAULT 'adresse', p_lat NUMERIC DEFAULT NULL, p_lng NUMERIC DEFAULT NULL, p_precision NUMERIC DEFAULT NULL,
  p_ville TEXT DEFAULT NULL, p_quartier TEXT DEFAULT NULL, p_repere TEXT DEFAULT NULL, p_entreprise UUID DEFAULT NULL, p_id UUID DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY INVOKER SET search_path = socle, extensions AS $$
DECLARE
  v_id UUID := COALESCE(p_id, gen_random_uuid());
  v_pos extensions.geography := CASE WHEN p_lat BETWEEN -90 AND 90 AND p_lng BETWEEN -180 AND 180
                                     THEN ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography END;
BEGIN
  UPDATE socle.lieux SET nom = p_nom, position = COALESCE(v_pos, position), precision_m = COALESCE(p_precision, precision_m),
         ville = p_ville, quartier = p_quartier, repere = p_repere
   WHERE id = v_id;
  IF NOT FOUND THEN
    INSERT INTO socle.lieux (id, entreprise_id, user_id, nature, nom, position, precision_m, ville, quartier, repere)
    VALUES (v_id, p_entreprise, CASE WHEN p_entreprise IS NULL THEN auth.uid() END, p_nature, p_nom, v_pos, p_precision, p_ville, p_quartier, p_repere);
  END IF;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION socle.enregistrer_lieu(TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION socle.enregistrer_lieu(TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TEXT, TEXT, UUID, UUID) TO authenticated, service_role;

-- ============================================================================
-- 2. LES NOTIFICATIONS : le premier canal, gratuit. Les autres (téléphone, WhatsApp, SMS) liront cette table.
-- ============================================================================
CREATE TABLE compte.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise_id UUID REFERENCES org.entreprises(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  titre TEXT NOT NULL CHECK (length(titre) <= 160),
  corps TEXT CHECK (corps IS NULL OR length(corps) <= 400),
  lien TEXT CHECK (lien IS NULL OR lien LIKE '/%'),
  evenement_id BIGINT REFERENCES socle.evenements(id) ON DELETE SET NULL,
  lue_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, evenement_id, type)
);
CREATE INDEX idx_notifications_user ON compte.notifications (user_id, cree_le DESC);
ALTER TABLE compte.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON compte.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY marquer_lue ON compte.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
REVOKE ALL ON compte.notifications FROM anon, authenticated;
GRANT SELECT, UPDATE (lue_le) ON compte.notifications TO authenticated;
GRANT ALL ON compte.notifications TO service_role;

CREATE FUNCTION socle.notifier(p_user UUID, p_entreprise UUID, p_type TEXT, p_titre TEXT, p_corps TEXT, p_lien TEXT, p_evenement BIGINT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = compte AS $$
  INSERT INTO compte.notifications (user_id, entreprise_id, type, titre, corps, lien, evenement_id)
  SELECT p_user, p_entreprise, p_type, left(p_titre, 160), left(p_corps, 400), p_lien, p_evenement WHERE p_user IS NOT NULL
  ON CONFLICT (user_id, evenement_id, type) DO NOTHING;
$$;

-- Prévenir ceux qui dirigent une entreprise.
CREATE FUNCTION socle.notifier_direction(p_entreprise UUID, p_type TEXT, p_titre TEXT, p_corps TEXT, p_lien TEXT, p_evenement BIGINT)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = org AS $$
  SELECT socle.notifier(m.user_id, p_entreprise, p_type, p_titre, p_corps, p_lien, p_evenement)
  FROM org.membres m WHERE m.entreprise_id = p_entreprise AND m.role IN ('proprietaire', 'gerant');
$$;

-- ============================================================================
-- 3. LE RELAIS DES SIGNAUX : lit socle.evenements et fait réagir les autres espaces.
--    Une réaction faite une fois ne se refait pas, même si le signal est relu.
-- ============================================================================
CREATE TABLE socle.abonnements (
  type TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction ~ '^[a-z_]+\.[a-z_]+$'),
  PRIMARY KEY (type, reaction)
);
CREATE TABLE socle.reactions (
  evenement_id BIGINT NOT NULL REFERENCES socle.evenements(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL,
  faite_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (evenement_id, reaction)
);
ALTER TABLE socle.abonnements ENABLE ROW LEVEL SECURITY;
ALTER TABLE socle.reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON socle.abonnements, socle.reactions FROM anon, authenticated;
GRANT ALL ON socle.abonnements, socle.reactions TO service_role;

CREATE FUNCTION socle.traiter_evenements(p_limite INT DEFAULT 200)
RETURNS TABLE (traites INT, en_erreur INT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = socle AS $$
DECLARE
  ev socle.evenements;
  a RECORD;
  v_erreur TEXT;
BEGIN
  traites := 0; en_erreur := 0;
  FOR ev IN SELECT * FROM socle.evenements WHERE traite_le IS NULL AND essais < 5
            ORDER BY id LIMIT p_limite FOR UPDATE SKIP LOCKED LOOP
    v_erreur := NULL;
    FOR a IN SELECT b.reaction FROM socle.abonnements b
             WHERE b.type = ev.type AND NOT EXISTS (SELECT 1 FROM socle.reactions r WHERE r.evenement_id = ev.id AND r.reaction = b.reaction)
             ORDER BY b.reaction LOOP
      -- Chaque réaction a son propre filet : si l'une échoue, les autres restent faites et ne seront pas refaites.
      BEGIN
        EXECUTE format('SELECT %I.%I($1)', split_part(a.reaction, '.', 1), split_part(a.reaction, '.', 2)) USING ev;
        INSERT INTO socle.reactions (evenement_id, reaction) VALUES (ev.id, a.reaction);
      EXCEPTION WHEN OTHERS THEN
        v_erreur := a.reaction || ' : ' || SQLERRM;
      END;
    END LOOP;
    IF v_erreur IS NULL THEN
      UPDATE socle.evenements SET traite_le = now(), erreur = NULL WHERE id = ev.id;
      traites := traites + 1;
    ELSE
      UPDATE socle.evenements SET essais = essais + 1, erreur = v_erreur WHERE id = ev.id;
      en_erreur := en_erreur + 1;
    END IF;
  END LOOP;
  RETURN NEXT;
END;
$$;

CREATE FUNCTION socle.drapeau_actif(p_cle TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = socle AS $$
  SELECT COALESCE((SELECT actif FROM socle.drapeaux WHERE cle = p_cle), false);
$$;
GRANT EXECUTE ON FUNCTION socle.drapeau_actif(TEXT) TO anon, authenticated, service_role;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY['socle.notifier(uuid, uuid, text, text, text, text, bigint)',
    'socle.notifier_direction(uuid, text, text, text, text, bigint)', 'socle.traiter_evenements(int)', 'socle.suivre_site()'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END $$;
