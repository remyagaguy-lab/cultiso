-- Recherche dans la bibliothèque de Cultisia : même résultat, beaucoup plus vite.
-- Depuis le passage de 25 004 à 59 150 passages (22/12/2026), deux questions sur douze dépassaient les 8 s permises.
-- Retour en arrière : rejouer ia.chercher_savoir depuis 0013_ia.sql. Aucune donnée n'est modifiée, hors fréquence des mots.
SET LOCAL statement_timeout = '120s';

CREATE OR REPLACE FUNCTION ia.chercher_savoir(
  p_question   TEXT,
  p_embedding  halfvec(384) DEFAULT NULL,
  p_nombre     INT DEFAULT 5,
  p_domaine    TEXT DEFAULT NULL
)
RETURNS TABLE (
  doc_id   TEXT,
  titre    TEXT,
  annee    SMALLINT,
  section  TEXT,
  contexte TEXT,
  texte    TEXT,
  score    FLOAT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ia, public, extensions
AS $$
DECLARE
  v_candidats CONSTANT INT := 40;
  v_large    CONSTANT INT := 300;
  v_k        CONSTANT INT := 50;
  v_total    FLOAT;
BEGIN
  SELECT greatest(coalesce(sum(nb_morceaux), 0), 1) INTO v_total FROM ia.savoir_documents;

  RETURN QUERY
  WITH mots AS MATERIALIZED (
    -- Mots de la question racinisés, sans mots vides, pondérés par leur rareté (idf) : un nom de variété, de maladie
    -- ou de produit pèse plus que « traiter » ou « culture ». Les mots présents dans plus d'un morceau sur cinq sont ignorés.
    SELECT DISTINCT t.lexeme, ln(v_total / (coalesce(l.nb, 0) + 1)) AS idf
    FROM unnest(to_tsvector('public.fr_savoir', left(coalesce(p_question, ''), 500))) AS t
    LEFT JOIN ia.savoir_lexemes l ON l.lexeme = t.lexeme
    WHERE length(t.lexeme) > 1
      AND NOT EXISTS (SELECT 1 FROM ia.savoir_mots_vides v WHERE v.lexeme = t.lexeme)
      AND coalesce(l.nb, 0) < v_total / 5
  ),
  large AS MATERIALIZED (
    -- Premier tri par l'index seul : lire le contenu de chaque passage trouvé dépassait 8 s sur « maïs » ou « récolte ».
    SELECT m.id, sum(w.idf) AS s
    FROM mots w
    JOIN ia.savoir_morceaux m ON m.fts @@ quote_literal(w.lexeme)::tsquery
    WHERE p_domaine IS NULL OR EXISTS (SELECT 1 FROM ia.savoir_documents d WHERE d.id = m.doc_id AND d.domaine = p_domaine)
    GROUP BY m.id
    ORDER BY s DESC, m.id
    LIMIT v_large
  ),
  plein_texte AS (
    -- Second tri, sur ces seuls passages : un mot trouvé dans le contexte (poids A) compte une fois et demie.
    SELECT x.id, row_number() OVER (ORDER BY x.s DESC, x.id) AS r
    FROM (
      SELECT g.id,
             sum(w.idf * CASE WHEN m.fts @@ (quote_literal(w.lexeme) || ':A')::tsquery THEN 1.5
                              WHEN m.fts @@ quote_literal(w.lexeme)::tsquery THEN 1 ELSE 0 END) AS s
      FROM large g
      JOIN ia.savoir_morceaux m ON m.id = g.id
      CROSS JOIN mots w
      GROUP BY g.id
      ORDER BY s DESC, g.id
      LIMIT v_candidats
    ) x
  ),
  semantique AS (
    SELECT s.id, row_number() OVER (ORDER BY s.distance) AS r
    FROM (
      SELECT m.id, m.embedding <=> p_embedding AS distance
      FROM ia.savoir_morceaux m
      WHERE p_embedding IS NOT NULL
        AND (p_domaine IS NULL OR EXISTS (SELECT 1 FROM ia.savoir_documents d WHERE d.id = m.doc_id AND d.domaine = p_domaine))
      ORDER BY m.embedding <=> p_embedding
      LIMIT v_candidats
    ) s
  ),
  fusion AS (
    SELECT coalesce(pt.id, se.id) AS id,
           coalesce(1.0 / (v_k + pt.r), 0) + coalesce(1.0 / (v_k + se.r), 0) AS score
    FROM plein_texte pt
    FULL OUTER JOIN semantique se ON se.id = pt.id
  )
  SELECT m.doc_id, d.titre, d.annee, m.section, m.contexte, m.texte, f.score::FLOAT
  FROM fusion f
  JOIN ia.savoir_morceaux m ON m.id = f.id
  JOIN ia.savoir_documents d ON d.id = m.doc_id
  ORDER BY f.score DESC, d.annee DESC NULLS LAST, m.id
  LIMIT LEAST(GREATEST(coalesce(p_nombre, 5), 1), 10);
END;
$$;

REVOKE ALL ON FUNCTION ia.chercher_savoir(TEXT, halfvec, INT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION ia.chercher_savoir(TEXT, halfvec, INT, TEXT) TO authenticated, service_role;

-- Fréquence des mots recalculée ici : par l'API, le délai de 8 s ne suffit plus.
SELECT ia.rafraichir_savoir_lexemes();
