-- Données de test pour la base LOCALE uniquement (supabase db reset). Jamais appliqué sur la base en ligne.
-- Prix fictifs, marqués comme tels dans la source. Le référentiel s'importe ensuite : npm run referentiel:importer.

INSERT INTO ref.sources (code, nom) VALUES ('test_local', 'Donnée de test locale') ON CONFLICT (code) DO NOTHING;

INSERT INTO ref.produits (id, code, nom, categorie, unite_defaut) VALUES
  ('00000000-0000-4000-8000-000000000001', 'mais_grain', 'Maïs grain', 'produit_vegetal', 'kg'),
  ('00000000-0000-4000-8000-000000000002', 'tomate', 'Tomate', 'produit_vegetal', 'panier'),
  ('00000000-0000-4000-8000-000000000003', 'gari', 'Gari', 'produit_transforme', 'bol')
ON CONFLICT (code) DO NOTHING;

INSERT INTO prix.marches (id, nom, ville) VALUES
  ('00000000-0000-4000-8000-0000000000a1', 'Lomé, Adawlato', 'Lomé'),
  ('00000000-0000-4000-8000-0000000000a2', 'Kara', 'Kara'),
  ('00000000-0000-4000-8000-0000000000a3', 'Lomé, Hédzranawoé', 'Lomé'),
  ('00000000-0000-4000-8000-0000000000a4', 'Tsévié', 'Tsévié')
ON CONFLICT (pays, nom) DO NOTHING;

INSERT INTO prix.releves (produit_id, marche_id, prix, unite, date_releve, source_id, statut)
SELECT x.produit::uuid, x.marche::uuid, x.prix, x.unite, x.jour::date, s.id, 'valide'
FROM (VALUES
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 350, 'kg', '2026-11-20'),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 300, 'kg', '2026-11-18'),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-0000000000a3', 12000, 'panier', '2026-11-21'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-0000000000a4', 400, 'bol', '2026-11-19')
) AS x(produit, marche, prix, unite, jour)
CROSS JOIN ref.sources s WHERE s.code = 'test_local';
