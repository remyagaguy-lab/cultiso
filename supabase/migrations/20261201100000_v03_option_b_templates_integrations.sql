-- Cultiso Vague A — Option B hybride (Templates hiérarchiques, ClickApps 2 niveaux, Suivis sur mesure, Automatismes, Centre d'applications).
-- Conception : 2_Pilotage/03_Produit-et-technologie/CONCEPTION-TEMPLATES-SUR-MESURE-CULTISO.md
-- À appliquer en local puis en ligne uniquement avec le feu vert de Remyaga.

-- 1. Extensions des tables existantes (zéro colonne métier)
ALTER TABLE core.entreprises
  ADD COLUMN IF NOT EXISTS modules_actifs JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS integrations_config JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE core.activites
  ADD COLUMN IF NOT EXISTS modules_actifs JSONB; -- NULL = hérite de core.entreprises.modules_actifs

ALTER TABLE core.sites
  ADD COLUMN IF NOT EXISTS donnees JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE ops.taches
  ADD COLUMN IF NOT EXISTS phase TEXT NOT NULL DEFAULT 'conduire'
    CHECK (phase IN ('preparer', 'installer', 'conduire', 'recolter_vendre', 'bilan')),
  ADD COLUMN IF NOT EXISTS donnees JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. Modèles officiels du Centre de modèles (schéma ref)
CREATE TABLE IF NOT EXISTS ref.modeles_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  niveau TEXT NOT NULL CHECK (niveau IN ('entreprise', 'activite', 'cycle', 'tache', 'vue')),
  secteur TEXT NOT NULL DEFAULT 'tous',
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 2 AND 160),
  sous_titre TEXT,
  description TEXT,
  complexite TEXT NOT NULL DEFAULT 'debutant' CHECK (complexite IN ('debutant', 'intermediaire', 'avance')),
  contenu JSONB NOT NULL DEFAULT '{}'::jsonb,
  statut TEXT NOT NULL DEFAULT 'brouillon_ia' CHECK (statut IN ('brouillon_ia', 'validee')),
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Modèles personnalisés enregistrés par l'utilisateur (schéma core)
CREATE TABLE IF NOT EXISTS core.modeles_personnalises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  niveau TEXT NOT NULL CHECK (niveau IN ('entreprise', 'activite', 'cycle', 'tache', 'vue')),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 160),
  description TEXT,
  type_activite TEXT,
  visibilite TEXT NOT NULL DEFAULT 'entreprise' CHECK (visibilite IN ('entreprise', 'admins', 'prive')),
  contenu JSONB NOT NULL DEFAULT '{}'::jsonb,
  cree_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_modeles_perso_entreprise ON core.modeles_personnalises(entreprise_id, niveau);

-- 4. Vues enregistrées et vues par défaut (schéma ops)
CREATE TABLE IF NOT EXISTS ops.vues_enregistrees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  activite_id UUID REFERENCES core.activites(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  espace TEXT NOT NULL CHECK (espace IN ('accueil', 'gestion_cycle', 'gestion_ressources')),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  type_vue TEXT NOT NULL CHECK (type_vue IN ('feuille_route', 'liste', 'tableau', 'calendrier', 'tableur', 'widgets')),
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  par_defaut BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Champs personnalisés sur mesure (7 types max, stockage valeurs dans donnees JSONB)
CREATE TABLE IF NOT EXISTS ops.champs_personnalises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  activite_id UUID REFERENCES core.activites(id) ON DELETE CASCADE,
  cible TEXT NOT NULL CHECK (cible IN ('site', 'cycle', 'tache', 'operation', 'ressource')),
  cle TEXT NOT NULL CHECK (length(cle) BETWEEN 1 AND 80),
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 1 AND 120),
  type_champ TEXT NOT NULL CHECK (type_champ IN ('texte', 'nombre', 'montant_fcfa', 'date', 'liste', 'booleen', 'lot')),
  unite TEXT,
  options JSONB,
  obligatoire BOOLEAN NOT NULL DEFAULT false,
  visible_mode_guide BOOLEAN NOT NULL DEFAULT false,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entreprise_id, cible, cle)
);

-- 6. Règles d'automatismes Quand -> Alors
CREATE TABLE IF NOT EXISTS ops.regles_automatismes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  activite_id UUID REFERENCES core.activites(id) ON DELETE CASCADE,
  code_modele_ref TEXT,
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 160),
  description TEXT,
  actif BOOLEAN NOT NULL DEFAULT true,
  declencheur JSONB NOT NULL DEFAULT '{}'::jsonb,
  action JSONB NOT NULL DEFAULT '{}'::jsonb,
  derniere_execution_le TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Centre d'applications & Synchronisations externes (Google Calendar, Sheets, Drive, WhatsApp, Telegram, Webhooks, Météo, Mobile Money)
CREATE TABLE IF NOT EXISTS ops.sync_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES core.entreprises(id) ON DELETE CASCADE,
  connecteur_code TEXT NOT NULL CHECK (length(connecteur_code) BETWEEN 2 AND 60),
  emplacement_type TEXT NOT NULL CHECK (emplacement_type IN ('entreprise', 'site', 'activite', 'cycle')),
  emplacement_id UUID,
  compte_externe TEXT,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  actif BOOLEAN NOT NULL DEFAULT true,
  derniere_synchro_le TIMESTAMPTZ,
  cree_par UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sync_integrations_ent ON ops.sync_integrations(entreprise_id, connecteur_code, actif);

-- 8. RLS (Row Level Security)
ALTER TABLE core.modeles_personnalises ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops.vues_enregistrees ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops.champs_personnalises ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops.regles_automatismes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops.sync_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.modeles_templates ENABLE ROW LEVEL SECURITY;

-- Lecture publique authentifiée sur le référentiel des templates
CREATE POLICY modeles_templates_read ON ref.modeles_templates
  FOR SELECT TO authenticated USING (true);

CREATE POLICY modeles_perso_select ON core.modeles_personnalises
  FOR SELECT TO authenticated USING (core.est_equipe(entreprise_id));
CREATE POLICY modeles_perso_write ON core.modeles_personnalises
  FOR ALL TO authenticated USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));

CREATE POLICY vues_enregistrees_select ON ops.vues_enregistrees
  FOR SELECT TO authenticated USING (core.est_equipe(entreprise_id));
CREATE POLICY vues_enregistrees_write ON ops.vues_enregistrees
  FOR ALL TO authenticated USING (core.est_equipe(entreprise_id)) WITH CHECK (core.est_equipe(entreprise_id));

CREATE POLICY champs_perso_select ON ops.champs_personnalises
  FOR SELECT TO authenticated USING (core.est_equipe(entreprise_id));
CREATE POLICY champs_perso_write ON ops.champs_personnalises
  FOR ALL TO authenticated USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));

CREATE POLICY regles_auto_select ON ops.regles_automatismes
  FOR SELECT TO authenticated USING (core.est_equipe(entreprise_id));
CREATE POLICY regles_auto_write ON ops.regles_automatismes
  FOR ALL TO authenticated USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));

CREATE POLICY sync_integrations_select ON ops.sync_integrations
  FOR SELECT TO authenticated USING (core.est_equipe(entreprise_id));
CREATE POLICY sync_integrations_write ON ops.sync_integrations
  FOR ALL TO authenticated USING (core.peut_gerer(entreprise_id)) WITH CHECK (core.peut_gerer(entreprise_id));
