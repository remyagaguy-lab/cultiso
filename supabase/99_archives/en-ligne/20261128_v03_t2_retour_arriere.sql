-- Retour arrière de l'étape T2 (20261128120000) : remet la vue core.entreprises et le miroir « transactions » de la v0.3 initiale.
-- Aucune donnée perdue. Rejouable. Ordre : à jouer APRÈS le retour arrière du renommage T3 (20261128_v03_t3_retour_arriere.sql), AVANT celui du socle v0.3.
-- À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $retour$
BEGIN
  IF to_regclass('core.entreprises') IS NULL OR to_regclass('ops.operations') IS NULL
     OR (SELECT relkind FROM pg_class WHERE oid = to_regclass('core.entreprises')) <> 'v' THEN
    RAISE NOTICE 'Retour arrière T2 sans objet : la vue core.entreprises ou ops.operations est absente (ou déjà des tables).';
    RETURN;
  END IF;
  EXECUTE $v$DROP VIEW core.entreprises$v$;
  EXECUTE $v$CREATE VIEW core.entreprises WITH (security_invoker = true) AS
    SELECT id, name AS nom, location AS lieu, status AS statut, user_id AS proprietaire_id,
           pays, region, ville, devise, forme, date_creation, effectif_permanents, effectif_saisonniers,
           created_at, updated_at
    FROM public.cultisos$v$;
  EXECUTE $v$GRANT SELECT, INSERT, UPDATE, DELETE ON core.entreprises TO authenticated$v$;
  EXECUTE $v$GRANT ALL ON core.entreprises TO service_role$v$;
  EXECUTE $v$CREATE OR REPLACE FUNCTION ops.refleter_transaction() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, ops AS $f$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM ops.operations WHERE transaction_id = OLD.id;
    RETURN OLD;
  END IF;
  IF NEW.amount < 0 THEN
    RETURN NEW;
  END IF;
  INSERT INTO ops.operations (entreprise_id, type, date_operation, libelle, montant, source, transaction_id, saisi_par)
  VALUES (NEW.cultiso_id, CASE NEW.type WHEN 'income' THEN 'recette' ELSE 'depense' END, NEW.date,
          left(COALESCE(NULLIF(trim(NEW.description), ''), NEW.category, 'Opération'), 200), NEW.amount, 'transactions', NEW.id, NULL)
  ON CONFLICT (transaction_id) DO UPDATE
    SET type = EXCLUDED.type, date_operation = EXCLUDED.date_operation, libelle = EXCLUDED.libelle, montant = EXCLUDED.montant;
  RETURN NEW;
END;
$f$
$v$;
END $retour$;

COMMIT;
