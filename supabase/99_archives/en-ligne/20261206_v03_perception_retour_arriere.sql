-- Retour arrière de la perception (20261206110000).
-- DONNÉES PERDUES : appareils et leurs jetons, règles, alertes, rendements par site, atlas partagé, demandes de calcul,
-- fiches des images (les fichiers du stockage « terrain » restent : les vider à la main si besoin), grandeurs de référence.
-- Les observations déjà enregistrées (terrain.observations) restent.
-- À jouer AVANT le retour arrière de la géographie (20261206_v03_geographie_terrain_retour_arriere.sql). Rejouable.
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL THEN
    DROP POLICY IF EXISTS "terrain : l'équipe lit" ON storage.objects;
    DROP POLICY IF EXISTS "terrain : l'équipe dépose" ON storage.objects;
    DROP POLICY IF EXISTS "terrain : le gérant supprime" ON storage.objects;
  END IF;
END $$;
-- Le compartiment « terrain » reste (il peut contenir des fichiers) ; le retirer à la main une fois vidé.

DROP FUNCTION IF EXISTS terrain.appareils_muets();
DROP TABLE IF EXISTS terrain.imageries;
DROP FUNCTION IF EXISTS terrain.entreprise_du_chemin(TEXT);
DROP TABLE IF EXISTS terrain.demandes_calcul;
DROP TABLE IF EXISTS ref.atlas_rendement;
DROP TABLE IF EXISTS terrain.rendements_site;
DROP TABLE IF EXISTS terrain.alertes;
DROP TABLE IF EXISTS terrain.regles;
DROP FUNCTION IF EXISTS terrain.enregistrer_observations(UUID, JSONB);
DROP FUNCTION IF EXISTS terrain.ingerer_mesures(TEXT, JSONB, NUMERIC);
DROP FUNCTION IF EXISTS terrain.creer_jeton_appareil(UUID);
DROP TABLE IF EXISTS terrain.jetons_appareils;
DROP TABLE IF EXISTS terrain.appareils;
DROP FUNCTION IF EXISTS terrain.verifier_appareil();
DROP TABLE IF EXISTS ref.grandeurs;

COMMIT;
