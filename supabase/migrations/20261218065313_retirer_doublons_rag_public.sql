-- Retire les anciennes tables RAG de public, qui sont des doublons exacts de ia.
-- Le code courant appelle ia.chercher_savoir ; le corpus actif et ses 458 documents restent en ligne.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DROP FUNCTION IF EXISTS public.chercher_savoir(text, public.halfvec, integer, text);
DROP FUNCTION IF EXISTS public.rafraichir_savoir_lexemes();

DROP TABLE IF EXISTS public.savoir_morceaux;
DROP TABLE IF EXISTS public.savoir_documents;
DROP TABLE IF EXISTS public.savoir_lexemes;
DROP TABLE IF EXISTS public.savoir_mots_vides;
