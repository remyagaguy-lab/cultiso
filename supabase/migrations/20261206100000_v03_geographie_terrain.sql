-- Cultiso v0.3 : géographie des sites (unités de production), lien cycle-sites, observations de terrain, fiche sol et climat.
-- Conception : 2_Pilotage/03_Produit-et-technologie/ARCHITECTURE-STRATEGIQUE-360.md (§4) et TABLES-V03.md (§14).
-- Choix : l'unité de production (parcelle, serre, bâtiment d'élevage, bassin, atelier, entrepôt) est un SITE feuille de core.sites,
-- qui est déjà emboîtable et typé. On lui ajoute un contour (PostGIS), on relie chaque cycle à un ou plusieurs sites, et on crée
-- le schéma « terrain » : une table d'observations unique (saisie, capteur, satellite, station, drone, modèle), partitionnée par date,
-- et la fiche sol et climat calculée par le service de perception.
-- Dépend de : 20261128130000_v03_t3_renommage_physique.sql (core.entreprises, core.activites) et 20261128110000 (core.cycles).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga, et AVANT les retours arrière du socle v0.3
-- (ce fichier dépend de core.sites et core.cycles). Exposer le schéma « terrain » dans Settings > API sur Supabase.
-- Retour arrière : supabase/en-ligne/20261206_v03_geographie_terrain_retour_arriere.sql (à jouer avant celui du socle).

-- 0. PostGIS, dans le schéma « extensions » (convention Supabase). Refus clair s'il est déjà installé ailleurs.
DO $$
DECLARE s TEXT;
BEGIN
  SELECT n.nspname INTO s FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'postgis';
  IF s IS NOT NULL AND s <> 'extensions' THEN
    RAISE EXCEPTION 'PostGIS est installé dans le schéma %, cette migration l''attend dans « extensions ».', s;
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- 1. Contour des sites. La géométrie est normalisée en MultiPolygon WGS 84 ; surface et point de repère en sont déduits.
ALTER TABLE core.sites
  ADD COLUMN IF NOT EXISTS geometrie extensions.geometry(Geometry, 4326),
  ADD COLUMN IF NOT EXISTS source_geometrie TEXT
    CHECK (source_geometrie IS NULL OR source_geometrie IN ('dessin', 'gps', 'contour_propose', 'import')),
  ADD COLUMN IF NOT EXISTS surface_mesuree_ha NUMERIC CHECK (surface_mesuree_ha IS NULL OR surface_mesuree_ha >= 0),
  ADD COLUMN IF NOT EXISTS geometrie_maj_le TIMESTAMPTZ;

ALTER TABLE core.sites ADD CONSTRAINT sites_geometrie_coherente CHECK (
  (geometrie IS NULL AND source_geometrie IS NULL AND surface_mesuree_ha IS NULL)
  OR (geometrie IS NOT NULL AND source_geometrie IS NOT NULL
      AND extensions.ST_GeometryType(geometrie) = 'ST_MultiPolygon' AND extensions.ST_IsValid(geometrie)));

CREATE INDEX IF NOT EXISTS idx_sites_geometrie ON core.sites USING GIST (geometrie);

CREATE OR REPLACE FUNCTION core.preparer_geometrie_site()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, core, extensions
AS $$
DECLARE
  repere extensions.geometry;
BEGIN
  IF NEW.geometrie IS NULL THEN
    NEW.source_geometrie := NULL;
    NEW.surface_mesuree_ha := NULL;
    IF TG_OP = 'UPDATE' AND OLD.geometrie IS NOT NULL THEN NEW.geometrie_maj_le := now(); END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.geometrie IS NOT NULL AND ST_AsEWKB(OLD.geometrie) = ST_AsEWKB(NEW.geometrie)
     AND OLD.source_geometrie IS NOT DISTINCT FROM NEW.source_geometrie THEN
    RETURN NEW;
  END IF;

  IF ST_SRID(NEW.geometrie) <> 4326 THEN
    RAISE EXCEPTION 'Le contour doit être en coordonnées GPS (WGS 84, SRID 4326).' USING ERRCODE = 'check_violation';
  END IF;
  IF GeometryType(NEW.geometrie) NOT IN ('POLYGON', 'MULTIPOLYGON') THEN
    RAISE EXCEPTION 'Le contour d''un site doit être une surface (polygone), pas un %.', lower(GeometryType(NEW.geometrie))
      USING ERRCODE = 'check_violation';
  END IF;
  IF NOT ST_IsValid(NEW.geometrie) THEN
    RAISE EXCEPTION 'Le contour se recoupe lui-même : %.', ST_IsValidReason(NEW.geometrie) USING ERRCODE = 'check_violation';
  END IF;
  NEW.geometrie := ST_Multi(NEW.geometrie);
  NEW.surface_mesuree_ha := round((ST_Area(NEW.geometrie::extensions.geography) / 10000)::numeric, 4);
  IF NEW.surface_mesuree_ha <= 0 OR NEW.surface_mesuree_ha > 50000 THEN
    RAISE EXCEPTION 'Surface de contour invalide (% ha) : vérifier l''ordre latitude, longitude.', NEW.surface_mesuree_ha
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.source_geometrie := COALESCE(NEW.source_geometrie, 'dessin');
  NEW.geometrie_maj_le := now();
  -- Point de repère : un point à l'intérieur du contour, si le site n'en a pas déjà un.
  IF NEW.latitude IS NULL AND NEW.longitude IS NULL THEN
    repere := ST_PointOnSurface(NEW.geometrie);
    NEW.latitude := round(ST_Y(repere)::numeric, 7);
    NEW.longitude := round(ST_X(repere)::numeric, 7);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sites_geometrie ON core.sites;
CREATE TRIGGER sites_geometrie BEFORE INSERT OR UPDATE OF geometrie, source_geometrie ON core.sites
  FOR EACH ROW EXECUTE PROCEDURE core.preparer_geometrie_site();

-- Écriture et lecture du contour en GeoJSON (ce que produisent les cartes). Droits de l'appelant : la RLS des sites s'applique.
CREATE OR REPLACE FUNCTION core.definir_contour_site(p_site UUID, p_geojson JSONB, p_source TEXT DEFAULT 'dessin')
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, core, extensions
AS $$
DECLARE
  surface NUMERIC;
  geom extensions.geometry;
BEGIN
  IF p_geojson IS NOT NULL THEN
    BEGIN
      geom := ST_SetSRID(ST_GeomFromGeoJSON(p_geojson::text), 4326);
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Contour illisible : il faut une géométrie GeoJSON (Polygon ou MultiPolygon).' USING ERRCODE = 'check_violation';
    END;
  END IF;
  UPDATE core.sites
     SET geometrie = geom,
         source_geometrie = CASE WHEN geom IS NULL THEN NULL ELSE p_source END
   WHERE id = p_site
  RETURNING surface_mesuree_ha INTO surface;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Site introuvable ou modification non autorisée.' USING ERRCODE = '42501';
  END IF;
  RETURN surface;
END;
$$;

CREATE OR REPLACE FUNCTION core.contour_site(p_site UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, core, extensions
AS $$
  SELECT ST_AsGeoJSON(geometrie, 7)::jsonb FROM core.sites WHERE id = p_site;
$$;

REVOKE ALL ON FUNCTION core.definir_contour_site(UUID, JSONB, TEXT), core.contour_site(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION core.definir_contour_site(UUID, JSONB, TEXT), core.contour_site(UUID) TO authenticated, service_role;

-- 2. Qui voit un cycle : la règle de son activité.
CREATE OR REPLACE FUNCTION core.voit_cycle(p_cycle UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT COALESCE((SELECT core.voit_activite(c.entreprise_id, c.activite_id) FROM core.cycles c WHERE c.id = p_cycle), false);
$$;
REVOKE ALL ON FUNCTION core.voit_cycle(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION core.voit_cycle(UUID) TO authenticated, service_role;

-- 3. Un cycle se déroule sur un ou plusieurs sites (rotations, activité étalée sur plusieurs parcelles, historique par parcelle).
CREATE TABLE core.cycle_sites (
  entreprise_id UUID NOT NULL,
  cycle_id UUID NOT NULL,
  site_id UUID NOT NULL,
  part_surface_ha NUMERIC CHECK (part_surface_ha IS NULL OR part_surface_ha > 0),
  note TEXT CHECK (note IS NULL OR length(note) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (cycle_id, site_id),
  FOREIGN KEY (cycle_id, entreprise_id) REFERENCES core.cycles(id, entreprise_id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_cycle_sites_site ON core.cycle_sites(site_id);
CREATE INDEX idx_cycle_sites_entreprise ON core.cycle_sites(entreprise_id);

ALTER TABLE core.cycle_sites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Les sites des cycles visibles" ON core.cycle_sites FOR SELECT USING (core.voit_cycle(cycle_id));
CREATE POLICY "Propriétaire et gérant relient cycles et sites" ON core.cycle_sites FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant modifient le lien" ON core.cycle_sites FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Propriétaire et gérant retirent le lien" ON core.cycle_sites FOR DELETE USING (core.peut_gerer(entreprise_id));
REVOKE ALL ON core.cycle_sites FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON core.cycle_sites TO authenticated;
GRANT ALL ON core.cycle_sites TO service_role;

-- Compatibilité : un nouveau cycle est posé d'office sur le site de son activité (le code actuel n'a rien à changer).
CREATE OR REPLACE FUNCTION core.poser_cycle_sur_site_activite()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  INSERT INTO core.cycle_sites (entreprise_id, cycle_id, site_id)
  SELECT NEW.entreprise_id, NEW.id, a.site_id
    FROM core.activites a
   WHERE a.id = NEW.activite_id AND a.entreprise_id = NEW.entreprise_id AND a.site_id IS NOT NULL
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION core.poser_cycle_sur_site_activite() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS cycles_poser_sur_site ON core.cycles;
CREATE TRIGGER cycles_poser_sur_site AFTER INSERT ON core.cycles
  FOR EACH ROW EXECUTE PROCEDURE core.poser_cycle_sur_site_activite();

-- Reprise de l'existant : chaque cycle déjà créé est posé sur le site de son activité.
INSERT INTO core.cycle_sites (entreprise_id, cycle_id, site_id)
SELECT c.entreprise_id, c.id, a.site_id
  FROM core.cycles c
  JOIN core.activites a ON a.id = c.activite_id AND a.entreprise_id = c.entreprise_id
 WHERE a.site_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- 4. Schéma « terrain ».
CREATE SCHEMA IF NOT EXISTS terrain;
REVOKE ALL ON SCHEMA terrain FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA terrain TO authenticated, service_role;

-- 4.1 Observations : une seule table pour toutes les sources. Ajouter un capteur ou un indice = ajouter des lignes, pas du code.
-- « grandeur » est un code (ex. ndvi, pluie_mm, humidite_sol_10cm, poids_moyen_g, symptome) décrit plus tard dans le référentiel.
CREATE TABLE terrain.observations (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID NOT NULL,
  cycle_id UUID,
  grandeur TEXT NOT NULL CHECK (grandeur ~ '^[a-z][a-z0-9_]{1,59}$'),
  valeur NUMERIC,
  valeur_texte TEXT CHECK (valeur_texte IS NULL OR length(valeur_texte) <= 1000),
  unite TEXT CHECK (unite IS NULL OR length(unite) BETWEEN 1 AND 30),
  observe_le TIMESTAMPTZ NOT NULL CHECK (observe_le >= '2000-01-01'),
  source TEXT NOT NULL DEFAULT 'saisie'
    CHECK (source IN ('saisie', 'voix', 'photo', 'capteur', 'station', 'satellite', 'drone', 'modele', 'import')),
  source_ref TEXT CHECK (source_ref IS NULL OR length(source_ref) <= 200),
  fiabilite NUMERIC CHECK (fiabilite IS NULL OR fiabilite BETWEEN 0 AND 1),
  statut TEXT NOT NULL DEFAULT 'brut' CHECK (statut IN ('brut', 'valide', 'rejete')),
  media_chemin TEXT CHECK (media_chemin IS NULL OR length(media_chemin) <= 500),
  donnees JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(donnees) = 'object'),
  saisi_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, observe_le),
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE,
  FOREIGN KEY (cycle_id, entreprise_id) REFERENCES core.cycles(id, entreprise_id) ON DELETE SET NULL (cycle_id),
  CHECK (valeur IS NOT NULL OR valeur_texte IS NOT NULL OR media_chemin IS NOT NULL)
) PARTITION BY RANGE (observe_le);

CREATE INDEX idx_observations_site ON terrain.observations(site_id, grandeur, observe_le DESC);
CREATE INDEX idx_observations_entreprise ON terrain.observations(entreprise_id, observe_le DESC);
CREATE INDEX idx_observations_cycle ON terrain.observations(cycle_id, observe_le DESC) WHERE cycle_id IS NOT NULL;
-- Ingestion idempotente des sources automatiques : rejouer un traitement satellite ou un envoi de capteur ne crée pas de doublon.
CREATE UNIQUE INDEX uq_observations_source ON terrain.observations(site_id, grandeur, source, source_ref, observe_le)
  WHERE source_ref IS NOT NULL;

-- Partitions : une par année pour l'historique (satellite depuis 2017), une par mois à partir de 2026, et une par défaut.
CREATE OR REPLACE FUNCTION terrain.creer_partition(p_debut DATE, p_fin DATE)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, terrain
AS $$
DECLARE
  nom TEXT := format('observations_%s_%s', to_char(p_debut, 'YYYYMM'), to_char(p_fin, 'YYYYMM'));
BEGIN
  IF p_fin <= p_debut THEN
    RAISE EXCEPTION 'Partition vide : % >= %.', p_debut, p_fin USING ERRCODE = 'check_violation';
  END IF;
  IF to_regclass('terrain.' || nom) IS NULL THEN
    EXECUTE format('CREATE TABLE terrain.%I PARTITION OF terrain.observations FOR VALUES FROM (%L) TO (%L)',
                   nom, p_debut::timestamptz, p_fin::timestamptz);
    EXECUTE format('REVOKE ALL ON terrain.%I FROM PUBLIC, anon, authenticated', nom);
    EXECUTE format('GRANT ALL ON terrain.%I TO service_role', nom);
  END IF;
  RETURN nom;
END;
$$;
REVOKE ALL ON FUNCTION terrain.creer_partition(DATE, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION terrain.creer_partition(DATE, DATE) TO service_role;

-- Crée les partitions mensuelles des p_mois prochains mois (à planifier chaque mois, par exemple avec pg_cron).
CREATE OR REPLACE FUNCTION terrain.preparer_partitions(p_mois INTEGER DEFAULT 6)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, terrain
AS $$
DECLARE
  debut DATE := date_trunc('month', now())::date;
  i INTEGER;
BEGIN
  FOR i IN 0 .. GREATEST(p_mois, 1) - 1 LOOP
    PERFORM terrain.creer_partition((debut + make_interval(months => i))::date, (debut + make_interval(months => i + 1))::date);
  END LOOP;
  RETURN GREATEST(p_mois, 1);
END;
$$;
REVOKE ALL ON FUNCTION terrain.preparer_partitions(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION terrain.preparer_partitions(INTEGER) TO service_role;

DO $$
DECLARE a INTEGER; m INTEGER;
BEGIN
  FOR a IN 2015 .. 2025 LOOP
    PERFORM terrain.creer_partition(make_date(a, 1, 1), make_date(a + 1, 1, 1));
  END LOOP;
  FOR m IN 0 .. 35 LOOP
    PERFORM terrain.creer_partition((DATE '2026-01-01' + make_interval(months => m))::date,
                                    (DATE '2026-01-01' + make_interval(months => m + 1))::date);
  END LOOP;
END $$;
CREATE TABLE terrain.observations_defaut PARTITION OF terrain.observations DEFAULT;
REVOKE ALL ON terrain.observations_defaut FROM PUBLIC, anon, authenticated;
GRANT ALL ON terrain.observations_defaut TO service_role;

-- Une observation rattachée à un cycle doit porter sur un site de ce cycle.
CREATE OR REPLACE FUNCTION terrain.verifier_observation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, terrain
AS $$
BEGIN
  IF NEW.cycle_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM core.cycle_sites cs WHERE cs.cycle_id = NEW.cycle_id AND cs.site_id = NEW.site_id
  ) THEN
    RAISE EXCEPTION 'Ce cycle ne se déroule pas sur ce site : relier d''abord le cycle au site.' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION terrain.verifier_observation() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER observations_verifier BEFORE INSERT OR UPDATE OF cycle_id, site_id ON terrain.observations
  FOR EACH ROW EXECUTE PROCEDURE terrain.verifier_observation();

-- Droits : l'équipe voit les observations (celles d'un cycle selon l'activité) et saisit les siennes ;
-- les sources automatiques (capteur, satellite, station, drone, modèle, import) n'écrivent que par le service.
ALTER TABLE terrain.observations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les observations" ON terrain.observations FOR SELECT
  USING (core.est_equipe(entreprise_id) AND (cycle_id IS NULL OR core.voit_cycle(cycle_id)));
CREATE POLICY "L'équipe saisit ses observations" ON terrain.observations FOR INSERT
  WITH CHECK (core.est_equipe(entreprise_id) AND source IN ('saisie', 'voix', 'photo') AND saisi_par = auth.uid()
              AND (cycle_id IS NULL OR core.voit_cycle(cycle_id)));
CREATE POLICY "Le gérant ou l'auteur modifie" ON terrain.observations FOR UPDATE
  USING (core.peut_gerer(entreprise_id) OR (saisi_par = auth.uid() AND core.est_equipe(entreprise_id)))
  WITH CHECK (core.peut_gerer(entreprise_id)
              OR (saisi_par = auth.uid() AND core.est_equipe(entreprise_id) AND source IN ('saisie', 'voix', 'photo')));
CREATE POLICY "Le gérant supprime" ON terrain.observations FOR DELETE USING (core.peut_gerer(entreprise_id));
REVOKE ALL ON terrain.observations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON terrain.observations TO authenticated;
GRANT ALL ON terrain.observations TO service_role;

-- 4.2 Fiche sol et climat d'un site, calculée par le service de perception (lecture seule pour l'équipe).
CREATE TABLE terrain.fiches_site (
  site_id UUID PRIMARY KEY,
  entreprise_id UUID NOT NULL,
  sol JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(sol) = 'object'),
  climat JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(climat) = 'object'),
  vegetation JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(vegetation) = 'object'),
  resume TEXT CHECK (resume IS NULL OR length(resume) <= 2000),
  sources JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sources) = 'array'),
  version_calcul TEXT NOT NULL CHECK (length(version_calcul) BETWEEN 1 AND 40),
  calculee_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_fiches_site_entreprise ON terrain.fiches_site(entreprise_id);
ALTER TABLE terrain.fiches_site ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe lit la fiche de ses sites" ON terrain.fiches_site FOR SELECT USING (core.est_equipe(entreprise_id));
REVOKE ALL ON terrain.fiches_site FROM PUBLIC, anon, authenticated;
GRANT SELECT ON terrain.fiches_site TO authenticated;
GRANT ALL ON terrain.fiches_site TO service_role;
