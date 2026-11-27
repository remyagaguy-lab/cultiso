-- Application EN LIGNE : liens modèle de charge ↔ intrant, seuils des contrôles (tables vides) et fiche technique de la pomme de terre
-- (ref.lien_modele_intrant, ref.seuils_controles, spéculation pomme_de_terre et 7 valeurs de ref.fiche_technique), projet redtuedpnhbqziqmyyjc.
-- ASSEMBLÉ le 2026-11-27 à partir des migrations locales supabase/migrations/20261127220000_ref_liens_seuils.sql et 20261127230000_ref_pomme_de_terre.sql.
-- NE PAS EXÉCUTER sans le feu vert explicite de Remyaga. Lire d'abord supabase/en-ligne/PROCEDURE-LIENS-SEUILS-POMME-DE-TERRE.md.
-- NE PAS utiliser `supabase db push` (la base en ligne n'a pas d'historique de migrations).
-- Exécution : npx supabase db query --remote=redtuedpnhbqziqmyyjc --file supabase/en-ligne/20261127_ref_liens_seuils_pomme_de_terre.sql
-- Une seule transaction : en cas d'erreur, rien n'est appliqué.
-- Prérequis : R1 et R4 (20261127_ref_calendrier.sql, déjà appliqué), ref.modeles_charges, ref.speculations, public.update_modified_column().

BEGIN;

DO $garde$
BEGIN
  IF to_regclass('ref.lien_modele_intrant') IS NOT NULL OR to_regclass('ref.seuils_controles') IS NOT NULL THEN
    RAISE EXCEPTION 'Schéma déjà appliqué (ref.lien_modele_intrant ou ref.seuils_controles existe) : ne rien faire. Voir la procédure, étape 1.';
  END IF;
  IF to_regclass('ref.fiche_technique') IS NULL OR to_regclass('ref.modeles_charges') IS NULL OR to_regprocedure('public.update_modified_column()') IS NULL THEN
    RAISE EXCEPTION 'Prérequis absents (ref.fiche_technique, ref.modeles_charges ou public.update_modified_column) : appliquer d''abord R1 et le référentiel Cultiplan.';
  END IF;
  IF EXISTS (SELECT 1 FROM ref.speculations WHERE code = 'pomme_de_terre') THEN
    RAISE EXCEPTION 'La spéculation pomme_de_terre existe déjà en ligne : vérifier à la main avant d''appliquer.';
  END IF;
END
$garde$;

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

-- Chantier Cultiplan, R1 : fiche technique de la POMME DE TERRE (DOC-00015 p. 18-21). Testée sur la base locale seulement.
-- À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga. Dépend de 20261127200000 (ref.fiche_technique).
--
-- Seulement le chiffré, tel que le document le donne. Tout est brouillon_ia. Source : plan d'affaires CIRC (Sénégal), fiche technique de la
-- pomme de terre : DOCUMENT SÉNÉGALAIS, à confirmer pour le Togo (ITRA, ICAT). Date de la source : date de lecture (27/11/2026), la date de
-- parution du document n'étant pas connue.
-- Ajoute la spéculation `pomme_de_terre` au catalogue (sans durée de cycle ni modèles de charges et de revenus : le document ne donne pas de
-- budget par hectare comparable) : un plan qui la choisit sera « sans modèle » et le dit.
-- NON saisi (voir la note de validation) : densité en pieds par ha (le document donne des écartements, pas un peuplement), apport d'eau
-- de « 50-80 m3 par ha et par jour » (pas par phase ni par système), doses « pour 1 ha » (urée, superphosphate triple, sulfate de potasse) sans
-- date, calibre des plants, rendement de 20 à 30 t/ha (aucun modèle de revenu pour porter des bornes).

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

COMMIT;
