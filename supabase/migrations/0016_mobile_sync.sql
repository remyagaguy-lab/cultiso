-- File d'idempotence des écritures mobiles hors connexion.
-- Cette migration reste locale jusqu'à validation et déploiement explicites.

CREATE TABLE ops.mobile_sync_journal (
  operation_id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  tache_id UUID NOT NULL REFERENCES ops.taches(id) ON DELETE CASCADE,
  etat TEXT CHECK (etat IS NULL OR etat IN ('a_faire', 'en_cours', 'faite', 'reportee', 'annulee')),
  empreinte_note TEXT,
  resultat JSONB,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  applique_le TIMESTAMPTZ
);

ALTER TABLE ops.mobile_sync_journal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE ops.mobile_sync_journal FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION ops.appliquer_sync_tache(
  p_operation_id UUID,
  p_entreprise_id UUID,
  p_tache_id UUID,
  p_etat TEXT DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_existante ops.mobile_sync_journal%ROWTYPE;
  v_inseree BOOLEAN;
  v_tache RECORD;
  v_resultat JSONB;
  v_empreinte_note TEXT := CASE
    WHEN p_note IS NULL THEN NULL
    ELSE encode(sha256(convert_to(p_note, 'UTF8')), 'hex')
  END;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'AUTHENTIFICATION_REQUISE' USING ERRCODE = '28000';
  END IF;
  IF p_operation_id IS NULL OR p_entreprise_id IS NULL OR p_tache_id IS NULL THEN
    RAISE EXCEPTION 'IDENTIFIANT_REQUIS' USING ERRCODE = '22023';
  END IF;
  IF p_etat IS NULL AND p_note IS NULL THEN
    RAISE EXCEPTION 'AUCUNE_MODIFICATION' USING ERRCODE = '22023';
  END IF;
  IF p_etat IS NOT NULL AND p_etat NOT IN ('a_faire', 'en_cours', 'faite', 'reportee', 'annulee') THEN
    RAISE EXCEPTION 'ETAT_TACHE_INVALIDE' USING ERRCODE = '22023';
  END IF;
  IF p_note IS NOT NULL AND length(p_note) > 4000 THEN
    RAISE EXCEPTION 'NOTE_TROP_LONGUE' USING ERRCODE = '22023';
  END IF;

  INSERT INTO ops.mobile_sync_journal (operation_id, user_id, entreprise_id, tache_id, etat, empreinte_note)
  VALUES (p_operation_id, v_user, p_entreprise_id, p_tache_id, p_etat, v_empreinte_note)
  ON CONFLICT (operation_id) DO NOTHING;
  v_inseree := FOUND;

  IF NOT v_inseree THEN
    SELECT * INTO v_existante
    FROM ops.mobile_sync_journal
    WHERE operation_id = p_operation_id AND user_id = v_user;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'IDENTIFIANT_OPERATION_DEJA_UTILISE' USING ERRCODE = '23505';
    END IF;
    IF v_existante.entreprise_id <> p_entreprise_id
       OR v_existante.tache_id <> p_tache_id
       OR v_existante.etat IS DISTINCT FROM p_etat
       OR v_existante.empreinte_note IS DISTINCT FROM v_empreinte_note THEN
      RAISE EXCEPTION 'CONTENU_OPERATION_MODIFIE' USING ERRCODE = '22023';
    END IF;
    IF v_existante.resultat IS NULL THEN
      RAISE EXCEPTION 'OPERATION_EN_COURS' USING ERRCODE = '40001';
    END IF;
    RETURN v_existante.resultat;
  END IF;

  UPDATE ops.taches AS t
  SET etat = COALESCE(p_etat, t.etat),
      terminee_le = CASE
        WHEN p_etat = 'faite' THEN COALESCE(t.terminee_le, now())
        WHEN p_etat IS NOT NULL THEN NULL
        ELSE t.terminee_le
      END,
      note = CASE WHEN p_note IS NOT NULL THEN NULLIF(btrim(p_note), '') ELSE t.note END
  WHERE t.id = p_tache_id
    AND t.entreprise_id = p_entreprise_id
    AND org.peut_saisir(t.entreprise_id, t.activite_id)
  RETURNING t.id, t.entreprise_id, t.etat, t.note, t.terminee_le, t.maj_le
  INTO v_tache;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TACHE_INTROUVABLE_OU_INTERDITE' USING ERRCODE = '42501';
  END IF;

  v_resultat := jsonb_build_object(
    'operation_id', p_operation_id,
    'tache_id', v_tache.id,
    'entreprise_id', v_tache.entreprise_id,
    'etat', v_tache.etat,
    'terminee_le', v_tache.terminee_le,
    'maj_le', v_tache.maj_le
  );

  UPDATE ops.mobile_sync_journal
  SET resultat = v_resultat, applique_le = now()
  WHERE operation_id = p_operation_id AND user_id = v_user;

  RETURN v_resultat;
END;
$$;

REVOKE ALL ON FUNCTION ops.appliquer_sync_tache(UUID, UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION ops.appliquer_sync_tache(UUID, UUID, UUID, TEXT, TEXT) TO authenticated;

-- Le Web reçoit les changements des tâches sans devoir être rechargé.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'ops' AND tablename = 'taches'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE ops.taches;
  END IF;
END $$;
