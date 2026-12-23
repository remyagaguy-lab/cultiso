-- Contenu du site public, sur Cloudflare D1 (décision de Remyaga du 23/12/2026) : Supabase garde les comptes, la gestion,
-- les calculs et la bibliothèque de Cultisia. Les fichiers (photos, PDF) sont sur R2 ; ici, seulement leur fiche.
-- D1 n'a pas de règles d'accès par ligne : seules les routes /api/site/* y touchent (src/lib/site/base).
-- Dates : texte ISO en UTC. Listes et objets : JSON. Oui ou non : 1 ou 0. Personnes : identifiant du compte Supabase.

CREATE TABLE categories (
  cle TEXT PRIMARY KEY CHECK (length(cle) BETWEEN 1 AND 100),
  nom TEXT NOT NULL CHECK (length(trim(nom)) BETWEEN 2 AND 60),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 240),
  ordre INTEGER NOT NULL DEFAULT 100
);
INSERT INTO categories (cle, nom, description, ordre) VALUES
  ('marches', 'Marchés et prix', 'Lire les prix, choisir son moment et son marché.', 10),
  ('cultures', 'Cultures et climat', 'Pluie, rendements et choix de culture, chiffres du Togo à l''appui.', 20),
  ('elevage', 'Élevage et pisciculture', 'Volaille, petits ruminants et poisson : calculer avant de lancer.', 30),
  ('transformation', 'Transformation', 'Le vrai coût de ce que tu produis.', 40),
  ('financement', 'Projets et financement', 'Monter un projet et un dossier qui se défendent.', 50),
  ('gestion', 'Gérer son exploitation', 'Tenir sa campagne, sa caisse et son équipe.', 60),
  ('cultisia', 'Cultisia et numérique', 'Bien se servir de l''intelligence artificielle au champ.', 70);

CREATE TABLE articles (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'article' CHECK (type IN ('article', 'guide', 'page')),
  slug TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 1 AND 110),
  anciens_slugs TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(anciens_slugs)),
  titre TEXT NOT NULL CHECK (length(trim(titre)) BETWEEN 3 AND 160),
  resume TEXT NOT NULL DEFAULT '' CHECK (length(resume) <= 400),
  contenu TEXT NOT NULL DEFAULT '' CHECK (length(contenu) <= 120000),
  points_cles TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(points_cles) AND json_array_length(points_cles) <= 6),
  categorie TEXT NOT NULL REFERENCES categories(cle) ON UPDATE CASCADE,
  image_url TEXT,
  image_alt TEXT NOT NULL DEFAULT '' CHECK (length(image_alt) <= 200),
  auteur TEXT NOT NULL DEFAULT 'Équipe Cultiso' CHECK (length(trim(auteur)) BETWEEN 2 AND 80),
  appel_titre TEXT NOT NULL DEFAULT '' CHECK (length(appel_titre) <= 120),
  appel_label TEXT NOT NULL DEFAULT '' CHECK (length(appel_label) <= 40),
  appel_lien TEXT NOT NULL DEFAULT '',
  seo_titre TEXT NOT NULL DEFAULT '' CHECK (length(seo_titre) <= 70),
  seo_description TEXT NOT NULL DEFAULT '' CHECK (length(seo_description) <= 170),
  a_la_une INTEGER NOT NULL DEFAULT 0 CHECK (a_la_une IN (0, 1)),
  -- « depot » : texte livré avec le code puis importé. La base prend alors le relais de la version livrée.
  origine TEXT NOT NULL DEFAULT 'admin' CHECK (origine IN ('admin', 'depot')),
  statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon', 'publie', 'archive')),
  publie_le TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  cree_le TEXT NOT NULL,
  modifie_le TEXT NOT NULL,
  CONSTRAINT publie_complet CHECK (statut <> 'publie' OR (publie_le IS NOT NULL AND length(trim(resume)) >= 40 AND length(trim(contenu)) >= 200))
);
CREATE INDEX idx_articles_publies ON articles (statut, publie_le DESC);
CREATE INDEX idx_articles_categorie ON articles (categorie);

-- Historique : la version précédente, 20 au plus par texte.
CREATE TABLE articles_versions (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  titre TEXT NOT NULL,
  resume TEXT NOT NULL,
  contenu TEXT NOT NULL,
  enregistree_le TEXT NOT NULL,
  PRIMARY KEY (article_id, version)
);

CREATE TABLE pages (
  cle TEXT PRIMARY KEY CHECK (length(cle) BETWEEN 1 AND 80),
  titre TEXT CHECK (length(titre) <= 120),
  texte TEXT CHECK (length(texte) <= 400),
  photo_url TEXT,
  photo_alt TEXT CHECK (length(photo_alt) <= 200),
  seo_titre TEXT CHECK (length(seo_titre) <= 120),
  seo_description TEXT CHECK (length(seo_description) <= 300),
  modifie_le TEXT NOT NULL,
  modifie_par TEXT
);

CREATE TABLE reglages (
  cle TEXT PRIMARY KEY CHECK (cle IN ('annonce')),
  valeur TEXT NOT NULL CHECK (json_valid(valeur) AND json_type(valeur) = 'object' AND length(valeur) <= 2000),
  modifie_le TEXT NOT NULL,
  modifie_par TEXT
);

CREATE TABLE aide (
  id TEXT PRIMARY KEY,
  rubrique TEXT NOT NULL CHECK (length(trim(rubrique)) BETWEEN 2 AND 60),
  question TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(trim(question)) BETWEEN 5 AND 200),
  reponse TEXT NOT NULL CHECK (length(trim(reponse)) BETWEEN 5 AND 4000),
  ordre INTEGER NOT NULL DEFAULT 100,
  publie INTEGER NOT NULL DEFAULT 1 CHECK (publie IN (0, 1)),
  modifie_le TEXT NOT NULL,
  modifie_par TEXT
);

CREATE TABLE medias (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('photo', 'document')),
  url TEXT NOT NULL UNIQUE,
  chemin TEXT NOT NULL UNIQUE CHECK (length(chemin) <= 60),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 160),
  alt TEXT NOT NULL DEFAULT '' CHECK (length(alt) <= 200),
  credit TEXT NOT NULL DEFAULT '' CHECK (length(credit) <= 160),
  largeur INTEGER CHECK (largeur > 0),
  hauteur INTEGER CHECK (hauteur > 0),
  poids INTEGER NOT NULL CHECK (poids > 0),
  cree_le TEXT NOT NULL,
  cree_par TEXT
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  nom TEXT NOT NULL CHECK (length(trim(nom)) BETWEEN 2 AND 120),
  contact TEXT NOT NULL CHECK (length(trim(contact)) BETWEEN 6 AND 160),
  sujet TEXT NOT NULL CHECK (sujet IN ('question', 'compte', 'partenariat', 'candidature', 'donnees', 'autre')),
  message TEXT NOT NULL CHECK (length(trim(message)) BETWEEN 10 AND 3000),
  statut TEXT NOT NULL DEFAULT 'nouveau' CHECK (statut IN ('nouveau', 'en_cours', 'traite')),
  note_interne TEXT NOT NULL DEFAULT '' CHECK (length(note_interne) <= 2000),
  cree_le TEXT NOT NULL
);
CREATE INDEX idx_messages_statut ON messages (statut, cree_le DESC);
CREATE INDEX idx_messages_cree ON messages (cree_le DESC);

-- Journal des contenus. Celui des comptes reste dans Supabase, écrit par les fonctions d'administration.
CREATE TABLE journal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  le TEXT NOT NULL,
  par TEXT,
  action TEXT NOT NULL,
  objet TEXT NOT NULL,
  cible TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX idx_journal_le ON journal (le DESC);
-- Une ligne écrite ne change plus.
CREATE TRIGGER journal_fige_modif BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT, 'journal fige'); END;
CREATE TRIGGER journal_fige_retrait BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT, 'journal fige'); END;
