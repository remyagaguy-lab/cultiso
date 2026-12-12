-- Cultiso, schéma socle v1 : 0005, la plateforme des prix.
-- Remplace public.products et public.price_records. Les produits viennent du catalogue unique ref.produits.

CREATE SCHEMA prix;
GRANT USAGE ON SCHEMA prix TO anon, authenticated, service_role;

-- 1. Marchés géolocalisés.
CREATE TABLE prix.marches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL,
  pays CHAR(2) NOT NULL DEFAULT 'TG' REFERENCES ref.pays(code),
  region TEXT,
  ville TEXT,
  type_marche TEXT NOT NULL DEFAULT 'detail' CHECK (type_marche IN ('detail', 'gros', 'bord_champ', 'frontalier', 'en_ligne')),
  position extensions.geography(Point, 4326),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pays, nom)
);
CREATE INDEX idx_marches_position ON prix.marches USING gist (position);

-- 2. Relevés : proposés par un contributeur ou importés, puis validés (fourchette, deux sources).
CREATE TABLE prix.releves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  marche_id UUID REFERENCES prix.marches(id),
  pays CHAR(2) NOT NULL DEFAULT 'TG' REFERENCES ref.pays(code),
  prix NUMERIC NOT NULL CHECK (prix > 0),
  devise CHAR(3) NOT NULL DEFAULT 'XOF',
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  circuit TEXT CHECK (circuit IS NULL OR circuit IN ('bord_champ', 'gros', 'detail', 'export')),
  date_releve DATE NOT NULL,
  source_id UUID REFERENCES ref.sources(id),
  contributeur UUID DEFAULT auth.uid(),
  statut TEXT NOT NULL DEFAULT 'propose' CHECK (statut IN ('propose', 'valide', 'rejete')),
  fiabilite NUMERIC CHECK (fiabilite IS NULL OR (fiabilite >= 0 AND fiabilite <= 1)),
  texte_brut TEXT,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_releves_produit_date ON prix.releves (produit_id, date_releve DESC) WHERE statut = 'valide';
CREATE INDEX idx_releves_a_valider ON prix.releves (cree_le) WHERE statut = 'propose';
CREATE TRIGGER publier AFTER INSERT OR UPDATE OF statut ON prix.releves
  FOR EACH ROW EXECUTE FUNCTION socle.publier_changement('releve_prix');

-- 3. Dernier prix validé par produit, marché et circuit.
CREATE VIEW prix.derniers WITH (security_invoker = true) AS
SELECT DISTINCT ON (r.produit_id, r.marche_id, r.circuit)
  r.produit_id, p.code AS produit_code, p.nom AS produit_nom, r.marche_id, m.nom AS marche_nom, r.circuit,
  r.prix, r.devise, r.unite, r.date_releve, r.fiabilite
FROM prix.releves r
JOIN ref.produits p ON p.id = r.produit_id
LEFT JOIN prix.marches m ON m.id = r.marche_id
WHERE r.statut = 'valide'
ORDER BY r.produit_id, r.marche_id, r.circuit, r.date_releve DESC;

-- Historique public des relevés validés, avec le produit, le marché et l'unité (l'API ne joint pas d'un schéma à l'autre).
CREATE VIEW prix.releves_publics WITH (security_invoker = true) AS
SELECT r.id, r.produit_id, p.nom AS produit_nom, p.categorie, r.marche_id, m.nom AS marche_nom, r.pays,
  r.prix, r.devise, r.unite, u.libelle AS unite_libelle, r.date_releve, r.cree_le
FROM prix.releves r
JOIN ref.produits p ON p.id = r.produit_id
JOIN ref.unites u ON u.code = r.unite
LEFT JOIN prix.marches m ON m.id = r.marche_id
WHERE r.statut = 'valide';

-- Lectures par nom, sans tenir compte des accents ni des majuscules (Cultisia, générateur de budget).
CREATE FUNCTION prix.cle(p_texte TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT translate(lower(p_texte), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc');
$$;

CREATE FUNCTION prix.chercher(p_terme TEXT)
RETURNS TABLE (produit TEXT, prix NUMERIC, devise TEXT, unite TEXT, lieu TEXT, date_releve DATE, source TEXT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = prix, ref AS $$
  SELECT p.nom, r.prix, r.devise::TEXT, r.unite, m.nom, r.date_releve, s.nom
  FROM ref.produits p
  JOIN prix.releves r ON r.produit_id = p.id AND r.statut = 'valide'
  LEFT JOIN prix.marches m ON m.id = r.marche_id
  LEFT JOIN ref.sources s ON s.id = r.source_id
  WHERE prix.cle(p.nom) LIKE '%' || prix.cle(p_terme) || '%'
  ORDER BY r.date_releve DESC, p.nom
  LIMIT 20;
$$;

-- Dernier relevé validé de chaque produit demandé, par unité, depuis une date.
CREATE FUNCTION prix.derniers_par_nom(p_produits TEXT[], p_depuis DATE)
RETURNS TABLE (produit TEXT, prix NUMERIC, unite TEXT, lieu TEXT, date_releve DATE, source TEXT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = prix, ref AS $$
  SELECT DISTINCT ON (prix.cle(p.nom), r.unite) d.demande, r.prix, r.unite, m.nom, r.date_releve, s.nom
  FROM unnest(p_produits) AS d(demande)
  JOIN ref.produits p ON prix.cle(p.nom) = prix.cle(d.demande)
  JOIN prix.releves r ON r.produit_id = p.id AND r.statut = 'valide' AND r.date_releve >= p_depuis
  LEFT JOIN prix.marches m ON m.id = r.marche_id
  LEFT JOIN ref.sources s ON s.id = r.source_id
  ORDER BY prix.cle(p.nom), r.unite, r.date_releve DESC, r.cree_le DESC;
$$;
GRANT EXECUTE ON FUNCTION prix.cle(TEXT), prix.chercher(TEXT), prix.derniers_par_nom(TEXT[], DATE) TO anon, authenticated, service_role;

-- 4. Sécurité : les prix validés sont publics ; un compte propose et relit ses propositions ; le Studio valide.
ALTER TABLE prix.marches ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON prix.marches FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE prix.releves ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture_publique ON prix.releves FOR SELECT TO anon, authenticated USING (statut = 'valide');
CREATE POLICY lecture_contributeur ON prix.releves FOR SELECT TO authenticated USING (contributeur = auth.uid());
CREATE POLICY proposition ON prix.releves FOR INSERT TO authenticated
  WITH CHECK (contributeur = auth.uid() AND statut = 'propose' AND fiabilite IS NULL);

GRANT SELECT ON prix.marches, prix.releves, prix.derniers, prix.releves_publics TO anon, authenticated;
GRANT INSERT ON prix.releves TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA prix TO service_role;
