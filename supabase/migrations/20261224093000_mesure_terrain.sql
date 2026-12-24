-- Cultiso, lot 2 : mesurer un terrain avec sa marge d'erreur, garder chaque mesure, contrôler au décamètre.
-- Référence : PRECISION-MESURE-TERRAIN-2026-12-23.md. PAS appliqué en ligne : attend le feu vert de Remyaga.
-- Règle : une mesure ne s'efface pas et ne se corrige pas, on en ajoute une autre. La surface du site suit la dernière mesure avec contour.
CREATE TABLE exploitation.mesures_site (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID NOT NULL,
  methode TEXT NOT NULL CHECK (methode IN ('gps_coins', 'gps_marche', 'gps_tour', 'recepteur_precis', 'releve_geometre', 'dessin', 'satellite', 'decametre')),
  contour extensions.geography(MultiPolygon, 4326),
  surface_ha NUMERIC NOT NULL CHECK (surface_ha > 0 AND surface_ha <= 50000),
  -- Rayon horizontal moyen des points, à 68 % (la définition d'Android). NULL : inconnu, et l'écran le dit.
  precision_m NUMERIC CHECK (precision_m IS NULL OR precision_m >= 0),
  -- Marge sur la surface, à 95 %.
  marge_ha NUMERIC CHECK (marge_ha IS NULL OR marge_ha >= 0),
  points JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(points) = 'array' AND pg_column_size(points) < 400000),
  mesure_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  mesure_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, site_id) REFERENCES exploitation.sites(entreprise_id, id) ON DELETE CASCADE,
  CHECK ((methode = 'decametre') = (contour IS NULL))
);
CREATE INDEX idx_mesures_site ON exploitation.mesures_site (site_id, mesure_le DESC);
ALTER TABLE exploitation.mesures_site ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON exploitation.mesures_site FOR SELECT TO authenticated USING (org.est_equipe(entreprise_id));
CREATE POLICY ajout ON exploitation.mesures_site FOR INSERT TO authenticated WITH CHECK (org.peut_gerer(entreprise_id) AND mesure_par = auth.uid());
REVOKE ALL ON exploitation.mesures_site FROM anon, authenticated;
GRANT SELECT, INSERT ON exploitation.mesures_site TO authenticated;
GRANT ALL ON exploitation.mesures_site TO service_role;

-- Enregistre une mesure ; avec un contour, il devient celui du site. Le même envoi répété (réseau coupé) ne compte qu'une fois.
CREATE FUNCTION exploitation.enregistrer_mesure(
  p_site UUID, p_methode TEXT, p_geojson JSONB DEFAULT NULL, p_surface_ha NUMERIC DEFAULT NULL,
  p_precision_m NUMERIC DEFAULT NULL, p_marge_ha NUMERIC DEFAULT NULL, p_points JSONB DEFAULT '[]', p_id UUID DEFAULT NULL)
RETURNS NUMERIC LANGUAGE plpgsql SECURITY INVOKER SET search_path = exploitation, extensions AS $$
DECLARE
  v_id UUID := COALESCE(p_id, gen_random_uuid());
  v_ent UUID;
  v_surface NUMERIC;
BEGIN
  SELECT surface_ha INTO v_surface FROM exploitation.mesures_site WHERE id = v_id AND site_id = p_site;
  IF FOUND THEN RETURN v_surface; END IF;
  SELECT entreprise_id INTO v_ent FROM exploitation.sites WHERE id = p_site;
  IF v_ent IS NULL OR NOT org.peut_gerer(v_ent) THEN
    RAISE EXCEPTION 'Seuls le propriétaire et le gérant mesurent les parcelles.' USING ERRCODE = '42501';
  END IF;
  IF p_methode = 'decametre' THEN
    IF p_surface_ha IS NULL THEN RAISE EXCEPTION 'Il manque la surface mesurée.' USING ERRCODE = 'check_violation'; END IF;
    v_surface := p_surface_ha;
  ELSE
    IF p_geojson IS NULL THEN RAISE EXCEPTION 'Il manque le contour.' USING ERRCODE = 'check_violation'; END IF;
    -- Contrôles (surface fermée, sans croisement, taille plausible) et calcul de la surface : une seule fonction pour tous.
    v_surface := exploitation.definir_contour_site(p_site, p_geojson,
      CASE p_methode WHEN 'dessin' THEN 'dessin' WHEN 'satellite' THEN 'contour_propose' WHEN 'releve_geometre' THEN 'import' ELSE 'gps' END);
  END IF;
  INSERT INTO exploitation.mesures_site (id, entreprise_id, site_id, methode, contour, surface_ha, precision_m, marge_ha, points)
  VALUES (v_id, v_ent, p_site, p_methode,
          CASE WHEN p_methode <> 'decametre' THEN ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(p_geojson::text), 4326))::geography END,
          v_surface, p_precision_m, p_marge_ha, COALESCE(p_points, '[]'));
  RETURN v_surface;
END;
$$;
REVOKE ALL ON FUNCTION exploitation.enregistrer_mesure(UUID, TEXT, JSONB, NUMERIC, NUMERIC, NUMERIC, JSONB, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION exploitation.enregistrer_mesure(UUID, TEXT, JSONB, NUMERIC, NUMERIC, NUMERIC, JSONB, UUID) TO authenticated, service_role;

-- « actuelle » : la mesure dont vient le contour affiché. Si le contour a changé depuis par une autre voie, aucune marge périmée ne reste à l'écran.
CREATE VIEW exploitation.mesures_terrain WITH (security_invoker = true) AS
SELECT m.id, m.site_id, m.methode, m.surface_ha, m.precision_m, m.marge_ha, m.mesure_le,
  (m.contour IS NOT NULL AND extensions.ST_AsBinary(m.contour) = extensions.ST_AsBinary(s.contour)
    AND m.mesure_le = max(m.mesure_le) FILTER (WHERE m.contour IS NOT NULL) OVER (PARTITION BY m.site_id)) AS actuelle
FROM exploitation.mesures_site m JOIN exploitation.sites s ON s.id = m.site_id;
GRANT SELECT ON exploitation.mesures_terrain TO authenticated, service_role;

-- Découper un site en parcelles. Chaque parcelle est un site rattaché au premier, qui garde son contour et son histoire.
CREATE TABLE exploitation.decoupages_site (
  id UUID PRIMARY KEY,
  entreprise_id UUID NOT NULL,
  site_id UUID NOT NULL,
  nombre INT NOT NULL CHECK (nombre BETWEEN 2 AND 51),
  parcelles UUID[] NOT NULL DEFAULT '{}',
  fait_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  fait_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, site_id) REFERENCES exploitation.sites(entreprise_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_decoupages_site ON exploitation.decoupages_site (site_id);
ALTER TABLE exploitation.decoupages_site ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON exploitation.decoupages_site FOR SELECT TO authenticated USING (org.est_equipe(entreprise_id));
CREATE POLICY suite ON exploitation.decoupages_site FOR UPDATE TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id));
CREATE POLICY ajout ON exploitation.decoupages_site FOR INSERT TO authenticated WITH CHECK (org.peut_gerer(entreprise_id) AND fait_par = auth.uid());
REVOKE ALL ON exploitation.decoupages_site FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE (parcelles) ON exploitation.decoupages_site TO authenticated;
GRANT ALL ON exploitation.decoupages_site TO service_role;

-- Une parcelle « sert » dès qu'une activité, une campagne, un lot, une opération ou un appareil s'y rattache.
CREATE FUNCTION exploitation.parcelles_servent(p_parcelles UUID[]) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = exploitation AS $$
  SELECT EXISTS (SELECT 1 FROM exploitation.activites WHERE site_principal_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM exploitation.cycle_sites WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM exploitation.sites WHERE parent_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM exploitation.mesures_site WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM plan.activites WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM ops.lots WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM ops.operations WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM ops.quantites WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM ops.mouvements_stock WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM terrain.appareils WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM terrain.regles WHERE site_id = ANY (p_parcelles))
    OR EXISTS (SELECT 1 FROM terrain.imageries WHERE site_id = ANY (p_parcelles));
$$;
REVOKE ALL ON FUNCTION exploitation.parcelles_servent(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION exploitation.parcelles_servent(UUID[]) TO authenticated, service_role;

CREATE FUNCTION exploitation.decouper_site(p_site UUID, p_id UUID, p_parcelles JSONB, p_remplacer BOOLEAN DEFAULT false)
RETURNS INT LANGUAGE plpgsql SECURITY INVOKER SET search_path = exploitation, extensions AS $$
DECLARE
  v_site exploitation.sites;
  v_nombre INT;
  v_parcelle JSONB;
  v_forme geometry;
  v_terrain geometry;
  v_total NUMERIC := 0;
  v_anciennes UUID[];
  v_neuve UUID;
  v_neuves UUID[] := '{}';
BEGIN
  SELECT nombre INTO v_nombre FROM exploitation.decoupages_site WHERE id = p_id AND site_id = p_site;
  IF FOUND THEN RETURN v_nombre; END IF;
  SELECT * INTO v_site FROM exploitation.sites WHERE id = p_site;
  IF v_site.id IS NULL OR NOT org.peut_gerer(v_site.entreprise_id) THEN
    RAISE EXCEPTION 'Seuls le propriétaire et le gérant découpent un terrain.' USING ERRCODE = '42501';
  END IF;
  IF v_site.contour IS NULL THEN RAISE EXCEPTION 'Il faut d''abord mesurer le contour du terrain.' USING ERRCODE = 'check_violation'; END IF;
  -- Deux découpages l'un sur l'autre compteraient deux fois la même terre.
  SELECT array_agg(s.id) INTO v_anciennes FROM exploitation.decoupages_site d JOIN exploitation.sites s ON s.id = ANY (d.parcelles) WHERE d.site_id = p_site;
  IF v_anciennes IS NOT NULL THEN
    IF exploitation.parcelles_servent(v_anciennes) THEN
      RAISE EXCEPTION 'Ce terrain est déjà découpé et ses parcelles servent déjà. Découpe plutôt l''une d''elles.' USING ERRCODE = 'check_violation';
    ELSIF NOT p_remplacer THEN
      RAISE EXCEPTION 'Ce terrain est déjà découpé en % parcelles.', cardinality(v_anciennes) USING ERRCODE = 'unique_violation';
    END IF;
    DELETE FROM exploitation.sites WHERE id = ANY (v_anciennes);
  END IF;
  v_nombre := jsonb_array_length(p_parcelles);
  INSERT INTO exploitation.decoupages_site (id, entreprise_id, site_id, nombre) VALUES (p_id, v_site.entreprise_id, p_site, v_nombre);
  -- Un mètre de tolérance : les coordonnées sont arrondies.
  v_terrain := ST_Buffer(v_site.contour, 1)::geometry;
  FOR v_parcelle IN SELECT * FROM jsonb_array_elements(p_parcelles) LOOP
    v_forme := ST_SetSRID(ST_GeomFromGeoJSON((v_parcelle->'geometrie')::text), 4326);
    IF GeometryType(v_forme) <> 'POLYGON' OR NOT ST_IsValid(v_forme) THEN RAISE EXCEPTION 'Le contour d''une parcelle se recoupe.' USING ERRCODE = 'check_violation'; END IF;
    IF NOT ST_CoveredBy(v_forme, v_terrain) THEN RAISE EXCEPTION 'Une parcelle sort du terrain.' USING ERRCODE = 'check_violation'; END IF;
    v_total := v_total + ST_Area(v_forme::geography);
    INSERT INTO exploitation.sites (entreprise_id, parent_id, nom, type_site, contour, source_contour)
    VALUES (v_site.entreprise_id, p_site, v_parcelle->>'nom', 'parcelle', ST_Multi(v_forme)::geography, v_site.source_contour)
    RETURNING id INTO v_neuve;
    v_neuves := v_neuves || v_neuve;
  END LOOP;
  -- Deux parcelles qui se recouvrent compteraient deux fois la même terre.
  IF v_total > ST_Area(v_site.contour) * 1.005 THEN RAISE EXCEPTION 'Les parcelles se recouvrent.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE exploitation.decoupages_site SET parcelles = v_neuves WHERE id = p_id;
  RETURN v_nombre;
END;
$$;
REVOKE ALL ON FUNCTION exploitation.decouper_site(UUID, UUID, JSONB, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION exploitation.decouper_site(UUID, UUID, JSONB, BOOLEAN) TO authenticated, service_role;

-- D'où vient ce produit ? L'endroit constaté le jour de la pesée, comparé au contour des parcelles.
-- Près du bord, la réponse est « bord » : le GPS d'un téléphone ne permet pas de trancher, et la preuve le dit.
CREATE TABLE ops.preuves_lieu (
  lot_id UUID PRIMARY KEY,
  entreprise_id UUID NOT NULL,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  constat TEXT NOT NULL CHECK (constat IN ('dans', 'bord', 'hors')),
  distance_bord_m NUMERIC NOT NULL,
  position extensions.geography(Point, 4326) NOT NULL,
  precision_m NUMERIC NOT NULL CHECK (precision_m > 0 AND precision_m <= 50),
  constate_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  constate_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, lot_id) REFERENCES ops.lots(entreprise_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_preuves_lieu_site ON ops.preuves_lieu (site_id);
ALTER TABLE ops.preuves_lieu ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON ops.preuves_lieu FOR SELECT TO authenticated USING (org.est_equipe(entreprise_id));
REVOKE ALL ON ops.preuves_lieu FROM anon, authenticated;
GRANT SELECT ON ops.preuves_lieu TO authenticated;
GRANT ALL ON ops.preuves_lieu TO service_role;

CREATE FUNCTION marche.situer_lot(p_lot UUID, p_lng DOUBLE PRECISION, p_lat DOUBLE PRECISION, p_precision NUMERIC)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = ops, extensions AS $$
DECLARE
  v_lot ops.lots;
  v_activite UUID;
  v_ici geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v RECORD;
BEGIN
  SELECT * INTO v_lot FROM ops.lots WHERE id = p_lot;
  SELECT activite_id INTO v_activite FROM exploitation.cycles WHERE id = v_lot.cycle_id;
  IF v_lot.id IS NULL OR NOT (marche.a_delegation(v_lot.entreprise_id, 'stocks') OR (v_activite IS NOT NULL AND org.peut_saisir(v_lot.entreprise_id, v_activite))) THEN
    RAISE EXCEPTION 'Tu ne peux pas situer ce lot.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- Une origine constatée ne se réécrit pas.
  SELECT p.constat, s.nom, p.distance_bord_m AS distance INTO v FROM ops.preuves_lieu p LEFT JOIN exploitation.sites s ON s.id = p.site_id WHERE p.lot_id = p_lot AND p.constat = 'dans';
  IF FOUND THEN RETURN jsonb_build_object('constat', v.constat, 'site', v.nom, 'distance_m', v.distance); END IF;
  IF v_lot.cree_le < now() - INTERVAL '1 day' THEN RAISE EXCEPTION 'L''endroit se note le jour de la pesée.' USING ERRCODE = 'check_violation'; END IF;
  IF p_precision IS NULL OR p_precision <= 0 OR p_precision > 50 THEN RAISE EXCEPTION 'Position trop vague : va à ciel ouvert et recommence.' USING ERRCODE = 'check_violation'; END IF;
  -- Le rayon annoncé par l'appareil vaut pour 68 % des cas ; multiplié par 1,616, il vaut pour 95 %.
  SELECT x.id, x.nom, round(x.d::NUMERIC, 1) AS distance,
    CASE WHEN x.d <= p_precision * 1.616 THEN 'bord' WHEN x.dedans THEN 'dans' ELSE 'hors' END AS constat INTO v
  FROM (SELECT s.id, s.nom, s.surface_ha, ST_Covers(s.contour, v_ici) AS dedans, ST_Distance(ST_Boundary(s.contour::geometry)::geography, v_ici) AS d
    FROM exploitation.sites s WHERE s.entreprise_id = v_lot.entreprise_id AND s.contour IS NOT NULL) x
  -- La plus petite parcelle qui contient l'endroit, sinon la plus proche.
  ORDER BY (x.dedans AND x.d > p_precision * 1.616) DESC, CASE WHEN x.dedans AND x.d > p_precision * 1.616 THEN x.surface_ha ELSE x.d END LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mesure d''abord le contour de ta parcelle.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO ops.preuves_lieu (lot_id, entreprise_id, site_id, constat, distance_bord_m, position, precision_m, constate_par)
  VALUES (p_lot, v_lot.entreprise_id, v.id, v.constat, v.distance, v_ici, p_precision, auth.uid())
  ON CONFLICT (lot_id) DO UPDATE SET site_id = EXCLUDED.site_id, constat = EXCLUDED.constat, distance_bord_m = EXCLUDED.distance_bord_m,
    position = EXCLUDED.position, precision_m = EXCLUDED.precision_m, constate_par = EXCLUDED.constate_par, constate_le = now();
  IF v.constat = 'dans' THEN UPDATE ops.lots SET site_id = v.id WHERE id = p_lot; END IF;
  RETURN jsonb_build_object('constat', v.constat, 'site', v.nom, 'distance_m', v.distance);
END;
$$;
REVOKE ALL ON FUNCTION marche.situer_lot(UUID, DOUBLE PRECISION, DOUBLE PRECISION, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION marche.situer_lot(UUID, DOUBLE PRECISION, DOUBLE PRECISION, NUMERIC) TO authenticated, service_role;
