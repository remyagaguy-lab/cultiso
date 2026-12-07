-- Cultiso, schéma socle v1 : 0013, Cultisia (conversations et corpus).
-- Repris de : chat_history, cultisia_noyau, 20261207100000_savoir_rag (anciennes migrations, voir supabase/99_archives/).

CREATE SCHEMA ia;
GRANT USAGE ON SCHEMA ia TO anon, authenticated, service_role;

-- 1. Conversations : rattachées au compte et, quand elle existe, à l'entreprise.
CREATE TABLE ia.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise_id UUID REFERENCES org.entreprises(id) ON DELETE SET NULL,
  module TEXT CHECK (module IS NULL OR module IN ('cultisia', 'cultiplan', 'cultima', 'cultiseil', 'cours-des-prix')),
  titre TEXT NOT NULL DEFAULT 'Nouvelle discussion',
  epinglee BOOLEAN NOT NULL DEFAULT false,
  archivee BOOLEAN NOT NULL DEFAULT false,
  partage_id UUID UNIQUE,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_conversations_user ON ia.conversations (user_id, maj_le DESC);
CREATE TRIGGER horodater BEFORE UPDATE ON ia.conversations FOR EACH ROW EXECUTE FUNCTION socle.horodater();

CREATE TABLE ia.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ia.conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  contenu TEXT NOT NULL,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_conversation ON ia.messages (conversation_id, cree_le);

ALTER TABLE ia.conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY proprietaire ON ia.conversations FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND (entreprise_id IS NULL OR org.est_membre(entreprise_id)));
ALTER TABLE ia.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY proprietaire ON ia.messages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM ia.conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM ia.conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON ia.conversations, ia.messages TO authenticated;
GRANT ALL ON ia.conversations, ia.messages TO service_role;

-- Partage par lien : on lit UNE conversation dont on connaît le lien. (L'ancienne règle laissait lister toutes les partagées.)
CREATE FUNCTION ia.lire_partage(p_partage UUID)
RETURNS TABLE (titre TEXT, role TEXT, contenu TEXT, cree_le TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ia AS $$
  SELECT c.titre, m.role, m.contenu, m.cree_le
  FROM ia.conversations c JOIN ia.messages m ON m.conversation_id = c.id
  WHERE c.partage_id = p_partage AND m.role <> 'system'
  ORDER BY m.cree_le;
$$;
REVOKE ALL ON FUNCTION ia.lire_partage(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ia.lire_partage(UUID) TO anon, authenticated, service_role;

-- 2. Le corpus (savoir_*).
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

-- Configuration plein texte : français racinisé, sans accents (« elevage » et « élevage » se rejoignent).
-- Le dictionnaire français standard jette « mais » comme mot vide, et donc aussi « maïs » une fois les accents retirés :
-- on racinise sans liste de mots vides, et la fonction de recherche retire elle-même les mots vides de la question
-- (table savoir_mots_vides, sans « mais »).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_ts_dict WHERE dictname = 'fr_savoir_racine') THEN
    CREATE TEXT SEARCH DICTIONARY public.fr_savoir_racine (TEMPLATE = pg_catalog.snowball, LANGUAGE = french);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'fr_savoir') THEN
    CREATE TEXT SEARCH CONFIGURATION public.fr_savoir (COPY = pg_catalog.french);
    ALTER TEXT SEARCH CONFIGURATION public.fr_savoir
      ALTER MAPPING FOR asciihword, asciiword, hword, hword_asciipart, hword_part, word
      WITH extensions.unaccent, public.fr_savoir_racine;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS ia.savoir_mots_vides (lexeme TEXT PRIMARY KEY);
ALTER TABLE ia.savoir_mots_vides ENABLE ROW LEVEL SECURITY;
INSERT INTO ia.savoir_mots_vides (lexeme)
SELECT DISTINCT t.lexeme
FROM unnest(string_to_array(
  'a au aux avec ce ces cet cette dans de des du elle elles en et eux il ils je la le les leur leurs lui ma me meme mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous c d j l m n s t y ete etre avoir ai as avons avez ont est sont suis es etait sera fait faire peut peuvent doit faut comment quel quelle quels quelles quoi combien pourquoi quand dont plus moins tres bien aussi comme si sans sous entre chez vers donc car or ni tout tous toute toutes autre autres meme cela ceci ca celui celle ceux celles lequel laquelle lesquels lesquelles mon ma mes ton ta tes faut ya the of and to in for is are on with',
  ' ')) AS w(mot)
CROSS JOIN LATERAL unnest(to_tsvector('public.fr_savoir', w.mot)) AS t
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS ia.savoir_documents (
  id            TEXT PRIMARY KEY CHECK (id ~ '^DOC-[0-9]{5}$'),
  titre         TEXT NOT NULL,
  auteurs       TEXT,
  annee         SMALLINT,              -- NULL : année inconnue
  domaine       TEXT,
  sous_domaine  TEXT,
  type          TEXT,
  langue        TEXT,
  contexte_geo  TEXT,
  pertinence    SMALLINT,
  droits        TEXT,
  sha256        TEXT,                  -- empreinte du fichier source
  empreinte     TEXT,                  -- empreinte des morceaux chargés : un rechargement saute un document inchangé
  nb_morceaux   INT NOT NULL DEFAULT 0,
  charge_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ia.savoir_morceaux (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  doc_id     TEXT NOT NULL REFERENCES ia.savoir_documents(id) ON DELETE CASCADE,
  rang       INT NOT NULL,
  section    TEXT,
  pages      INT[],
  contexte   TEXT NOT NULL,
  texte      TEXT NOT NULL,
  embedding  halfvec(384),             -- multilingual-e5-small, normalisé ; demi-précision pour tenir dans l'offre gratuite
  fts        tsvector GENERATED ALWAYS AS (
               setweight(to_tsvector('public.fr_savoir', contexte), 'A') ||
               setweight(to_tsvector('public.fr_savoir', texte), 'B')
             ) STORED,
  UNIQUE (doc_id, rang)
);

CREATE INDEX IF NOT EXISTS savoir_morceaux_fts_idx ON ia.savoir_morceaux USING gin (fts);
CREATE INDEX IF NOT EXISTS savoir_morceaux_embedding_idx ON ia.savoir_morceaux USING hnsw (embedding halfvec_cosine_ops);

ALTER TABLE ia.savoir_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ia.savoir_morceaux ENABLE ROW LEVEL SECURITY;
-- Aucune politique : ni anon ni authenticated ne lisent les tables directement.
REVOKE ALL ON ia.savoir_documents, ia.savoir_morceaux FROM anon, authenticated;
-- Le chargement (scripts/rag/charger.py) passe par la clé de service : droits explicites, les projets récents ne les donnent plus par défaut.
GRANT SELECT, INSERT, UPDATE, DELETE ON ia.savoir_documents, ia.savoir_morceaux TO service_role;
GRANT USAGE, SELECT ON SEQUENCE ia.savoir_morceaux_id_seq TO service_role;

-- Nombre de morceaux contenant chaque mot racinisé (rareté des mots pour le classement plein texte).
CREATE TABLE IF NOT EXISTS ia.savoir_lexemes (lexeme TEXT PRIMARY KEY, nb INT NOT NULL);
ALTER TABLE ia.savoir_lexemes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ia.savoir_lexemes, ia.savoir_mots_vides FROM anon, authenticated;

-- Recherche hybride : plein texte (mots de la question pondérés par leur rareté) + vecteurs (cosinus),
-- fusion des rangs (RRF, k = 50). Sans vecteur (service indisponible), le plein texte fonctionne seul.
-- À score égal, le document le plus récent passe devant.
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
  v_k        CONSTANT INT := 50;
  v_total    FLOAT;
BEGIN
  SELECT greatest(count(*), 1) INTO v_total FROM ia.savoir_morceaux;

  RETURN QUERY
  WITH mots AS (
    -- Mots de la question racinisés, sans mots vides, pondérés par leur rareté (idf) : un nom de variété, de maladie
    -- ou de produit pèse plus que « traiter » ou « culture ». Les mots présents dans plus d'un morceau sur cinq sont ignorés.
    SELECT DISTINCT t.lexeme, ln(v_total / (coalesce(l.nb, 0) + 1)) AS idf
    FROM unnest(to_tsvector('public.fr_savoir', left(coalesce(p_question, ''), 500))) AS t
    LEFT JOIN ia.savoir_lexemes l ON l.lexeme = t.lexeme
    WHERE length(t.lexeme) > 1
      AND NOT EXISTS (SELECT 1 FROM ia.savoir_mots_vides v WHERE v.lexeme = t.lexeme)
      AND coalesce(l.nb, 0) < v_total / 5
  ),
  plein_texte AS (
    -- Somme des idf des mots trouvés ; un mot trouvé dans le contexte (poids A) compte une fois et demie.
    SELECT x.id, row_number() OVER (ORDER BY x.s DESC, x.id) AS r
    FROM (
      SELECT m.id,
             sum(w.idf * CASE WHEN m.fts @@ (quote_literal(w.lexeme) || ':A')::tsquery THEN 1.5 ELSE 1 END) AS s
      FROM mots w
      JOIN ia.savoir_morceaux m ON m.fts @@ quote_literal(w.lexeme)::tsquery
      JOIN ia.savoir_documents d ON d.id = m.doc_id
      WHERE p_domaine IS NULL OR d.domaine = p_domaine
      GROUP BY m.id
      ORDER BY s DESC, m.id
      LIMIT v_candidats
    ) x
  ),
  semantique AS (
    SELECT s.id, row_number() OVER (ORDER BY s.distance) AS r
    FROM (
      SELECT m.id, m.embedding <=> p_embedding AS distance
      FROM ia.savoir_morceaux m
      JOIN ia.savoir_documents d ON d.id = m.doc_id
      WHERE p_embedding IS NOT NULL
        AND (p_domaine IS NULL OR d.domaine = p_domaine)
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

-- Fréquences des mots, à recalculer après chaque chargement (scripts/rag/charger.py l'appelle à la fin).
CREATE OR REPLACE FUNCTION ia.rafraichir_savoir_lexemes()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ia, public
AS $$
DECLARE
  n INT;
BEGIN
  TRUNCATE ia.savoir_lexemes;  -- pas de DELETE sans WHERE : refusé en ligne (safeupdate)
  INSERT INTO ia.savoir_lexemes (lexeme, nb)
  SELECT word, ndoc FROM ts_stat('SELECT fts FROM ia.savoir_morceaux');
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

REVOKE ALL ON FUNCTION ia.rafraichir_savoir_lexemes() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ia.rafraichir_savoir_lexemes() TO service_role;
