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
