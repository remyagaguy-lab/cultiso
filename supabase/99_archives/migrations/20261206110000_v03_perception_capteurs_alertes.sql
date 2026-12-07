-- Perception : grandeurs de référence, appareils et capteurs, règles « Quand -> Alors », alertes, rendements par lieu,
-- demandes de calcul, images (drone et satellite) et stockage des fichiers de terrain.
-- Suppose la migration 20261206100000 (géographie des sites, terrain.observations, terrain.fiches_site).
-- Retour arrière : supabase/en-ligne/20261206_v03_perception_retour_arriere.sql (à jouer AVANT celui de la géographie).
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $$
BEGIN
  IF to_regclass('terrain.observations') IS NULL THEN
    RAISE EXCEPTION 'Migration 20261206100000 (géographie et terrain) absente : la jouer d''abord.';
  END IF;
END $$;

-- 1. Grandeurs mesurées : nom simple, unité et bornes plausibles (une valeur hors bornes est rejetée, jamais corrigée).
CREATE TABLE IF NOT EXISTS ref.grandeurs (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{1,59}$'),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 120),
  unite TEXT NOT NULL CHECK (length(unite) BETWEEN 0 AND 20),
  famille TEXT NOT NULL CHECK (famille IN ('meteo', 'sol', 'vegetation', 'eau', 'elevage', 'batiment', 'rendement')),
  min_plausible NUMERIC,
  max_plausible NUMERIC,
  explication TEXT CHECK (explication IS NULL OR length(explication) <= 400),
  CHECK (min_plausible IS NULL OR max_plausible IS NULL OR min_plausible < max_plausible)
);
ALTER TABLE ref.grandeurs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Grandeurs lisibles par tous" ON ref.grandeurs;
CREATE POLICY "Grandeurs lisibles par tous" ON ref.grandeurs FOR SELECT USING (true);
REVOKE ALL ON ref.grandeurs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON ref.grandeurs TO anon, authenticated;
GRANT ALL ON ref.grandeurs TO service_role;

INSERT INTO ref.grandeurs (code, libelle, unite, famille, min_plausible, max_plausible, explication) VALUES
  ('pluie_mm', 'Pluie', 'mm', 'meteo', 0, 500, 'Hauteur d''eau tombée sur la période.'),
  ('pluie_24h_mm', 'Pluie des dernières 24 heures', 'mm', 'meteo', 0, 500, NULL),
  ('pluie_prevue_mm', 'Pluie prévue', 'mm', 'meteo', 0, 500, 'Prévision, pas une mesure.'),
  ('temperature_c', 'Température de l''air', '°C', 'meteo', -10, 60, NULL),
  ('temperature_min_c', 'Température minimale', '°C', 'meteo', -10, 50, NULL),
  ('temperature_max_c', 'Température maximale', '°C', 'meteo', -5, 60, NULL),
  ('humidite_relative_pct', 'Humidité de l''air', '%', 'meteo', 0, 100, NULL),
  ('vent_ms', 'Vent', 'm/s', 'meteo', 0, 80, NULL),
  ('rayonnement_mj', 'Ensoleillement', 'MJ/m²/j', 'meteo', 0, 45, 'Énergie du soleil reçue dans la journée.'),
  ('eto_mm', 'Évaporation de référence', 'mm/j', 'meteo', 0, 20, 'Eau qu''une culture de référence perd par jour : base du calcul d''arrosage.'),
  ('humidite_sol_pct', 'Humidité du sol', '%', 'sol', 0, 100, NULL),
  ('temperature_sol_c', 'Température du sol', '°C', 'sol', -5, 70, NULL),
  ('conductivite_sol_dsm', 'Salinité du sol', 'dS/m', 'sol', 0, 50, 'Au-delà de 4, la plupart des cultures souffrent.'),
  ('ph_eau', 'Acidité du sol (pH)', '', 'sol', 2, 11, 'Sous 5,5 le sol est acide ; au-dessus de 7,5 il est calcaire.'),
  ('carbone_organique_gkg', 'Matière organique (carbone)', 'g/kg', 'sol', 0, 600, NULL),
  ('azote_total_gkg', 'Azote total', 'g/kg', 'sol', 0, 50, NULL),
  ('phosphore_mgkg', 'Phosphore disponible', 'mg/kg', 'sol', 0, 2000, NULL),
  ('potassium_mgkg', 'Potassium disponible', 'mg/kg', 'sol', 0, 5000, NULL),
  ('argile_pct', 'Argile', '%', 'sol', 0, 100, NULL),
  ('sable_pct', 'Sable', '%', 'sol', 0, 100, NULL),
  ('limon_pct', 'Limon', '%', 'sol', 0, 100, NULL),
  ('ndvi', 'Vigueur de la végétation', '', 'vegetation', -1, 1, 'Indice vu par satellite : 0,2 sol nu, 0,5 culture qui pousse, 0,8 couvert dense.'),
  ('ndwi', 'Eau dans la végétation', '', 'vegetation', -1, 1, NULL),
  ('radar_vv_db', 'Radar (VV)', 'dB', 'vegetation', -40, 10, 'Vu à travers les nuages : suit la structure de la culture et l''humidité.'),
  ('radar_vh_db', 'Radar (VH)', 'dB', 'vegetation', -45, 5, NULL),
  ('temperature_eau_c', 'Température de l''eau', '°C', 'eau', 0, 45, NULL),
  ('oxygene_dissous_mgl', 'Oxygène dans l''eau', 'mg/L', 'eau', 0, 25, 'Sous 3 mg/L, les poissons sont en danger.'),
  ('ph_eau_bassin', 'pH de l''eau', '', 'eau', 2, 12, NULL),
  ('ammoniac_mgl', 'Ammoniac dans l''eau', 'mg/L', 'eau', 0, 20, NULL),
  ('niveau_eau_cm', 'Niveau d''eau', 'cm', 'eau', -500, 2000, NULL),
  ('ammoniac_air_ppm', 'Ammoniac dans le bâtiment', 'ppm', 'batiment', 0, 200, 'Au-dessus de 25 ppm, les animaux respirent mal.'),
  ('co2_ppm', 'CO₂ dans le bâtiment', 'ppm', 'batiment', 200, 10000, NULL),
  ('poids_moyen_g', 'Poids moyen des animaux', 'g', 'elevage', 0, 1000000, NULL),
  ('mortalite_nb', 'Animaux morts', 'têtes', 'elevage', 0, 100000, NULL),
  ('rendement_kg_ha', 'Rendement', 'kg/ha', 'rendement', 0, 200000, NULL)
ON CONFLICT (code) DO UPDATE SET libelle = EXCLUDED.libelle, unite = EXCLUDED.unite, famille = EXCLUDED.famille,
  min_plausible = EXCLUDED.min_plausible, max_plausible = EXCLUDED.max_plausible, explication = EXCLUDED.explication;

-- 2. Appareils : capteurs, stations, passerelles et drones posés sur un site.
CREATE TABLE terrain.appareils (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID NOT NULL,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  type TEXT NOT NULL CHECK (type IN ('capteur_sol', 'station_meteo', 'capteur_air', 'capteur_eau', 'passerelle', 'drone', 'autre')),
  protocole TEXT NOT NULL DEFAULT 'http' CHECK (protocole IN ('http', 'lorawan', 'mqtt', 'manuel')),
  identifiant_externe TEXT CHECK (identifiant_externe IS NULL OR length(identifiant_externe) BETWEEN 2 AND 80),
  grandeurs TEXT[] NOT NULL DEFAULT '{}',
  etat TEXT NOT NULL DEFAULT 'actif' CHECK (etat IN ('actif', 'en_panne', 'retire')),
  derniere_mesure_le TIMESTAMPTZ,
  batterie_pct NUMERIC CHECK (batterie_pct IS NULL OR batterie_pct BETWEEN 0 AND 100),
  silence_max_heures INTEGER NOT NULL DEFAULT 24 CHECK (silence_max_heures BETWEEN 1 AND 720),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  cree_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, entreprise_id),
  UNIQUE (entreprise_id, identifiant_externe),
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_appareils_site ON terrain.appareils(site_id);
ALTER TABLE terrain.appareils ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les appareils" ON terrain.appareils FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "Le gérant pose un appareil" ON terrain.appareils FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Le gérant règle un appareil" ON terrain.appareils FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Le gérant retire un appareil" ON terrain.appareils FOR DELETE USING (core.peut_gerer(entreprise_id));
REVOKE ALL ON terrain.appareils FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON terrain.appareils TO authenticated;
-- La date de dernière mesure et la batterie ne sont écrites que par l'ingestion.
GRANT UPDATE (site_id, nom, type, protocole, identifiant_externe, grandeurs, etat, silence_max_heures, note, updated_at)
  ON terrain.appareils TO authenticated;
GRANT ALL ON terrain.appareils TO service_role;

-- Les grandeurs déclarées par un appareil existent dans le référentiel.
CREATE OR REPLACE FUNCTION terrain.verifier_appareil()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, ref, terrain
AS $$
DECLARE inconnue TEXT;
BEGIN
  SELECT g INTO inconnue FROM unnest(NEW.grandeurs) g WHERE NOT EXISTS (SELECT 1 FROM ref.grandeurs r WHERE r.code = g) LIMIT 1;
  IF inconnue IS NOT NULL THEN
    RAISE EXCEPTION 'Grandeur inconnue pour cet appareil : %', inconnue USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION terrain.verifier_appareil() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER appareils_verifier BEFORE INSERT OR UPDATE ON terrain.appareils
  FOR EACH ROW EXECUTE PROCEDURE terrain.verifier_appareil();

-- 2.1 Jetons d'appareil : seule l'empreinte SHA-256 est gardée ; le jeton en clair n'est montré qu'une fois.
CREATE TABLE terrain.jetons_appareils (
  appareil_id UUID PRIMARY KEY REFERENCES terrain.appareils(id) ON DELETE CASCADE,
  empreinte TEXT NOT NULL UNIQUE CHECK (empreinte ~ '^[0-9a-f]{64}$'),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE terrain.jetons_appareils ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON terrain.jetons_appareils FROM PUBLIC, anon, authenticated;
GRANT ALL ON terrain.jetons_appareils TO service_role;

CREATE OR REPLACE FUNCTION terrain.creer_jeton_appareil(p_appareil UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, terrain
AS $$
DECLARE ent UUID; jeton TEXT;
BEGIN
  SELECT entreprise_id INTO ent FROM terrain.appareils WHERE id = p_appareil;
  IF ent IS NULL OR NOT core.peut_gerer(ent) THEN
    RAISE EXCEPTION 'Appareil introuvable ou réservé au propriétaire et au gérant.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  jeton := 'cap_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  INSERT INTO terrain.jetons_appareils (appareil_id, empreinte)
  VALUES (p_appareil, encode(sha256(convert_to(jeton, 'UTF8')), 'hex'))
  ON CONFLICT (appareil_id) DO UPDATE SET empreinte = EXCLUDED.empreinte, cree_le = now();
  RETURN jeton;
END;
$$;
REVOKE ALL ON FUNCTION terrain.creer_jeton_appareil(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION terrain.creer_jeton_appareil(UUID) TO authenticated, service_role;

-- 2.2 Ingestion des mesures d'un appareil (appelée par le serveur avec la clé de service, jamais par le navigateur).
-- Mesures : [{ "grandeur": "humidite_sol_pct", "valeur": 31.5, "observe_le": "2026-12-06T08:00:00Z" }, ...] (500 au plus).
CREATE OR REPLACE FUNCTION terrain.ingerer_mesures(p_jeton TEXT, p_mesures JSONB, p_batterie NUMERIC DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, ref, terrain
AS $$
DECLARE
  app terrain.appareils%ROWTYPE;
  m JSONB; g ref.grandeurs%ROWTYPE;
  v NUMERIC; quand TIMESTAMPTZ; src TEXT;
  inserees INT := 0; rejetees INT := 0; doublons INT := 0; n INT;
  derniere TIMESTAMPTZ;
BEGIN
  IF p_jeton IS NULL OR length(p_jeton) < 20 THEN
    RAISE EXCEPTION 'Jeton d''appareil manquant.' USING ERRCODE = 'invalid_authorization_specification';
  END IF;
  SELECT a.* INTO app FROM terrain.appareils a JOIN terrain.jetons_appareils j ON j.appareil_id = a.id
   WHERE j.empreinte = encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex');
  IF app.id IS NULL THEN
    RAISE EXCEPTION 'Jeton d''appareil inconnu.' USING ERRCODE = 'invalid_authorization_specification';
  END IF;
  IF app.etat = 'retire' THEN
    RAISE EXCEPTION 'Appareil retiré.' USING ERRCODE = 'invalid_authorization_specification';
  END IF;
  IF jsonb_typeof(p_mesures) <> 'array' OR jsonb_array_length(p_mesures) = 0 OR jsonb_array_length(p_mesures) > 500 THEN
    RAISE EXCEPTION 'Mesures attendues : une liste de 1 à 500 éléments.' USING ERRCODE = 'check_violation';
  END IF;
  src := CASE WHEN app.type = 'station_meteo' THEN 'station' ELSE 'capteur' END;

  FOR m IN SELECT * FROM jsonb_array_elements(p_mesures) LOOP
    SELECT * INTO g FROM ref.grandeurs WHERE code = m->>'grandeur';
    v := CASE WHEN jsonb_typeof(m->'valeur') = 'number' THEN (m->>'valeur')::numeric END;
    BEGIN
      quand := COALESCE((m->>'observe_le')::timestamptz, now());
    EXCEPTION WHEN others THEN quand := NULL;
    END;
    IF g.code IS NULL OR v IS NULL OR quand IS NULL OR quand > now() + interval '1 day' OR quand < now() - interval '400 days' THEN
      rejetees := rejetees + 1;
      CONTINUE;
    END IF;
    INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, unite, observe_le, source, source_ref,
                                      fiabilite, statut, saisi_par, donnees)
    VALUES (app.entreprise_id, app.site_id, g.code, v, NULLIF(g.unite, ''), quand, src, app.id::text, 0.8,
            CASE WHEN (g.min_plausible IS NOT NULL AND v < g.min_plausible) OR (g.max_plausible IS NOT NULL AND v > g.max_plausible)
                 THEN 'rejete' ELSE 'brut' END,
            NULL, jsonb_build_object('appareil', app.nom))
    ON CONFLICT (site_id, grandeur, source, source_ref, observe_le) WHERE source_ref IS NOT NULL DO NOTHING;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 THEN doublons := doublons + 1; ELSE inserees := inserees + 1; END IF;
    derniere := GREATEST(derniere, quand);
  END LOOP;

  UPDATE terrain.appareils
     SET derniere_mesure_le = GREATEST(derniere_mesure_le, derniere),
         batterie_pct = COALESCE(LEAST(GREATEST(p_batterie, 0), 100), batterie_pct),
         etat = CASE WHEN etat = 'en_panne' AND derniere IS NOT NULL THEN 'actif' ELSE etat END
   WHERE id = app.id;

  RETURN jsonb_build_object('appareil_id', app.id, 'entreprise_id', app.entreprise_id, 'site_id', app.site_id,
                            'inserees', inserees, 'rejetees', rejetees, 'doublons', doublons);
END;
$$;
REVOKE ALL ON FUNCTION terrain.ingerer_mesures(TEXT, JSONB, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION terrain.ingerer_mesures(TEXT, JSONB, NUMERIC) TO service_role;

-- 2.3 Enregistrement des observations des sources automatiques (satellite, radar, modèle, météo) par le service :
-- rejouable, la même mesure (site, grandeur, source, référence, date) est mise à jour au lieu d'être doublée.
CREATE OR REPLACE FUNCTION terrain.enregistrer_observations(p_site UUID, p_lignes JSONB)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, terrain
AS $$
DECLARE ent UUID; n INT;
BEGIN
  SELECT entreprise_id INTO ent FROM core.sites WHERE id = p_site;
  IF ent IS NULL THEN
    RAISE EXCEPTION 'Site introuvable.' USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF jsonb_typeof(p_lignes) <> 'array' OR jsonb_array_length(p_lignes) > 5000 THEN
    RAISE EXCEPTION 'Lignes attendues : une liste de 5000 éléments au plus.' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO terrain.observations (entreprise_id, site_id, grandeur, valeur, unite, observe_le, source, source_ref,
                                    fiabilite, statut, saisi_par, donnees)
  SELECT ent, p_site, l->>'grandeur', (l->>'valeur')::numeric, NULLIF(l->>'unite', ''), (l->>'observe_le')::timestamptz,
         l->>'source', l->>'source_ref', NULLIF(l->>'fiabilite', '')::numeric, 'valide', NULL,
         COALESCE(l->'donnees', '{}'::jsonb)
    FROM jsonb_array_elements(p_lignes) l
   WHERE l->>'source' IN ('satellite', 'station', 'modele', 'drone', 'import') AND l->>'source_ref' IS NOT NULL
  ON CONFLICT (site_id, grandeur, source, source_ref, observe_le) WHERE source_ref IS NOT NULL
  DO UPDATE SET valeur = EXCLUDED.valeur, fiabilite = EXCLUDED.fiabilite, donnees = EXCLUDED.donnees;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION terrain.enregistrer_observations(UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION terrain.enregistrer_observations(UUID, JSONB) TO service_role;

-- 3. Règles « Quand -> Alors » sur les mesures (évaluées par le moteur unique de src/domaines/regles).
CREATE TABLE terrain.regles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID,
  modele_code TEXT CHECK (modele_code IS NULL OR modele_code ~ '^[a-z][a-z0-9_]{1,59}$'),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 160),
  grandeur TEXT NOT NULL REFERENCES ref.grandeurs(code) ON UPDATE CASCADE,
  agregat TEXT NOT NULL DEFAULT 'derniere' CHECK (agregat IN ('derniere', 'moyenne', 'somme', 'min', 'max')),
  fenetre_heures INTEGER NOT NULL DEFAULT 24 CHECK (fenetre_heures BETWEEN 1 AND 2160),
  operateur TEXT NOT NULL CHECK (operateur IN ('<', '<=', '>', '>=')),
  seuil NUMERIC NOT NULL,
  gravite TEXT NOT NULL DEFAULT 'attention' CHECK (gravite IN ('info', 'attention', 'urgent')),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 5 AND 300),
  conseil TEXT CHECK (conseil IS NULL OR length(conseil) <= 500),
  active BOOLEAN NOT NULL DEFAULT true,
  cree_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id) REFERENCES core.entreprises(id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_regles_entreprise ON terrain.regles(entreprise_id) WHERE active;
ALTER TABLE terrain.regles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les règles" ON terrain.regles FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "Le gérant écrit les règles" ON terrain.regles FOR INSERT WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Le gérant modifie les règles" ON terrain.regles FOR UPDATE
  USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
CREATE POLICY "Le gérant supprime les règles" ON terrain.regles FOR DELETE USING (core.peut_gerer(entreprise_id));
REVOKE ALL ON terrain.regles FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON terrain.regles TO authenticated;
GRANT ALL ON terrain.regles TO service_role;

-- 4. Alertes : écrites par le service (règles, météo, satellite, appareil muet), traitées par l'équipe.
CREATE TABLE terrain.alertes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID,
  regle_id UUID REFERENCES terrain.regles(id) ON DELETE SET NULL,
  origine TEXT NOT NULL CHECK (origine IN ('regle', 'meteo', 'satellite', 'appareil', 'modele')),
  gravite TEXT NOT NULL CHECK (gravite IN ('info', 'attention', 'urgent')),
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 3 AND 160),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 3 AND 600),
  conseil TEXT CHECK (conseil IS NULL OR length(conseil) <= 600),
  grandeur TEXT,
  valeur NUMERIC,
  cle TEXT NOT NULL CHECK (length(cle) BETWEEN 3 AND 200),
  statut TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'vue', 'traitee', 'ignoree')),
  traitee_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  traitee_le TIMESTAMPTZ,
  donnees JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(donnees) = 'object'),
  declenchee_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id) REFERENCES core.entreprises(id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
-- Une même alerte (même clé) n'est ouverte qu'une fois tant qu'elle n'est pas traitée ou ignorée.
CREATE UNIQUE INDEX uq_alertes_ouvertes ON terrain.alertes(entreprise_id, cle) WHERE statut IN ('ouverte', 'vue');
CREATE INDEX idx_alertes_entreprise ON terrain.alertes(entreprise_id, declenchee_le DESC);
ALTER TABLE terrain.alertes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les alertes" ON terrain.alertes FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "L'équipe traite les alertes" ON terrain.alertes FOR UPDATE
  USING (core.est_equipe(entreprise_id))
  WITH CHECK (core.est_equipe(entreprise_id) AND (traitee_par IS NULL OR traitee_par = auth.uid()));
REVOKE ALL ON terrain.alertes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON terrain.alertes TO authenticated;
GRANT UPDATE (statut, traitee_par, traitee_le) ON terrain.alertes TO authenticated;
GRANT ALL ON terrain.alertes TO service_role;

-- 5. Rendements attendus d'un site (modèle de culture sur les années passées : 1 an sur 10, médiane, 9 ans sur 10).
CREATE TABLE terrain.rendements_site (
  site_id UUID NOT NULL,
  entreprise_id UUID NOT NULL,
  speculation_code TEXT NOT NULL CHECK (speculation_code ~ '^[a-z0-9_]+$'),
  mois_semis SMALLINT NOT NULL CHECK (mois_semis BETWEEN 1 AND 12),
  irrigue BOOLEAN NOT NULL DEFAULT false,
  p10_kg_ha NUMERIC NOT NULL CHECK (p10_kg_ha >= 0),
  p50_kg_ha NUMERIC NOT NULL CHECK (p50_kg_ha >= p10_kg_ha),
  p90_kg_ha NUMERIC NOT NULL CHECK (p90_kg_ha >= p50_kg_ha),
  annees JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(annees) = 'array'),
  modele TEXT NOT NULL CHECK (length(modele) BETWEEN 2 AND 60),
  version_calcul TEXT NOT NULL CHECK (length(version_calcul) BETWEEN 1 AND 40),
  sources JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sources) = 'array'),
  calcule_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (site_id, speculation_code, mois_semis, irrigue),
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_rendements_site_entreprise ON terrain.rendements_site(entreprise_id);
ALTER TABLE terrain.rendements_site ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe lit les rendements de ses sites" ON terrain.rendements_site FOR SELECT USING (core.est_equipe(entreprise_id));
REVOKE ALL ON terrain.rendements_site FROM PUBLIC, anon, authenticated;
GRANT SELECT ON terrain.rendements_site TO authenticated;
GRANT ALL ON terrain.rendements_site TO service_role;

-- 5.1 Atlas partagé et anonyme : cellule de 0,1 degré (environ 11 km), jamais un site ni une entreprise.
CREATE TABLE ref.atlas_rendement (
  cellule TEXT NOT NULL CHECK (cellule ~ '^-?[0-9]{1,2}\.[0-9]_-?[0-9]{1,3}\.[0-9]$'),
  speculation_code TEXT NOT NULL CHECK (speculation_code ~ '^[a-z0-9_]+$'),
  mois_semis SMALLINT NOT NULL CHECK (mois_semis BETWEEN 1 AND 12),
  classe_sol TEXT NOT NULL CHECK (length(classe_sol) BETWEEN 2 AND 40),
  irrigue BOOLEAN NOT NULL DEFAULT false,
  p10_kg_ha NUMERIC NOT NULL CHECK (p10_kg_ha >= 0),
  p50_kg_ha NUMERIC NOT NULL CHECK (p50_kg_ha >= p10_kg_ha),
  p90_kg_ha NUMERIC NOT NULL CHECK (p90_kg_ha >= p50_kg_ha),
  n_annees SMALLINT NOT NULL CHECK (n_annees BETWEEN 1 AND 100),
  modele TEXT NOT NULL,
  version_calcul TEXT NOT NULL,
  calcule_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (cellule, speculation_code, mois_semis, classe_sol, irrigue)
);
ALTER TABLE ref.atlas_rendement ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Atlas lisible par tous" ON ref.atlas_rendement FOR SELECT USING (true);
REVOKE ALL ON ref.atlas_rendement FROM PUBLIC, anon, authenticated;
GRANT SELECT ON ref.atlas_rendement TO anon, authenticated;
GRANT ALL ON ref.atlas_rendement TO service_role;

-- 6. Demandes de calcul (fiche, satellite, radar, rendement, contour, drone) : trace, file d'attente et limite d'usage.
CREATE TABLE terrain.demandes_calcul (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID,
  type TEXT NOT NULL CHECK (type IN ('fiche', 'satellite', 'radar', 'rendement', 'contour', 'drone', 'meteo')),
  statut TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'en_cours', 'terminee', 'echec')),
  parametres JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(parametres) = 'object'),
  resultat JSONB,
  erreur TEXT CHECK (erreur IS NULL OR length(erreur) <= 1000),
  demandee_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  terminee_le TIMESTAMPTZ,
  FOREIGN KEY (entreprise_id) REFERENCES core.entreprises(id) ON DELETE CASCADE,
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE
);
CREATE INDEX idx_demandes_calcul_file ON terrain.demandes_calcul(statut, created_at) WHERE statut IN ('en_attente', 'en_cours');
CREATE INDEX idx_demandes_calcul_entreprise ON terrain.demandes_calcul(entreprise_id, created_at DESC);
ALTER TABLE terrain.demandes_calcul ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit ses demandes" ON terrain.demandes_calcul FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "L'équipe demande un calcul" ON terrain.demandes_calcul FOR INSERT
  WITH CHECK (core.est_equipe(entreprise_id) AND statut = 'en_attente' AND demandee_par = auth.uid()
              AND resultat IS NULL AND erreur IS NULL AND terminee_le IS NULL);
REVOKE ALL ON terrain.demandes_calcul FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON terrain.demandes_calcul TO authenticated;
GRANT ALL ON terrain.demandes_calcul TO service_role;

-- 7. Images de terrain : orthophotos de drone et rendus satellite rangés dans le stockage « terrain ».
CREATE TABLE terrain.imageries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  site_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('drone_rgb', 'drone_multispectral', 'satellite_ndvi', 'satellite_couleur')),
  chemin TEXT NOT NULL CHECK (length(chemin) BETWEEN 3 AND 400),
  prise_le TIMESTAMPTZ NOT NULL,
  emprise extensions.geometry(Polygon, 4326),
  resolution_m NUMERIC CHECK (resolution_m IS NULL OR resolution_m > 0),
  indices JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(indices) = 'object'),
  source TEXT NOT NULL CHECK (length(source) BETWEEN 2 AND 120),
  cree_par UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (site_id, entreprise_id) REFERENCES core.sites(id, entreprise_id) ON DELETE CASCADE,
  CHECK (chemin LIKE entreprise_id::text || '/%')
);
CREATE INDEX idx_imageries_site ON terrain.imageries(site_id, prise_le DESC);
ALTER TABLE terrain.imageries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "L'équipe voit les images" ON terrain.imageries FOR SELECT USING (core.est_equipe(entreprise_id));
CREATE POLICY "Le gérant retire une image" ON terrain.imageries FOR DELETE USING (core.peut_gerer(entreprise_id));
REVOKE ALL ON terrain.imageries FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON terrain.imageries TO authenticated;
GRANT ALL ON terrain.imageries TO service_role;

-- 7.1 Stockage privé « terrain » : chemin <entreprise>/<site>/<fichier>, lisible par l'équipe, déposé par l'équipe.
CREATE OR REPLACE FUNCTION terrain.entreprise_du_chemin(p_chemin TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
BEGIN
  RETURN split_part(p_chemin, '/', 1)::uuid;
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$;
GRANT EXECUTE ON FUNCTION terrain.entreprise_du_chemin(TEXT) TO authenticated, service_role;

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit)
    VALUES ('terrain', 'terrain', false, 200 * 1024 * 1024)
    ON CONFLICT (id) DO NOTHING;

    DROP POLICY IF EXISTS "terrain : l'équipe lit" ON storage.objects;
    CREATE POLICY "terrain : l'équipe lit" ON storage.objects FOR SELECT TO authenticated
      USING (bucket_id = 'terrain' AND core.est_equipe(terrain.entreprise_du_chemin(name)));
    DROP POLICY IF EXISTS "terrain : l'équipe dépose" ON storage.objects;
    CREATE POLICY "terrain : l'équipe dépose" ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'terrain' AND core.est_equipe(terrain.entreprise_du_chemin(name)));
    DROP POLICY IF EXISTS "terrain : le gérant supprime" ON storage.objects;
    CREATE POLICY "terrain : le gérant supprime" ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'terrain' AND core.peut_gerer(terrain.entreprise_du_chemin(name)));
  END IF;
END $$;

-- 8. Appareils muets : liste pour le service (alerte « capteur silencieux »).
CREATE OR REPLACE FUNCTION terrain.appareils_muets()
RETURNS TABLE (appareil_id UUID, entreprise_id UUID, site_id UUID, nom TEXT, derniere_mesure_le TIMESTAMPTZ)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, terrain
AS $$
  SELECT id, entreprise_id, site_id, nom, derniere_mesure_le
    FROM terrain.appareils
   WHERE etat = 'actif' AND protocole <> 'manuel'
     AND COALESCE(derniere_mesure_le, created_at) < now() - make_interval(hours => silence_max_heures);
$$;
REVOKE ALL ON FUNCTION terrain.appareils_muets() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION terrain.appareils_muets() TO service_role;

COMMIT;
