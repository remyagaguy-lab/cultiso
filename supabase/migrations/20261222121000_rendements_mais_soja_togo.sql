-- Rendements de départ du maïs et du soja : remplacés par les parcelles mesurées au Togo (GROW-Africa, surfaces au GPS, 2017 et 2021).
-- Anciennes valeurs : maïs 1 500 / 2 500 / 4 000 kg/ha ; soja 840 / 1 200 / 1 800 kg/ha.
-- Règle : pessimiste = la moitié des parcelles fait moins ; réaliste = 3 parcelles sur 10 font mieux ; optimiste = 1 sur 10 fait mieux.
-- Seuls les brouillons sont touchés : une valeur relue par un expert reste telle quelle.
UPDATE ref.modeles_revenus SET
  quantite_pessimiste = 860, quantite_realiste = 1250, quantite_optimiste = 2400,
  source = 'Rendement : 4 332 parcelles mesurées au GPS au Togo en 2017 et 2021 (GROW-Africa, CC BY 4.0) : médiane 0,86 t/ha, 3 sur 10 au-dessus de 1,27, 1 sur 10 au-dessus de 2,39 ; moyenne officielle 2015-2018 : 1,2 à 1,4 t/ha. Prix : Agripilot, à actualiser.'
WHERE speculation_code = 'mais' AND libelle = 'Maïs grain' AND statut = 'brouillon_ia';
UPDATE ref.modeles_revenus SET
  quantite_pessimiste = 600, quantite_realiste = 850, quantite_optimiste = 1450,
  source = 'Rendement : 1 430 parcelles mesurées au GPS au Togo en 2017 et 2021 (GROW-Africa, CC BY 4.0) : médiane 0,60 t/ha, 3 sur 10 au-dessus de 0,85, 1 sur 10 au-dessus de 1,46. Prix : Stimulateur (300 à 500 FCFA/kg, moyenne 400), à actualiser.'
WHERE speculation_code = 'soja' AND libelle = 'Soja grain' AND statut = 'brouillon_ia';
