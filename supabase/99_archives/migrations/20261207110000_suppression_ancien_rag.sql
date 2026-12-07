-- Suppression de l'ancien RAG de Cultisia (table cultisia_knowledge, 9 361 morceaux mal découpés, sans OCR ni fiches),
-- remplacé par savoir_documents / savoir_morceaux / chercher_savoir (20261207100000_savoir_rag.sql).
-- Décision de Remyaga : Brain « Décisions/2026-11-26 Corpus RAG de Cultisia », confirmée le 07/12/2026.
-- Copie complète avant suppression : Cultiso/3_Execution/99_Archives/RAG_v1_cultisia_knowledge/.

DROP FUNCTION IF EXISTS public.chercher_savoir_autorise(vector, FLOAT, INT);
DROP FUNCTION IF EXISTS public.match_cultisia_knowledge(vector, FLOAT, INT);
DROP TABLE IF EXISTS public.cultisia_knowledge;
