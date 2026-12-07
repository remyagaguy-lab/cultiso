-- Cultiso, schéma socle v1 : 0002, les compléments neutres du référentiel.
-- Les tables métier existantes de « ref » (speculations, modeles_charges, modeles_revenus, itinéraires, courbes,
-- bornes, financeurs, entretien…) sont reprises telles quelles dans la consolidation (voir SCHEMA-SOCLE.md §3).
-- Ce fichier ajoute ce qui manquait pour le flux de matière et la traçabilité : pays, unités, sources, versions,
-- catalogue unique des produits, types d'opération, recettes (entrées -> sorties).
-- Zéro colonne métier : rien ici ne sait ce qu'est une tomate ; tout est donnée.

CREATE SCHEMA IF NOT EXISTS ref;
GRANT USAGE ON SCHEMA ref TO anon, authenticated, service_role;

-- 1. Pays : monnaie, langues ; aucun pays écrit dans le code.
CREATE TABLE ref.pays (
  code CHAR(2) PRIMARY KEY CHECK (code ~ '^[A-Z]{2}$'),
  nom TEXT NOT NULL,
  devise CHAR(3) NOT NULL,
  langues TEXT[] NOT NULL DEFAULT ARRAY['fr'],
  actif BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO ref.pays (code, nom, devise, langues, actif) VALUES ('TG', 'Togo', 'XOF', ARRAY['fr', 'ee', 'kbp'], true);

-- 2. Grandeurs et unités, avec conversion vers l'unité de base de la grandeur.
CREATE TABLE ref.unites (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  libelle TEXT NOT NULL,
  grandeur TEXT NOT NULL CHECK (grandeur ~ '^[a-z_]+$'),
  facteur_base NUMERIC NOT NULL DEFAULT 1 CHECK (facteur_base > 0),
  unite_base TEXT NOT NULL
);
INSERT INTO ref.unites (code, libelle, grandeur, facteur_base, unite_base) VALUES
  ('kg', 'kilogramme', 'masse', 1, 'kg'),
  ('t', 'tonne', 'masse', 1000, 'kg'),
  ('g', 'gramme', 'masse', 0.001, 'kg'),
  ('l', 'litre', 'volume', 1, 'l'),
  ('m3', 'mètre cube', 'volume', 1000, 'l'),
  ('ha', 'hectare', 'surface', 10000, 'm2'),
  ('m2', 'mètre carré', 'surface', 1, 'm2'),
  ('tete', 'tête', 'effectif', 1, 'tete'),
  ('unite', 'unité', 'effectif', 1, 'unite'),
  ('plateau_30', 'plateau de 30 œufs', 'effectif', 30, 'unite'),
  ('sac_50kg', 'sac de 50 kg', 'masse', 50, 'kg'),
  ('bol', 'bol', 'bol', 1, 'bol'),
  ('panier', 'panier', 'panier', 1, 'panier'),
  ('jour_homme', 'journée de travail', 'travail', 1, 'jour_homme'),
  ('heure', 'heure', 'duree', 1, 'heure'),
  ('xof', 'franc CFA', 'monnaie', 1, 'xof');

-- 3. Statut de validation commun (brouillon IA, à valider, validée), repris de la v0.3.
CREATE DOMAIN ref.statut_validation AS TEXT CHECK (VALUE IN ('brouillon_ia', 'a_valider', 'validee'));

-- 4. Registre des sources : licence et usage commercial vérifiés avant toute mise en production.
CREATE TABLE ref.sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL,
  url TEXT,
  licence TEXT,
  usage_commercial BOOLEAN,
  mention TEXT,
  note TEXT,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO ref.sources (code, nom, licence, usage_commercial, mention) VALUES
  ('saisie_utilisateur', 'Saisie de l''utilisateur', NULL, true, NULL),
  ('releve_cultiso', 'Relevé de prix validé par Cultiso', NULL, true, NULL),
  ('isdasoil', 'iSDAsoil', 'CC-BY 4.0', true, 'iSDAsoil'),
  ('soilgrids', 'SoilGrids (ISRIC)', 'CC-BY 4.0', true, 'ISRIC SoilGrids'),
  ('chirps', 'CHIRPS', 'domaine public', true, 'CHIRPS, Climate Hazards Center'),
  ('nasa_power', 'NASA POWER', 'domaine public', true, 'NASA POWER'),
  ('ecmwf_open', 'ECMWF Open Data', 'CC-BY 4.0', true, 'ECMWF');

-- 5. Versions publiées du référentiel : un plan garde la version avec laquelle il a été calculé.
CREATE TABLE ref.versions (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  publiee_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  note TEXT
);
INSERT INTO ref.versions (code, note) VALUES ('2026.12.0', 'Version de départ du socle v1');

-- 6. Catalogue unique des produits : intrants, produits, coproduits, emballages, services, équipements.
--    Partagé par le référentiel, les prix, la gestion (stocks, ventes) et le marché.
CREATE TABLE ref.produits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL,
  categorie TEXT NOT NULL CHECK (categorie IN ('intrant', 'produit_vegetal', 'produit_animal', 'produit_halieutique',
    'produit_transforme', 'coproduit', 'emballage', 'service', 'equipement', 'autre')),
  unite_defaut TEXT NOT NULL REFERENCES ref.unites(code),
  parent_id UUID REFERENCES ref.produits(id),
  speculation_code TEXT,
  agrovoc_uri TEXT,
  perissable BOOLEAN NOT NULL DEFAULT false,
  statut ref.statut_validation NOT NULL DEFAULT 'brouillon_ia',
  source_id UUID REFERENCES ref.sources(id),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_produits_categorie ON ref.produits (categorie);
CREATE TRIGGER horodater BEFORE UPDATE ON ref.produits FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- 7. Types d'opération du journal : ce qu'une saisie fait à la trésorerie et au stock.
CREATE TABLE ref.types_operation (
  code TEXT PRIMARY KEY CHECK (code ~ '^[a-z_]+$'),
  libelle TEXT NOT NULL,
  famille TEXT NOT NULL CHECK (famille IN ('argent', 'matiere', 'production', 'travail', 'observation')),
  sens_tresorerie SMALLINT NOT NULL DEFAULT 0 CHECK (sens_tresorerie IN (-1, 0, 1)),
  sens_stock SMALLINT NOT NULL DEFAULT 0 CHECK (sens_stock IN (-1, 0, 1)),
  types_activite TEXT[],
  ordre INT NOT NULL DEFAULT 0
);
INSERT INTO ref.types_operation (code, libelle, famille, sens_tresorerie, sens_stock, ordre) VALUES
  ('depense', 'Dépense', 'argent', -1, 0, 10),
  ('recette', 'Recette', 'argent', 1, 0, 20),
  ('achat', 'Achat avec entrée en stock', 'matiere', -1, 1, 30),
  ('vente', 'Vente avec sortie de stock', 'matiere', 1, -1, 40),
  ('encaissement', 'Encaissement d''une vente', 'argent', 1, 0, 45),
  ('decaissement', 'Paiement d''un achat', 'argent', -1, 0, 46),
  ('recolte', 'Récolte ou production', 'production', 0, 1, 50),
  ('intrant_applique', 'Intrant utilisé', 'production', 0, -1, 60),
  ('transformation', 'Transformation (entrées -> sorties)', 'production', 0, 0, 70),
  ('perte', 'Perte, casse, mortalité', 'production', 0, -1, 80),
  ('cession_interne', 'Cession entre activités', 'matiere', 0, 0, 85),
  ('travail', 'Temps de travail', 'travail', 0, 0, 90),
  ('observation', 'Observation, mesure, photo', 'observation', 0, 0, 100),
  ('transfert_tresorerie', 'Transfert entre comptes', 'argent', 0, 0, 110),
  ('remboursement', 'Échéance de prêt payée', 'argent', -1, 0, 120);

-- 8. Recettes : un modèle d'entrées et de sorties (transformation, provende, et tout procédé).
CREATE TABLE ref.recettes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9_]+$'),
  nom TEXT NOT NULL,
  speculation_code TEXT,
  duree_heures NUMERIC CHECK (duree_heures IS NULL OR duree_heures > 0),
  travail_jours_homme NUMERIC CHECK (travail_jours_homme IS NULL OR travail_jours_homme >= 0),
  statut ref.statut_validation NOT NULL DEFAULT 'brouillon_ia',
  source_id UUID REFERENCES ref.sources(id),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE ref.recette_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recette_id UUID NOT NULL REFERENCES ref.recettes(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('entree', 'sortie', 'coproduit', 'perte')),
  produit_id UUID REFERENCES ref.produits(id),
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  CHECK (role = 'perte' OR produit_id IS NOT NULL)
);
CREATE INDEX idx_recette_lignes_recette ON ref.recette_lignes (recette_id);

-- 9. Droits : le référentiel se lit par tous les comptes ; seule la clé de service (Studio) l'écrit.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['pays', 'unites', 'sources', 'versions', 'produits', 'types_operation', 'recettes', 'recette_lignes'] LOOP
    EXECUTE format('ALTER TABLE ref.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY lecture ON ref.%I FOR SELECT TO anon, authenticated USING (true)', t);
    EXECUTE format('GRANT SELECT ON ref.%I TO anon, authenticated', t);
    EXECUTE format('GRANT ALL ON ref.%I TO service_role', t);
  END LOOP;
END $$;
GRANT USAGE ON SEQUENCE ref.versions_id_seq TO service_role;
