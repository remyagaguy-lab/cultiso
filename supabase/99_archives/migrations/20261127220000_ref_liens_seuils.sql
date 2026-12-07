-- Chantier Cultiplan, contrôles du §3.6 qui dépendent de données (schéma ref). Testée sur la base locale seulement.
-- À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga.
--
-- ref.lien_modele_intrant : relie un modèle de charge d'intrants (ref.modeles_charges) à un intrant de la fiche technique
--   (ref.fiche_technique : fumure de fond ou de couverture) pour que le contrôle INTRANTS_ECART_ITINERAIRE compare la quantité du plan à
--   celle de l'itinéraire. Les unités doivent être COMPARABLES : l'unité du modèle (par exemple kg) et l'unité d'échelle de la spéculation
--   (par exemple ha) doivent redonner l'unité de la fiche (« kg par ha »). Un modèle en « forfait » ne se compare pas : refusé par la base.
--   AUCUNE ligne aujourd'hui : les modèles de l'oignon sont en forfait, aucun autre modèle n'a de fiche technique.
-- ref.seuils_controles : seuils des contrôles (écart d'intrants, écart de masse salariale, concentration des clients et des fournisseurs).
--   AUCUNE ligne, ET AUCUNE VALEUR PAR DÉFAUT : le lot ne donne aucune source pour ces seuils. Une ligne n'existe qu'avec sa source, sa date et
--   son statut (brouillon_ia tant qu'un expert ne l'a pas validée). Sans ligne, les contrôles donnent la mesure en niveau « info », sans jugement.
-- Lecture : tout utilisateur connecté ; visiteurs : données validées seulement. Écriture : serveur seulement.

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
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();
CREATE TRIGGER update_seuils_controles_modtime BEFORE UPDATE ON ref.seuils_controles
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

ALTER TABLE ref.lien_modele_intrant ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref.seuils_controles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.lien_modele_intrant FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.lien_modele_intrant FOR SELECT TO anon USING (statut = 'validee');
CREATE POLICY "Lecture par les utilisateurs connectés" ON ref.seuils_controles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lecture des données validées par les visiteurs" ON ref.seuils_controles FOR SELECT TO anon USING (statut = 'validee');
GRANT SELECT ON ref.lien_modele_intrant, ref.seuils_controles TO anon, authenticated;
GRANT ALL ON ref.lien_modele_intrant, ref.seuils_controles TO service_role;
