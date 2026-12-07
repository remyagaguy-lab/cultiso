-- Retour arrière de la géographie et du terrain (20261206100000).
-- DONNÉES PERDUES : les contours des sites et leur surface mesurée, les liens cycle-sites, toutes les observations de terrain
-- (saisies, capteurs, satellite) et les fiches sol et climat. Les sites, cycles et leurs points (latitude, longitude) restent.
-- PostGIS reste installé (sans effet sur le reste ; à retirer à part si plus rien ne l'utilise).
-- À jouer AVANT les retours arrière du socle v0.3 (20261128_*). Sauvegarder avant tout usage en ligne. Rejouable.
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DROP TABLE IF EXISTS terrain.fiches_site;
DROP TABLE IF EXISTS terrain.observations; -- emporte ses partitions et son déclencheur
DROP FUNCTION IF EXISTS terrain.verifier_observation();
DROP FUNCTION IF EXISTS terrain.preparer_partitions(INTEGER);
DROP FUNCTION IF EXISTS terrain.creer_partition(DATE, DATE);
DROP SCHEMA IF EXISTS terrain; -- refusé (sans CASCADE) si un autre objet y a été créé entre-temps : à examiner à la main

DO $$
BEGIN
  IF to_regclass('core.cycles') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS cycles_poser_sur_site ON core.cycles;
  END IF;
  IF to_regclass('core.sites') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS sites_geometrie ON core.sites;
    ALTER TABLE core.sites DROP CONSTRAINT IF EXISTS sites_geometrie_coherente;
    DROP INDEX IF EXISTS core.idx_sites_geometrie;
    ALTER TABLE core.sites
      DROP COLUMN IF EXISTS geometrie,
      DROP COLUMN IF EXISTS source_geometrie,
      DROP COLUMN IF EXISTS surface_mesuree_ha,
      DROP COLUMN IF EXISTS geometrie_maj_le;
  END IF;
END $$;

DROP TABLE IF EXISTS core.cycle_sites;
DROP FUNCTION IF EXISTS core.poser_cycle_sur_site_activite();
DROP FUNCTION IF EXISTS core.voit_cycle(UUID);
DROP FUNCTION IF EXISTS core.contour_site(UUID);
DROP FUNCTION IF EXISTS core.definir_contour_site(UUID, JSONB, TEXT);
DROP FUNCTION IF EXISTS core.preparer_geometrie_site();

COMMIT;
