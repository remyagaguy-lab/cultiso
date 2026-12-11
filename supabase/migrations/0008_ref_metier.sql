-- Cultiso, schéma socle v1 : 0008, le référentiel métier.
-- Repris de : ref_*, cultiplan_referentiel, zae, aquacrop (anciennes migrations, voir supabase/99_archives/).

-- Les anciennes tables datent leur mise à jour dans updated_at.
CREATE FUNCTION socle.toucher_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ===== 20261126140000_cultiplan_referentiel.sql =====
CREATE TABLE ref.speculations (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  secteur TEXT NOT NULL CHECK (secteur IN ('vegetal', 'animal', 'halieutique', 'transformation', 'services', 'negoce')),
  sous_secteur TEXT,
  unite_echelle TEXT NOT NULL CHECK (length(unite_echelle) BETWEEN 1 AND 30),
  duree_cycle_jours INTEGER CHECK (duree_cycle_jours > 0),
  cycles_par_an NUMERIC NOT NULL DEFAULT 1 CHECK (cycles_par_an > 0),
  zones TEXT[] NOT NULL DEFAULT '{}',
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (statut <> 'validee' OR (source IS NOT NULL AND valide_le IS NOT NULL))
);

-- 2. Modèles de charges, pour 1 unité d'échelle de la spéculation.
CREATE TABLE ref.modeles_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  type_charge TEXT NOT NULL CHECK (type_charge IN
    ('intrants', 'main_oeuvre', 'energie', 'infrastructures', 'sanitaire', 'logistique', 'frais_financiers')),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 120),
  unite TEXT NOT NULL CHECK (length(unite) BETWEEN 1 AND 30),
  quantite NUMERIC NOT NULL CHECK (quantite >= 0),
  prix_reference NUMERIC NOT NULL CHECK (prix_reference >= 0),
  produit_prix TEXT,
  frequence NUMERIC NOT NULL DEFAULT 1 CHECK (frequence >= 0),
  base TEXT NOT NULL DEFAULT 'cycle' CHECK (base IN ('cycle', 'an')),
  nature TEXT NOT NULL CHECK (nature IN ('fixe', 'variable')),
  classe TEXT NOT NULL CHECK (classe IN ('investissement', 'exploitation')),
  duree_vie_ans NUMERIC CHECK (duree_vie_ans > 0),
  mois_decaissement INTEGER[] CHECK (mois_decaissement IS NULL OR (mois_decaissement <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12] AND cardinality(mois_decaissement) > 0)),
  ordre INTEGER NOT NULL DEFAULT 0,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (classe <> 'investissement' OR duree_vie_ans IS NOT NULL)
);
CREATE INDEX idx_modeles_charges_speculation ON ref.modeles_charges(speculation_code);

-- 3. Modèles de revenus, pour 1 unité d'échelle, en trois scénarios.
CREATE TABLE ref.modeles_revenus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  type_revenu TEXT NOT NULL CHECK (type_revenu IN ('principal', 'coproduit', 'sous_produit', 'service')),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 120),
  unite TEXT NOT NULL CHECK (length(unite) BETWEEN 1 AND 30),
  quantite_pessimiste NUMERIC NOT NULL CHECK (quantite_pessimiste >= 0),
  quantite_realiste NUMERIC NOT NULL CHECK (quantite_realiste >= 0),
  quantite_optimiste NUMERIC NOT NULL CHECK (quantite_optimiste >= 0),
  pertes NUMERIC NOT NULL DEFAULT 0 CHECK (pertes >= 0 AND pertes <= 1),
  prix_reference NUMERIC NOT NULL CHECK (prix_reference >= 0),
  produit_prix TEXT,
  base TEXT NOT NULL DEFAULT 'cycle' CHECK (base IN ('cycle', 'an')),
  mois_vente INTEGER[] CHECK (mois_vente IS NULL OR (mois_vente <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12] AND cardinality(mois_vente) > 0)),
  ordre INTEGER NOT NULL DEFAULT 0,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (quantite_pessimiste <= quantite_realiste AND quantite_realiste <= quantite_optimiste)
);
CREATE INDEX idx_modeles_revenus_speculation ON ref.modeles_revenus(speculation_code);

-- 4. Questions de terrain (posées une à la fois par Cultisia), avec leurs réponses possibles.
CREATE TABLE ref.questions_terrain (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_]+$'),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 200),
  sous_titre TEXT,
  -- Tableau de { "valeur": "motopompe", "libelle": "Motopompe" }.
  reponses JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(reponses) = 'array'),
  -- Secteurs concernés ; vide = tous.
  secteurs TEXT[] NOT NULL DEFAULT '{}',
  ordre INTEGER NOT NULL DEFAULT 0,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Règles d'ajustement : si la réponse à une question vaut X, alors un effet sur le budget.
CREATE TABLE ref.regles_ajustement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cle_question TEXT NOT NULL REFERENCES ref.questions_terrain(cle) ON UPDATE CASCADE ON DELETE CASCADE,
  valeur TEXT NOT NULL,
  -- Limite la règle à une spéculation ; toutes si vide.
  speculation_code TEXT REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  effet TEXT NOT NULL CHECK (effet IN ('multiplier', 'ajouter_ligne')),
  cible_sens TEXT CHECK (cible_sens IN ('charge', 'revenu')),
  cible_type TEXT,
  cible_modele_id UUID,
  coefficient NUMERIC CHECK (coefficient > 0),
  -- Ligne de charge ajoutée, pour 1 unité d'échelle (mêmes champs qu'un modèle de charge).
  ligne JSONB CHECK (ligne IS NULL OR jsonb_typeof(ligne) = 'object'),
  description TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effet <> 'multiplier' OR (cible_sens IS NOT NULL AND coefficient IS NOT NULL)),
  CHECK (effet <> 'ajouter_ligne' OR ligne IS NOT NULL)
);
CREATE INDEX idx_regles_question ON ref.regles_ajustement(cle_question);

-- 6. Mise à jour automatique de updated_at.
CREATE TRIGGER update_speculations_modtime BEFORE UPDATE ON ref.speculations
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_modeles_charges_modtime BEFORE UPDATE ON ref.modeles_charges
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_modeles_revenus_modtime BEFORE UPDATE ON ref.modeles_revenus
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_questions_terrain_modtime BEFORE UPDATE ON ref.questions_terrain
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_regles_ajustement_modtime BEFORE UPDATE ON ref.regles_ajustement
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

-- 7. Droits : lecture seule pour les utilisateurs, données validées seulement pour les visiteurs.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['speculations', 'modeles_charges', 'modeles_revenus', 'questions_terrain', 'regles_ajustement'] LOOP
    EXECUTE format('ALTER TABLE ref.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.%I FOR SELECT TO authenticated USING (true)', t);
    EXECUTE format('CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.%I FOR SELECT TO anon USING (statut = %L)', t, 'validee');
    EXECUTE format('GRANT SELECT ON ref.%I TO anon, authenticated', t);
    EXECUTE format('GRANT ALL ON ref.%I TO service_role', t);
  END LOOP;
END $$;



-- ===== 20261127120000_ref_regles_financeurs.sql =====
CREATE TABLE ref.regles_financeurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisme TEXT NOT NULL CHECK (length(organisme) BETWEEN 2 AND 80),
  produit TEXT NOT NULL CHECK (produit ~ '^[a-z0-9_]+$'),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 160),
  pays TEXT CHECK (pays IS NULL OR pays ~ '^[A-Z]{2}$'),
  -- Part minimale de l'apport dans le coût du projet (0,2 = 20 %).
  apport_minimum NUMERIC CHECK (apport_minimum >= 0 AND apport_minimum <= 1),
  -- Durée maximale du financement, en mois. Comprend le différé si duree_inclut_differe vaut vrai (lecture prudente).
  duree_max_mois INTEGER CHECK (duree_max_mois > 0),
  duree_inclut_differe BOOLEAN NOT NULL DEFAULT true,
  differe_max_mois INTEGER CHECK (differe_max_mois >= 0),
  -- Taux annuel indicatif (0,24 = 24 %). Indicatif : le taux réel est fixé par le financeur.
  taux_indicatif NUMERIC CHECK (taux_indicatif >= 0 AND taux_indicatif <= 1),
  -- Tableau de { "nom": "...", "description": "..." }.
  taxes JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(taxes) = 'array'),
  pieces_exigees TEXT[] NOT NULL DEFAULT '{}',
  format_dossier TEXT,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisme, produit),
  CHECK (differe_max_mois IS NULL OR duree_max_mois IS NULL OR differe_max_mois <= duree_max_mois),
  CHECK (statut <> 'validee' OR (source IS NOT NULL AND valide_le IS NOT NULL))
);

CREATE TRIGGER update_regles_financeurs_modtime BEFORE UPDATE ON ref.regles_financeurs
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.regles_financeurs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.regles_financeurs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.regles_financeurs FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.regles_financeurs TO anon, authenticated;
GRANT ALL ON ref.regles_financeurs TO service_role;


-- ===== 20261127150000_ref_entretien_cadrage.sql =====
CREATE TABLE ref.entretien_temps (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_]+$'),
  ordre INTEGER NOT NULL,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 2 AND 120),
  intro TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Les sept dimensions de faisabilité, avec leurs règles de lecture (feu et phrase).
-- regles : tableau de { "si": condition, "feu": "vert|orange|rouge", "phrase": "..." }.
CREATE TABLE ref.entretien_dimensions (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_]+$'),
  ordre INTEGER NOT NULL,
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 120),
  phrase_sans_alerte TEXT NOT NULL,
  regles JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(regles) = 'array'),
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Les questions. Soit une question propre à l'entretien (libellé, type, champ rempli),
-- soit le placement d'une question de terrain existante (question_terrain) : son libellé et ses réponses
-- restent dans ref.questions_terrain, la réponse va dans le contexte terrain.
CREATE TABLE ref.entretien_questions (
  cle TEXT PRIMARY KEY CHECK (cle ~ '^[a-z0-9_]+$'),
  temps TEXT NOT NULL REFERENCES ref.entretien_temps(cle) ON UPDATE CASCADE,
  ordre INTEGER NOT NULL,
  question_terrain TEXT REFERENCES ref.questions_terrain(cle) ON UPDATE CASCADE ON DELETE CASCADE,
  libelle TEXT CHECK (libelle IS NULL OR length(libelle) BETWEEN 2 AND 300),
  aide TEXT,
  type TEXT CHECK (type IN ('choix', 'choix_multiple', 'nombre', 'montant', 'oui_non', 'texte', 'liste')),
  unite TEXT,
  -- Tableau de { "valeur": "...", "libelle": "..." }.
  reponses JSONB CHECK (reponses IS NULL OR jsonb_typeof(reponses) = 'array'),
  -- { "cible": "profil|contexte|existant|credits", "champ": "...", "aussi": {...} } : où va la réponse.
  remplit JSONB CHECK (remplit IS NULL OR jsonb_typeof(remplit) = 'object'),
  -- Condition d'affichage ; vide = toujours posée.
  condition JSONB CHECK (condition IS NULL OR jsonb_typeof(condition) = 'object'),
  dimension TEXT REFERENCES ref.entretien_dimensions(cle) ON UPDATE CASCADE ON DELETE SET NULL,
  essentielle BOOLEAN NOT NULL DEFAULT false,
  -- Courte description pour les phrases de manque : « il te manque encore : ta source d'eau ».
  court TEXT NOT NULL CHECK (length(court) BETWEEN 2 AND 120),
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (question_terrain IS NOT NULL OR (libelle IS NOT NULL AND type IS NOT NULL AND remplit IS NOT NULL))
);
CREATE INDEX idx_entretien_questions_temps ON ref.entretien_questions(temps, ordre);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['entretien_temps', 'entretien_dimensions', 'entretien_questions'] LOOP
    EXECUTE format('CREATE TRIGGER update_%1$s_modtime BEFORE UPDATE ON ref.%1$I FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at()', t);
    EXECUTE format('ALTER TABLE ref.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.%I FOR SELECT TO authenticated USING (true)', t);
    EXECUTE format('CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.%I FOR SELECT TO anon USING (statut = ''validee'')', t);
    EXECUTE format('GRANT SELECT ON ref.%I TO anon, authenticated', t);
    EXECUTE format('GRANT ALL ON ref.%I TO service_role', t);
  END LOOP;
END $$;


-- ===== 20261127160000_ref_bornes_rendement.sql =====
CREATE TABLE ref.bornes_rendement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modele_revenu_id UUID NOT NULL UNIQUE REFERENCES ref.modeles_revenus(id) ON UPDATE CASCADE ON DELETE CASCADE,
  -- Pour 1 unité d'échelle, même unité et même période que le modèle de revenu.
  min_par_unite NUMERIC CHECK (min_par_unite >= 0),
  typique_par_unite NUMERIC CHECK (typique_par_unite >= 0),
  max_par_unite NUMERIC CHECK (max_par_unite >= 0),
  -- Document et page d'où viennent les bornes ; date du document, ou de sa lecture si elle est inconnue.
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (min_par_unite IS NOT NULL OR max_par_unite IS NOT NULL),
  CHECK (min_par_unite IS NULL OR max_par_unite IS NULL OR min_par_unite <= max_par_unite),
  CHECK (typique_par_unite IS NULL OR min_par_unite IS NULL OR typique_par_unite >= min_par_unite),
  CHECK (typique_par_unite IS NULL OR max_par_unite IS NULL OR typique_par_unite <= max_par_unite),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);

CREATE TRIGGER update_bornes_rendement_modtime BEFORE UPDATE ON ref.bornes_rendement
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.bornes_rendement ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.bornes_rendement FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.bornes_rendement FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.bornes_rendement TO anon, authenticated;
GRANT ALL ON ref.bornes_rendement TO service_role;


INSERT INTO ref.speculations (code, nom, secteur, sous_secteur, unite_echelle, duree_cycle_jours, cycles_par_an) VALUES
  ('oignon', 'Oignon', 'vegetal', 'maraichage', 'ha', 120, 1),
  ('poulet_chair', 'Poulet de chair', 'animal', 'aviculture', 'sujet', 45, 4),
  ('poule_pondeuse', 'Poules pondeuses', 'animal', 'aviculture', 'poule', 365, 1)
ON CONFLICT (code) DO NOTHING;

-- ===== 20261127180000_ref_courbes_age.sql =====
CREATE TABLE ref.courbes_age (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  -- Une variante = une source et une conduite (souche, pays). Plusieurs variantes peuvent exister pour une spéculation.
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  grandeur TEXT NOT NULL CHECK (grandeur IN ('mortalite', 'consommation', 'production', 'poids')),
  -- Âge du sujet en mois révolus : 1 = premier mois de vie.
  age_mois INTEGER NOT NULL CHECK (age_mois >= 1),
  valeur NUMERIC NOT NULL CHECK (valeur >= 0),
  unite TEXT NOT NULL CHECK (length(unite) >= 1),
  -- Document, page ou feuille d'où vient la valeur ; date du document, ou de sa lecture si elle est inconnue.
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (speculation_code, variante, grandeur, age_mois),
  CHECK (grandeur <> 'mortalite' OR valeur <= 1),
  CHECK (grandeur <> 'production' OR valeur <= 1),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE INDEX idx_courbes_age_speculation ON ref.courbes_age(speculation_code, variante);

CREATE TABLE ref.parametres_elevage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  code TEXT NOT NULL CHECK (code IN (
    'duree_cycle_mois',                -- durée d'une bande, de la mise en place à la réforme ou à la vente
    'duree_phase_improductive_mois',   -- mois d'élevage avant le début de la production
    'duree_production_mois',           -- mois de production avant la réforme
    'age_reforme_mois',                -- âge auquel la bande est réformée et vendue
    'jours_par_mois',                  -- convention de calcul du modèle source (jours comptés par mois)
    'poids_vente_kg',
    'consommation_moyenne_g_sujet_jour'
  )),
  valeur NUMERIC NOT NULL CHECK (valeur > 0),
  unite TEXT NOT NULL CHECK (length(unite) >= 1),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (speculation_code, variante, code),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE INDEX idx_parametres_elevage_speculation ON ref.parametres_elevage(speculation_code, variante);

CREATE TRIGGER update_courbes_age_modtime BEFORE UPDATE ON ref.courbes_age
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_parametres_elevage_modtime BEFORE UPDATE ON ref.parametres_elevage
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.courbes_age ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.parametres_elevage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.courbes_age FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.courbes_age FOR SELECT TO anon USING (statut = 'validee');
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.parametres_elevage FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.parametres_elevage FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.courbes_age, ref.parametres_elevage TO anon, authenticated;
GRANT ALL ON ref.courbes_age, ref.parametres_elevage TO service_role;

-- ---------------------------------------------------------------------------------------------
-- Données de départ : uniquement ce que les documents du lot donnent noir sur blanc. Tout est brouillon_ia.
-- Date de la source : date de lecture (27/11/2026), les dates de parution des documents n'étant pas connues.
-- ---------------------------------------------------------------------------------------------

-- Poule pondeuse, variante « burkina_doc00686 » : modèle de simulation d'une bande (Excel, Burkina Faso),
-- feuille « Parametre », première bande (1 000 poussins), mois d'âge 1 à 19 (ligne 22 : numéro du mois).
INSERT INTO ref.courbes_age (speculation_code, variante, grandeur, age_mois, valeur, unite, source, date_source, notes)
SELECT 'poule_pondeuse', 'burkina_doc00686', 'mortalite', t.age, t.v, 'part de l''effectif en début de mois',
  'DOC-00686 (modèle de simulation technico-économique d''une bande de pondeuses, Excel, Burkina Faso), feuille « Parametre », ligne 24 (mortalité de la première bande) : 4 % le 1er mois, 1 % les 2e et 3e, 0,2 % ensuite. Brouillon IA : à faire valider par un expert togolais.',
  DATE '2026-11-27',
  'Pourcentage appliqué à l''effectif présent en début du mois (convention du modèle source). Modèle burkinabè non daté, à confirmer pour le Togo.'
FROM unnest(ARRAY[0.04, 0.01, 0.01, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002, 0.002]) WITH ORDINALITY AS t(v, age);

INSERT INTO ref.courbes_age (speculation_code, variante, grandeur, age_mois, valeur, unite, source, date_source, notes)
SELECT 'poule_pondeuse', 'burkina_doc00686', 'consommation', t.age, t.v, 'g par sujet et par jour',
  'DOC-00686 (modèle de simulation technico-économique d''une bande de pondeuses, Excel, Burkina Faso), feuille « Parametre », ligne 26 (aliments de la première bande) : 20, 40, 60, 65, 80, 85 puis 100 g par sujet et par jour. Brouillon IA : à faire valider par un expert togolais.',
  DATE '2026-11-27',
  'Du 7e au 19e mois, la valeur de 100 g est reprise du 7e mois par le modèle source (cellules égales à la précédente). Modèle burkinabè non daté, à confirmer pour le Togo.'
FROM unnest(ARRAY[20, 40, 60, 65, 80, 85, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]) WITH ORDINALITY AS t(v, age);

INSERT INTO ref.courbes_age (speculation_code, variante, grandeur, age_mois, valeur, unite, source, date_source, notes)
SELECT 'poule_pondeuse', 'burkina_doc00686', 'production', t.age, t.v, 'œuf par poule et par jour (part)',
  'DOC-00686 (modèle de simulation technico-économique d''une bande de pondeuses, Excel, Burkina Faso), feuille « Parametre », ligne 28 (taux de ponte de la première bande) : nul jusqu''au 5e mois, puis 40, 75, 80, 75, 75, 75, 75, 73, 73, 70, 65, 70, 65, 65 % du 6e au 19e mois. Brouillon IA : à faire valider par un expert togolais.',
  DATE '2026-11-27',
  'Valeurs saisies à la main dans le modèle source (elles écrasent une formule par paliers 20 / 60 / 65 %). Le taux compte les œufs pondus par poule présente en début de mois. Modèle burkinabè non daté, à confirmer pour le Togo.'
FROM unnest(ARRAY[0, 0, 0, 0, 0, 0.40, 0.75, 0.80, 0.75, 0.75, 0.75, 0.75, 0.73, 0.73, 0.70, 0.65, 0.70, 0.65, 0.65]) WITH ORDINALITY AS t(v, age);

INSERT INTO ref.parametres_elevage (speculation_code, variante, code, valeur, unite, source, date_source, notes) VALUES
  ('poule_pondeuse', 'burkina_doc00686', 'jours_par_mois', 30, 'jours',
   'DOC-00686 (modèle de simulation d''une bande de pondeuses, Burkina Faso), feuille « Parametre », ligne 27 : consommation mensuelle = effectif × g par jour × 30 / 1 000. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Convention de comptage du modèle source : 30 jours par mois, pour la consommation et la ponte.'),
  ('poule_pondeuse', 'burkina_doc00686', 'age_reforme_mois', 19, 'mois',
   'DOC-00686 (modèle de simulation d''une bande de pondeuses, Burkina Faso), feuilles « Parametre » (mois 1 à 19) et « Feuil2 » (ligne « Vente de poulets » au 19e mois : effectif × prix de la poule). Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Horizon de 19 mois du modèle source, pas une norme d''élevage : le document malien DOC-00136 retient 18 mois (variante mali_doc00136).'),
  ('poule_pondeuse', 'burkina_doc00686', 'duree_phase_improductive_mois', 5, 'mois',
   'DOC-00686 (modèle de simulation d''une bande de pondeuses, Burkina Faso), feuille « Parametre », ligne 28 : taux de ponte nul jusqu''au 5e mois, première ponte au 6e mois. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Déduit de la courbe de ponte de la même variante (cinq mois sans œuf).'),
  ('poule_pondeuse', 'mali_doc00136', 'duree_cycle_mois', 18, 'mois',
   'DOC-00136 (profil d''investissement, complexe avicole intégré, Koulikoro, Mali, 2014), p. 3 : « le cycle d''exploitation de poules pondeuses dure 18 mois ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Document malien de 2014 qui contient des erreurs de chiffres ailleurs (voir l''analyse de la base de ressources) : la durée du cycle est reprise, pas ses montants.'),
  ('poule_pondeuse', 'mali_doc00136', 'duree_phase_improductive_mois', 6, 'mois',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : poulailler de pondeuses constitué « au bout de 6 mois d''engraissement ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Le document dit « engraissement » pour la phase d''élevage avant la ponte.'),
  ('poule_pondeuse', 'mali_doc00136', 'duree_production_mois', 12, 'mois',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : « 12 mois de ponte avant d''être mises en réforme ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', NULL),
  ('poulet_chair', 'mali_doc00136', 'duree_cycle_mois', 2, 'mois',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : « le cycle d''exploitation de poulets de chair dure deux (2) mois ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Le référentiel de départ retient 45 jours pour le poulet de chair : écart à faire arbitrer par un expert.'),
  ('poulet_chair', 'mali_doc00136', 'poids_vente_kg', 1.8, 'kg',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : poids moyen de 1,80 kg au bout de deux mois. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', NULL),
  ('poulet_chair', 'mali_doc00136', 'consommation_moyenne_g_sujet_jour', 81.67, 'g par sujet et par jour',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : ration journalière « établie à une moyenne de 81,67 grammes d''aliment volaille » par sujet. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Moyenne sur le cycle, pas une courbe par âge : elle ne peut pas alimenter la consommation mois par mois.');

INSERT INTO ref.courbes_age (speculation_code, variante, grandeur, age_mois, valeur, unite, source, date_source, notes) VALUES
  ('poulet_chair', 'mali_doc00136', 'poids', 2, 1.8, 'kg',
   'DOC-00136 (profil d''investissement, Koulikoro, Mali, 2014), p. 3 : poids moyen de 1,80 kg au bout de deux mois. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Un seul point de la courbe de poids : le poids aux autres âges est inconnu.');


-- ===== 20261127190000_ref_baremes_credit_campagne.sql =====
CREATE TABLE ref.baremes_credit_campagne (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  -- Organisme et produit du financeur (comme ref.regles_financeurs) ; vide : barème général.
  organisme TEXT CHECK (organisme IS NULL OR length(organisme) BETWEEN 2 AND 80),
  produit TEXT CHECK (produit IS NULL OR produit ~ '^[a-z0-9_]+$'),
  -- Plafond en FCFA pour 1 unité d'échelle de la spéculation (ref.speculations.unite_echelle).
  plafond_par_unite NUMERIC NOT NULL CHECK (plafond_par_unite >= 0),
  duree_max_mois INTEGER CHECK (duree_max_mois > 0),
  taux_indicatif NUMERIC CHECK (taux_indicatif >= 0 AND taux_indicatif <= 1),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE UNIQUE INDEX idx_baremes_campagne_unique ON ref.baremes_credit_campagne (speculation_code, COALESCE(organisme, ''), COALESCE(produit, ''));

CREATE TRIGGER update_baremes_credit_campagne_modtime BEFORE UPDATE ON ref.baremes_credit_campagne
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.baremes_credit_campagne ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.baremes_credit_campagne FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.baremes_credit_campagne FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.baremes_credit_campagne TO anon, authenticated;
GRANT ALL ON ref.baremes_credit_campagne TO service_role;


-- ===== 20261127191000_ref_circuits_commercialisation.sql =====
CREATE TABLE ref.circuits_commercialisation (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 2 AND 80),
  description TEXT,
  contractuel BOOLEAN NOT NULL DEFAULT false,
  ordre INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL CHECK (length(source) >= 5),
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);

CREATE TRIGGER update_circuits_commercialisation_modtime BEFORE UPDATE ON ref.circuits_commercialisation
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.circuits_commercialisation ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.circuits_commercialisation FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.circuits_commercialisation FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.circuits_commercialisation TO anon, authenticated;
GRANT ALL ON ref.circuits_commercialisation TO service_role;

-- Les six circuits demandés par le chantier R3 (ANALYSE-BASE-RESSOURCES §4.1 ; DOC-00163 p. 16-23, 87 ; DOC-00009 p. 28 ; DOC-00106 p. 32-35).
INSERT INTO ref.circuits_commercialisation (code, libelle, description, contractuel, ordre, source) VALUES
  ('bord_champ', 'Vente au bord du champ', 'Un acheteur vient chercher la récolte sur la parcelle.', false, 1, 'ANALYSE-BASE-RESSOURCES §4.1, R3 (liste des circuits)'),
  ('marche_local', 'Marché local', 'Vente directe aux consommateurs ou aux revendeurs du marché.', false, 2, 'ANALYSE-BASE-RESSOURCES §4.1, R3 (liste des circuits)'),
  ('grossiste', 'Grossiste', 'Vente à un commerçant qui revend en gros.', false, 3, 'ANALYSE-BASE-RESSOURCES §4.1, R3 (liste des circuits)'),
  ('transformateur', 'Transformateur', 'Vente à une unité qui transforme la récolte (huile, farine, conserve).', false, 4, 'ANALYSE-BASE-RESSOURCES §4.1, R3 (liste des circuits)'),
  ('export', 'Export', 'Vente à un exportateur ou directement à l''étranger.', false, 5, 'ANALYSE-BASE-RESSOURCES §4.1, R3 (liste des circuits)'),
  ('contrat', 'Contrat avec un acheteur', 'Prix et volume fixés d''avance avec un acheteur, souvent avec des services intégrés déduits du paiement.', true, 6, 'ANALYSE-BASE-RESSOURCES §4.1, R3 ; DOC-00163 p. 16-23, 87')
ON CONFLICT (code) DO NOTHING;


-- ===== 20261127200000_ref_itineraires_calendaires.sql =====
CREATE TABLE ref.fiche_technique (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  -- Une variante = une source et une conduite (zone, variété). Plusieurs variantes peuvent exister pour une spéculation.
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  code TEXT NOT NULL CHECK (code IN (
    'densite',               -- peuplement (pieds, plants ou sujets par unité d'échelle)
    'eau_apport',            -- apport d'eau par phase, en mm par jour (phase et système renseignés)
    'eau_total',             -- apport d'eau total du cycle par système, en m3 par unité d'échelle
    'fumure_fond',           -- fumure de fond (intrant renseigné, dose par unité d'échelle)
    'fumure_couverture',     -- fumure de couverture datée (intrant et jour renseignés)
    'perte_apres_recolte',   -- part de la récolte perdue après la récolte (0,3 = 30 %)
    'duree_conservation',    -- durée de conservation, en mois
    'delai_repiquage',       -- jours entre le semis et le repiquage
    'delai_recolte'          -- jours entre le repère (repiquage ou semis) et la récolte
  )),
  -- Phase de culture (mois_1, mois_2...), système d'irrigation (surface, aspersion, goutte_a_goutte), intrant : selon le code.
  phase TEXT,
  systeme TEXT,
  intrant TEXT,
  valeur_min NUMERIC NOT NULL CHECK (valeur_min >= 0),
  -- Valeur haute quand la source donne une fourchette ; vide quand la valeur est unique.
  valeur_max NUMERIC CHECK (valeur_max IS NULL OR valeur_max >= valeur_min),
  unite TEXT NOT NULL CHECK (length(unite) >= 1),
  -- Pour une opération datée : repère (semis, repiquage) et nombre de jours après ce repère.
  repere TEXT CHECK (repere IS NULL OR repere IN ('semis', 'repiquage')),
  jours_apres_repere INTEGER CHECK (jours_apres_repere IS NULL OR jours_apres_repere >= 0),
  -- Document, page ou feuille d'où vient la valeur ; date du document, ou de sa lecture si elle est inconnue.
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (code <> 'perte_apres_recolte' OR (valeur_min <= 1 AND (valeur_max IS NULL OR valeur_max <= 1))),
  CHECK (code <> 'eau_apport' OR (phase IS NOT NULL AND systeme IS NOT NULL)),
  CHECK (code <> 'eau_total' OR systeme IS NOT NULL),
  CHECK (code NOT IN ('fumure_fond', 'fumure_couverture') OR intrant IS NOT NULL),
  CHECK (code <> 'fumure_couverture' OR (repere IS NOT NULL AND jours_apres_repere IS NOT NULL)),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE UNIQUE INDEX uq_fiche_technique ON ref.fiche_technique
  (speculation_code, variante, code, COALESCE(phase, ''), COALESCE(systeme, ''), COALESCE(intrant, ''), COALESCE(jours_apres_repere, -1));
CREATE INDEX idx_fiche_technique_speculation ON ref.fiche_technique(speculation_code, variante);

CREATE TABLE ref.itineraire_mensuel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  -- Mois du cycle : 1 = mois du démarrage de l'atelier.
  mois_cycle INTEGER NOT NULL CHECK (mois_cycle BETWEEN 1 AND 120),
  grandeur TEXT NOT NULL CHECK (grandeur IN (
    'part_couts',          -- part (0 à 1) des coûts du cycle décaissée ce mois-là ; la somme sur le cycle doit valoir 1
    'heures_par_unite',    -- heures de travail par unité d'échelle ce mois-là
    'part_recolte'         -- part (0 à 1) de la récolte du cycle vendue ce mois-là ; la somme sur le cycle doit valoir 1
  )),
  -- Pour part_couts : type de charge visé (intrants, main_oeuvre...) ; vide = toutes les charges d'exploitation.
  type_charge TEXT CHECK (type_charge IS NULL OR type_charge IN
    ('intrants', 'main_oeuvre', 'energie', 'infrastructures', 'sanitaire', 'logistique', 'frais_financiers')),
  valeur NUMERIC NOT NULL CHECK (valeur >= 0),
  unite TEXT NOT NULL CHECK (length(unite) >= 1),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (grandeur NOT IN ('part_couts', 'part_recolte') OR valeur <= 1),
  CHECK (grandeur = 'part_couts' OR type_charge IS NULL),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE UNIQUE INDEX uq_itineraire_mensuel ON ref.itineraire_mensuel
  (speculation_code, variante, grandeur, COALESCE(type_charge, ''), mois_cycle);
CREATE INDEX idx_itineraire_mensuel_speculation ON ref.itineraire_mensuel(speculation_code, variante);

CREATE TRIGGER update_fiche_technique_modtime BEFORE UPDATE ON ref.fiche_technique
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_itineraire_mensuel_modtime BEFORE UPDATE ON ref.itineraire_mensuel
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.fiche_technique ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.itineraire_mensuel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.fiche_technique FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.fiche_technique FOR SELECT TO anon USING (statut = 'validee');
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.itineraire_mensuel FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.itineraire_mensuel FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.fiche_technique, ref.itineraire_mensuel TO anon, authenticated;
GRANT ALL ON ref.fiche_technique, ref.itineraire_mensuel TO service_role;

-- ---------------------------------------------------------------------------------------------
-- Données de départ : uniquement ce que le document donne noir sur blanc. Tout est brouillon_ia.
-- Source : plan d'affaires CIRC (Sénégal, DOC-00015), fiche technique de l'oignon (source citée : CGERV, Niayes), p. 15-21.
-- Document SÉNÉGALAIS : à confirmer pour le Togo (ITRA, ICAT). Date de la source : date de lecture (27/11/2026), la date de parution
-- du document n'étant pas connue.
-- AUCUNE ligne dans ref.itineraire_mensuel : le lot ne donne aucune part de coûts, d'heures ni de récolte par mois de cycle.
-- Le profil mensuel reste vide (le moteur garde mois_decaissement et mois_vente) tant qu'un expert ne l'a pas fourni.
-- ---------------------------------------------------------------------------------------------

INSERT INTO ref.fiche_technique (speculation_code, variante, code, phase, systeme, intrant, valeur_min, valeur_max, unite, repere, jours_apres_repere, source, date_source, notes) VALUES
  ('oignon', 'senegal_doc00015', 'densite', NULL, NULL, NULL, 66600, NULL, 'pieds par ha', NULL, NULL,
   'DOC-00015 (plan d''affaires d''une exploitation maraîchère, CIRC, Sénégal), fiche technique de l''oignon, repiquage et densité : 10 à 20 cm entre les lignes et entre les plants, « peuplement : 66 600 pieds par ha ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Document sénégalais (zone des Niayes et vallée du fleuve). À confirmer pour le Togo.'),
  ('oignon', 'senegal_doc00015', 'delai_repiquage', NULL, NULL, NULL, 45, 50, 'jours', 'semis', NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, repiquage : « repiquage entre 45 et 50 jours après semis ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Pour le semis en pépinière. À confirmer pour le Togo.'),
  ('oignon', 'senegal_doc00015', 'delai_recolte', NULL, NULL, NULL, 90, 105, 'jours', 'repiquage', NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, récolte : « récolter entre 90 et 105 jours après le repiquage » ; arrêter l''irrigation 10 à 15 jours avant. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Cumulé au repiquage (45 à 50 jours après semis), la récolte tombe 135 à 155 jours après le semis, au-delà des 120 jours de duree_cycle_jours de ref.speculations pour l''oignon : écart à faire trancher par un expert.'),
  ('oignon', 'senegal_doc00015', 'duree_conservation', NULL, NULL, NULL, 4, 8, 'mois', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, conservation : « durée de conservation : 4 à 8 mois selon les variétés (5 à 6 mois en conservation artisanale) ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Local sec, aéré, couches superposées. À confirmer pour le Togo.'),
  -- Apport d'eau par phase (mm par jour), 3 systèmes d'irrigation.
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_1', 'surface', NULL, 6, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_2', 'surface', NULL, 9, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_3', 'surface', NULL, 11, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_1', 'aspersion', NULL, 4.5, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_2', 'aspersion', NULL, 6.5, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_3', 'aspersion', NULL, 8.5, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_1', 'goutte_a_goutte', NULL, 3, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_2', 'goutte_a_goutte', NULL, 4, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_apport', 'mois_3', 'goutte_a_goutte', NULL, 5, NULL, 'mm par jour', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'eau_total', NULL, 'surface', NULL, 7830, NULL, 'm3 par ha', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation : apport total, irrigation de surface. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27',
   'Le document écrit « 7,830 » (séparateur de milliers) : lu comme 7 830 m3 par ha.'),
  ('oignon', 'senegal_doc00015', 'eau_total', NULL, 'aspersion', NULL, 5850, NULL, 'm3 par ha', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation : apport total, aspersion. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27',
   'Le document écrit « 5,850 » : lu comme 5 850 m3 par ha.'),
  ('oignon', 'senegal_doc00015', 'eau_total', NULL, 'goutte_a_goutte', NULL, 3600, NULL, 'm3 par ha', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, tableau irrigation et fertilisation : apport total, goutte-à-goutte. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27',
   'Le document écrit « 3,600 » : lu comme 3 600 m3 par ha.');

-- Fumure de fond (kg par ha ; la matière organique est en tonnes par ha).
INSERT INTO ref.fiche_technique (speculation_code, variante, code, intrant, valeur_min, valeur_max, unite, source, date_source, notes) VALUES
  ('oignon', 'senegal_doc00015', 'fumure_fond', 'matiere_organique_decomposee', 20, 30, 't par ha',
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fertilisation, fumure de fond : 20 à 30 t/ha de matière organique décomposée. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_fond', 'phosphogypse', 500, NULL, 'kg par ha',
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fertilisation, fumure de fond : 500 kg/ha de phosphogypse. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_fond', 'npk_10_10_20', 300, NULL, 'kg par ha',
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fertilisation, fumure de fond : 300 kg/ha de 10-10-20. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL);

-- Fumure de couverture datée (jours après le repiquage).
INSERT INTO ref.fiche_technique (speculation_code, variante, code, intrant, valeur_min, unite, repere, jours_apres_repere, source, date_source, notes) VALUES
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'npk_10_10_20', 300, 'kg par ha', 'repiquage', 20,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 20 jours, 300 kg/ha de 10-10-20 et 50 kg/ha d''urée 46-0-0. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'uree_46_0_0', 50, 'kg par ha', 'repiquage', 20,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 20 jours, 300 kg/ha de 10-10-20 et 50 kg/ha d''urée 46-0-0. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'dap_18_46_0', 150, 'kg par ha', 'repiquage', 40,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 40 jours, 150 kg/ha de DAP 18-46-0 et 100 kg/ha de sulfate de potasse 0-0-48. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'sulfate_potasse_0_0_48', 100, 'kg par ha', 'repiquage', 40,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 40 jours, 150 kg/ha de DAP 18-46-0 et 100 kg/ha de sulfate de potasse 0-0-48. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'dap_18_46_0', 150, 'kg par ha', 'repiquage', 60,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 60 jours, 150 kg/ha de DAP 18-46-0 et 100 kg/ha de sulfate de potasse 0-0-48. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL),
  ('oignon', 'senegal_doc00015', 'fumure_couverture', 'sulfate_potasse_0_0_48', 100, 'kg par ha', 'repiquage', 60,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, fumure de couverture : repiquage + 60 jours, 150 kg/ha de DAP 18-46-0 et 100 kg/ha de sulfate de potasse 0-0-48. Brouillon IA : à faire valider par un expert togolais.', DATE '2026-11-27', NULL);


-- ===== 20261127210000_ref_profil_pluriannuel.sql =====
CREATE TABLE ref.profils_speculation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  -- annuelle : produit dès le premier cycle ; perenne : plantation avec période improductive ; cheptel : bête à constituer avant de produire.
  type_profil TEXT NOT NULL CHECK (type_profil IN ('annuelle', 'perenne', 'cheptel')),
  -- Mois avant la première production, quand la source le donne ; vide = inconnu.
  mois_improductifs NUMERIC CHECK (mois_improductifs IS NULL OR mois_improductifs >= 0),
  -- Années avant le plein régime, quand la source le donne ; vide = inconnu.
  annees_plein_regime INTEGER CHECK (annees_plein_regime IS NULL OR annees_plein_regime >= 1),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (speculation_code, variante),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE INDEX idx_profils_speculation_code ON ref.profils_speculation(speculation_code);

CREATE TABLE ref.profil_pluriannuel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speculation_code TEXT NOT NULL REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  -- Année du plan : 1 = première année.
  annee INTEGER NOT NULL CHECK (annee BETWEEN 1 AND 30),
  grandeur TEXT NOT NULL CHECK (grandeur IN (
    'coefficient_rendement',   -- part du rendement de plein régime obtenue cette année-là (0 = rien, 1 = plein régime)
    'taux_utilisation'         -- part de la capacité utilisée cette année-là (0 à 1)
  )),
  valeur NUMERIC NOT NULL CHECK (valeur >= 0),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (speculation_code, variante, grandeur, annee),
  CHECK (grandeur <> 'taux_utilisation' OR valeur <= 1),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE INDEX idx_profil_pluriannuel_speculation ON ref.profil_pluriannuel(speculation_code, variante);

CREATE TRIGGER update_profils_speculation_modtime BEFORE UPDATE ON ref.profils_speculation
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_profil_pluriannuel_modtime BEFORE UPDATE ON ref.profil_pluriannuel
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.profils_speculation ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.profil_pluriannuel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.profils_speculation FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.profils_speculation FOR SELECT TO anon USING (statut = 'validee');
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.profil_pluriannuel FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.profil_pluriannuel FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.profils_speculation, ref.profil_pluriannuel TO anon, authenticated;
GRANT ALL ON ref.profils_speculation, ref.profil_pluriannuel TO service_role;

-- ---------------------------------------------------------------------------------------------
-- Données de départ : uniquement ce que le lot donne noir sur blanc. Tout est brouillon_ia.
-- ---------------------------------------------------------------------------------------------

-- Poule pondeuse : un cheptel à constituer. DOC-00136 (complexe avicole intégré, Koulikoro, Mali, 2014), p. 3 : cycle de 18 mois dont
-- 6 de phase improductive ; DOC-00686 (modèle burkinabè) : 5 mois sans ponte. Seul le DOC-00136 est retenu ici (variante mali_doc00136),
-- comme dans ref.parametres_elevage.
INSERT INTO ref.profils_speculation (speculation_code, variante, type_profil, mois_improductifs, source, date_source, notes)
SELECT 'poule_pondeuse', 'mali_doc00136', 'cheptel', 6,
  'DOC-00136 (profil d''investissement, complexe avicole intégré, Koulikoro, Mali, 2014), p. 3 : cycle de la pondeuse de 18 mois, dont 6 de phase improductive. Brouillon IA : à faire valider par un expert togolais.',
  DATE '2026-11-27',
  'Le DOC-00686 (Burkina Faso) donne 5 mois sans ponte (variante burkina_doc00686 de ref.courbes_age) ; l''écart est à faire trancher par un expert. Aucun coefficient par année : le lot n''en donne pas.'
WHERE EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'poule_pondeuse');

-- Oignon : culture annuelle (cycle de 120 jours selon ref.speculations ; DOC-00015 : une récolte par cycle, jusqu'à 4 cultures possibles par an).
INSERT INTO ref.profils_speculation (speculation_code, variante, type_profil, source, date_source, notes)
SELECT 'oignon', 'senegal_doc00015', 'annuelle',
  'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de l''oignon, calendrier cultural : culture à cycle court (semis, repiquage, récolte dans la même saison). Brouillon IA : à faire valider par un expert togolais.',
  DATE '2026-11-27',
  'Aucune période improductive ni montée en production donnée par le document ; coefficient du débutant non chiffré dans le lot (DOC-00006 p. 23-24 le recommande sans valeur).'
WHERE EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'oignon');

-- Aucune ligne dans ref.profil_pluriannuel : le lot ne donne aucun coefficient de rendement ni taux d'utilisation par année
-- (DOC-00010 p. 22 et 137, DOC-00006 p. 23-24 en parlent sans chiffre). Les autres spéculations ne sont pas classées : le plan les
-- traite comme « profil non renseigné » (contrôle PERIODE_IMPRODUCTIVE en info), jamais comme annuelles par défaut.


-- ===== 20261127220000_ref_liens_seuils.sql =====
CREATE TABLE ref.lien_modele_intrant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modele_charge_id UUID NOT NULL REFERENCES ref.modeles_charges(id) ON UPDATE CASCADE ON DELETE CASCADE,
  -- Fiche technique visée : variante de la fiche, code (fumure_fond, fumure_couverture), intrant.
  variante TEXT NOT NULL CHECK (variante ~ '^[a-z0-9_]+$'),
  code_fiche TEXT NOT NULL CHECK (code_fiche IN ('fumure_fond', 'fumure_couverture')),
  intrant TEXT NOT NULL CHECK (length(intrant) >= 1),
  -- Unités : celle du modèle de charge, celle d'échelle de la spéculation, et celle de la valeur de la fiche (qui doit être « <modèle> par <échelle> »).
  unite_modele TEXT NOT NULL CHECK (length(unite_modele) >= 1 AND lower(unite_modele) <> 'forfait'),
  unite_echelle TEXT NOT NULL CHECK (length(unite_echelle) >= 1),
  unite_fiche TEXT NOT NULL CHECK (length(unite_fiche) >= 1),
  CHECK (lower(unite_fiche) = lower(unite_modele) || ' par ' || lower(unite_echelle)),
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (modele_charge_id, variante, code_fiche, intrant),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE INDEX idx_lien_modele_intrant_modele ON ref.lien_modele_intrant(modele_charge_id);

CREATE TABLE ref.seuils_controles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL CHECK (code IN ('ecart_intrants', 'ecart_masse_salariale', 'concentration_max')),
  -- Taux décimal (0,2 = 20 %). Aucune valeur par défaut : une ligne sans valeur sourcée n'a pas de raison d'exister.
  valeur NUMERIC NOT NULL CHECK (valeur > 0 AND valeur <= 1),
  -- Périmètre du seuil : pays (code ISO) ou NULL pour tous ; une spéculation ou toutes.
  pays TEXT CHECK (pays IS NULL OR pays ~ '^[A-Z]{2}$'),
  speculation_code TEXT REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (length(source) >= 5),
  date_source DATE NOT NULL,
  notes TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'a_valider', 'validee')),
  valide_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  valide_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (statut <> 'validee' OR valide_le IS NOT NULL)
);
CREATE UNIQUE INDEX uq_seuils_controles ON ref.seuils_controles (code, COALESCE(pays, ''), COALESCE(speculation_code, ''));

CREATE TRIGGER update_lien_modele_intrant_modtime BEFORE UPDATE ON ref.lien_modele_intrant
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();
CREATE TRIGGER update_seuils_controles_modtime BEFORE UPDATE ON ref.seuils_controles
  FOR EACH ROW EXECUTE PROCEDURE socle.toucher_updated_at();

ALTER TABLE ref.lien_modele_intrant ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.seuils_controles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.lien_modele_intrant FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.lien_modele_intrant FOR SELECT TO anon USING (statut = 'validee');
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.seuils_controles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.seuils_controles FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.lien_modele_intrant, ref.seuils_controles TO anon, authenticated;
GRANT ALL ON ref.lien_modele_intrant, ref.seuils_controles TO service_role;


-- ===== 20261127230000_ref_pomme_de_terre.sql =====
INSERT INTO ref.speculations (code, nom, secteur, sous_secteur, unite_echelle, cycles_par_an, source)
VALUES ('pomme_de_terre', 'Pomme de terre', 'vegetal', 'maraichage', 'hectare', 1,
  'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, p. 18-21 : culture de la saison fraîche, une récolte par saison (février à juin). Une seule culture par an retenue faute d''autre indication. Brouillon IA : à faire valider par un expert togolais.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO ref.fiche_technique (speculation_code, variante, code, intrant, valeur_min, valeur_max, unite, repere, jours_apres_repere, source, date_source, notes)
SELECT * FROM (VALUES
  ('pomme_de_terre', 'senegal_doc00015', 'delai_recolte', NULL, 90::numeric, 110::numeric, 'jours', 'semis', NULL::integer,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, récolte : « en février-mars, 90 à 110 jours après plantation » ; arrêter l''arrosage une quinzaine de jours avant. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Jours après la plantation des tubercules (le repère « semis » est le seul repère de départ possible pour une plantation de tubercules). À confirmer pour le Togo.'),
  ('pomme_de_terre', 'senegal_doc00015', 'perte_apres_recolte', NULL, 0.3, 0.5, 'part de la récolte', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, conservation : « le taux de perte est estimé à 30 % mais peut atteindre 50 % si les conditions de conservation ne sont pas très bonnes ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Pertes pendant la conservation sous abri frais, ventilé et obscur (1 à 3 mois).'),
  ('pomme_de_terre', 'senegal_doc00015', 'duree_conservation', NULL, 1, 3, 'mois', NULL, NULL,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, conservation : « dans les conditions locales, les tubercules se conservent 1 à 3 mois au moins (voire un peu plus) sous abris frais, ventilés et obscurs ». Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', NULL)
) AS v(speculation_code, variante, code, intrant, valeur_min, valeur_max, unite, repere, jours_apres_repere, source, date_source, notes)
WHERE EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'pomme_de_terre');

-- Fumure de fond : le document donne les doses pour 100 m2 ; elles sont ramenées à l'hectare (x 100) et la dose d'origine est dite dans la source.
INSERT INTO ref.fiche_technique (speculation_code, variante, code, intrant, valeur_min, valeur_max, unite, source, date_source, notes)
SELECT * FROM (VALUES
  ('pomme_de_terre', 'senegal_doc00015', 'fumure_fond', 'matiere_organique_decomposee', 15::numeric, 20::numeric, 't par ha',
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, plantation, fumure de fond : « pour 100 m2 de culture, 150 à 200 kg de matières organiques bien décomposées », soit 15 à 20 t par ha. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Conversion de 100 m2 à l''hectare (x 100) faite à la saisie.'),
  ('pomme_de_terre', 'senegal_doc00015', 'fumure_fond', 'npk_10_10_20', 250, NULL, 'kg par ha',
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, plantation, fumure de fond : « pour 100 m2 de culture, 2,5 kg d''engrais minéral (10.10.20) », soit 250 kg par ha. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Conversion de 100 m2 à l''hectare (x 100) faite à la saisie.')
) AS v(speculation_code, variante, code, intrant, valeur_min, valeur_max, unite, source, date_source, notes)
WHERE EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'pomme_de_terre');

-- Fumure d'entretien datée : « 2,5 kg de 10.10.20 pour 100 m2, à deux reprises, 2 et 5 semaines après la plantation » (soit 14 et 35 jours).
INSERT INTO ref.fiche_technique (speculation_code, variante, code, intrant, valeur_min, unite, repere, jours_apres_repere, source, date_source, notes)
SELECT * FROM (VALUES
  ('pomme_de_terre', 'senegal_doc00015', 'fumure_couverture', 'npk_10_10_20', 250::numeric, 'kg par ha', 'semis', 14,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, entretien, fumure d''entretien : 2,5 kg de 10.10.20 pour 100 m2 (250 kg par ha) juste avant le buttage, à 2 semaines après la plantation. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Deux semaines converties en 14 jours ; repère « semis » = la plantation. Conversion de 100 m2 à l''hectare (x 100) faite à la saisie.'),
  ('pomme_de_terre', 'senegal_doc00015', 'fumure_couverture', 'npk_10_10_20', 250, 'kg par ha', 'semis', 35,
   'DOC-00015 (plan d''affaires CIRC, Sénégal), fiche technique de la pomme de terre, entretien, fumure d''entretien : 2,5 kg de 10.10.20 pour 100 m2 (250 kg par ha) juste avant le buttage, à 5 semaines après la plantation. Brouillon IA : à faire valider par un expert togolais.',
   DATE '2026-11-27', 'Cinq semaines converties en 35 jours ; repère « semis » = la plantation. Conversion de 100 m2 à l''hectare (x 100) faite à la saisie.')
) AS v(speculation_code, variante, code, intrant, valeur_min, unite, repere, jours_apres_repere, source, date_source, notes)
WHERE EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'pomme_de_terre');


-- ===== 20260926120000_zae_togo.sql =====
-- Create Table for Agro-Ecological Zones (Togo)
CREATE TABLE IF NOT EXISTS ref.cultiplan_zae_togo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_id TEXT UNIQUE NOT NULL, -- e.g., 'ZONE_1', 'ZONE_2'
    name TEXT NOT NULL, -- e.g., 'Région des Savanes'
    description TEXT,
    rainfall_min_mm INTEGER,
    rainfall_max_mm INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- RLS Policies
ALTER TABLE ref.cultiplan_zae_togo ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to zae_togo"
    ON ref.cultiplan_zae_togo FOR SELECT
    USING (true);

-- Insert Data for the 5 zones of Togo
INSERT INTO ref.cultiplan_zae_togo (zone_id, name, description, rainfall_min_mm, rainfall_max_mm)
VALUES 
    ('ZONE_1', 'Zone I (Savanes)', 'Nord du Togo, plaines. Climat soudanais.', 900, 1100),
    ('ZONE_2', 'Zone II (Kara)', 'Région septentrionale, massifs montagneux.', 1200, 1300),
    ('ZONE_3', 'Zone III (Centrale)', 'Plaine centrale, climat de transition.', 1200, 1500),
    ('ZONE_4', 'Zone IV (Plateaux)', 'Sud-ouest, montagnes et forêts, zone café-cacao.', 1400, 1600),
    ('ZONE_5', 'Zone V (Maritime)', 'Sud du pays, côte et basse plaine.', 800, 1200)
ON CONFLICT (zone_id) DO UPDATE SET 
    name = EXCLUDED.name, 
    description = EXCLUDED.description, 
    rainfall_min_mm = EXCLUDED.rainfall_min_mm, 
    rainfall_max_mm = EXCLUDED.rainfall_max_mm;


-- ===== 20260926_aquacrop_data.sql =====
-- ==========================================
-- TABLES CREATION
-- ==========================================

CREATE TABLE IF NOT EXISTS ref.cultiplan_crops (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    base_temperature_c NUMERIC,
    upper_temperature_c NUMERIC,
    reference_harvest_index_pct NUMERIC,
    water_productivity_normalized NUMERIC
);

CREATE TABLE IF NOT EXISTS ref.cultiplan_soils (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    curve_number NUMERIC,
    saturation_vol_pct NUMERIC,
    field_capacity_vol_pct NUMERIC,
    wilting_point_vol_pct NUMERIC,
    ksat_mm_day NUMERIC
);

-- ==========================================
-- INSERT CROPS
-- ==========================================

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('alfalfagdd', 'Artemis variety - Alfalfa', 5.0, 30.0, 100.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('barley', 'Crop Barley file for Dejen (Tigray, Ethiopia)', 0.0, 15.0, 33.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('barleygdd', 'Crop Barley file for Dejen (Tigray, Ethiopia)', 0.0, 15.0, 33.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('cassava', 'Default Cassava, Calendar (Columbia, Nigeria, Togo)', 10.0, 30.0, 60.0, 17.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('cotton', 'Default Cotton, Calendar (Cordoba, 15Apr86)', 12.0, 35.0, 35.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('cottongdd', 'Default Cotton, GDD (Cordoba, 15Apr86)', 12.0, 35.0, 35.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('drybean', 'Dry Bean: Kc(Trx) = 1.05; HI effect very strong', 9.0, 30.0, 40.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('drybeangdd', 'Dry Bean GDD: Kc(Trx) = 1.05; HI effect very strong', 9.0, 30.0, 40.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('maize', 'Default Maize, Calendar (Davis, 1Jun96)', 8.0, 30.0, 48.0, 33.7)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('maizegdd', 'Default Maize, GDD (Davis, 1Jun96)', 8.0, 30.0, 48.0, 33.7)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('paddyrice', 'Default Paddy Rice, Calendar (LosBanos, 15Jan04)', 8.0, 30.0, 43.0, 19.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('paddyricegdd', 'Default Paddy Rice, GDD (LosBanos, 15Jan04)', 8.0, 30.0, 43.0, 19.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('potato', 'Default Potato, Calendar (Lima, 17May95)', 2.0, 26.0, 75.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('potatogdd', 'Default Potato, GDD (Lima, 17May95)', 2.0, 26.0, 75.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('quinoa', 'Default Quinoa, Calendar (Bolivia, 15Oct)', 2.0, 30.0, 50.0, 10.5)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sorghum', 'Bushland Texas 1991 Sorghum 25 June 1991', 8.0, 30.0, 45.0, 33.7)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sorghumgdd', 'Bushland Texas 1993 Sorghum 27 May 1993', 8.0, 30.0, 45.0, 33.7)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('soybean', 'Default Soybean, Calendar (Patancheru, 25Jun96)', 5.0, 30.0, 40.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('soybeangdd', 'Default Soybean, GDD (Patancheru, 25Jun96)', 5.0, 30.0, 40.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sugarbeet', 'Default Sugar Beet, Calendar (Foggia, 22Mar00)', 5.0, 30.0, 70.0, 17.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sugarbeetgdd', 'Default Sugar Beet, GDD (Foggia, 22Mar00)', 5.0, 30.0, 70.0, 17.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sugarcane', 'as in Singels chpt', 9.0, 32.0, 35.0, 30.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sunflower', 'Default Sunflower, Calendar (Cordoba, 15Apr86)', 4.0, 30.0, 35.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('sunflowergdd', 'Default Sunflower, GDD (Cordoba, 15Apr86)', 4.0, 30.0, 35.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('tef', 'Dejen teff 2010', 10.0, 30.0, 27.0, 14.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('tomato', 'Default Tomato, Calendar (Cordoba, 1May86)', 7.0, 28.0, 63.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('tomatogdd', 'Default Tomato, GDD (Cordoba, 1May86)', 7.0, 28.0, 63.0, 18.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('wheat', 'Default Wheat, Calendar (Valenzano, 23Nov07)', 0.0, 26.0, 48.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

INSERT INTO ref.cultiplan_crops (slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct, water_productivity_normalized)
VALUES ('wheatgdd', 'Default Wheat, GDD (Valenzano, 23Nov07)', 0.0, 26.0, 48.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    base_temperature_c = EXCLUDED.base_temperature_c,
    upper_temperature_c = EXCLUDED.upper_temperature_c,
    reference_harvest_index_pct = EXCLUDED.reference_harvest_index_pct,
    water_productivity_normalized = EXCLUDED.water_productivity_normalized;

-- ==========================================
-- INSERT SOILS
-- ==========================================

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('clay', 'deep uniform ''heavy clay'' soil profile', 77.0, 55.0, 54.0, 39.0, 35.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('clayloam', 'deep uniform ''clay loam'' soil profile', 72.0, 50.0, 39.0, 23.0, 125.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('loam', 'deep uniform ''loamy'' soil profile', 61.0, 46.0, 31.0, 15.0, 500.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('loamysand', 'deep uniform ''loamy sand'' soil profile', 46.0, 38.0, 16.0, 8.0, 2200.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('paddy', 'paddy field (heavy clay)', 77.0, 54.0, 50.0, 32.0, 15.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('sand', 'deep uniform ''very sandy'' soil profile', 46.0, 36.0, 13.0, 6.0, 3000.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('sandyclay', 'deep uniform ''sandy clay'' soil profile', 77.0, 50.0, 39.0, 27.0, 35.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('sandyclayloam', 'deep uniform ''sandy clay loam'' soil profile', 72.0, 47.0, 32.0, 20.0, 225.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('sandyloam', 'deep uniform ''sandy loam'' soil profile', 46.0, 41.0, 22.0, 10.0, 1200.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('silt', 'deep uniform ''silt'' soil profile', 61.0, 43.0, 33.0, 9.0, 500.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('siltclayloam', 'deep uniform ''silty clay loam'' soil profile', 72.0, 52.0, 44.0, 23.0, 150.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('siltloam', 'deep uniform ''silty loam'' soil profile', 61.0, 46.0, 33.0, 13.0, 575.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('siltyclay', 'deep uniform ''silty clay'' soil profile', 72.0, 54.0, 50.0, 32.0, 100.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

INSERT INTO ref.cultiplan_soils (slug, name, curve_number, saturation_vol_pct, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day)
VALUES ('yoloclayloam6', 'Davis soil, ClayL layers FC inc. to 33% WP dec. to 13.8%, ready E=8 mm,3 m depth', 60.0, 51.0, 33.0, 13.8, 100.0)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    curve_number = EXCLUDED.curve_number,
    saturation_vol_pct = EXCLUDED.saturation_vol_pct,
    field_capacity_vol_pct = EXCLUDED.field_capacity_vol_pct,
    wilting_point_vol_pct = EXCLUDED.wilting_point_vol_pct,
    ksat_mm_day = EXCLUDED.ksat_mm_day;

-- Lecture publique du référentiel agronomique (cultures, sols, zones) : Cultisia l'interroge avec le jeton de l'utilisateur.
-- Sans ces droits, le schéma `ref` refuse la lecture (« permission denied ») ; seule la clé de service écrit.
ALTER TABLE ref.cultiplan_crops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cultures lisibles par tous" ON ref.cultiplan_crops FOR SELECT USING (true);
ALTER TABLE ref.cultiplan_soils ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sols lisibles par tous" ON ref.cultiplan_soils FOR SELECT USING (true);
GRANT SELECT ON ref.cultiplan_zae_togo, ref.cultiplan_crops, ref.cultiplan_soils TO anon, authenticated;
GRANT ALL ON ref.cultiplan_zae_togo, ref.cultiplan_crops, ref.cultiplan_soils TO service_role;


-- ===== Grandeurs et atlas de rendement (perception) =====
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

-- ===== Liens avec le socle =====
ALTER TABLE exploitation.activites ADD CONSTRAINT activite_speculation_fk
  FOREIGN KEY (speculation_code) REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE plan.activites ADD CONSTRAINT activite_simulee_speculation_fk
  FOREIGN KEY (speculation_code) REFERENCES ref.speculations(code) ON UPDATE CASCADE ON DELETE RESTRICT;
