-- Cultiso v0.3, étape T2 : le code lit et écrit par les vues core.* (le renommage physique vient en T3).
-- Conception : 2_Pilotage/03_Produit-et-technologie/TABLES-V03.md (§3).
-- Testée sur la base locale. À appliquer en ligne UNIQUEMENT avec le feu vert de Remyaga.
-- Retour arrière : supabase/en-ligne/20261128_v03_t2_retour_arriere.sql.
--
-- 1. core.entreprises expose aussi domaine, surface et unité de surface (le code Cultisia les lisait sur « cultisos »).
--    Colonnes ajoutées en fin de vue : l'ordre des colonnes existantes ne change pas.
-- 2. Le miroir « transactions » vers ops.operations garde la catégorie (donnees.categorie) et la description (note),
--    pour que le code puisse lire les écritures par ops.operations sans rien perdre.

CREATE OR REPLACE VIEW core.entreprises WITH (security_invoker = true) AS
  SELECT id, name AS nom, location AS lieu, status AS statut, user_id AS proprietaire_id,
         pays, region, ville, devise, forme, date_creation, effectif_permanents, effectif_saisonniers,
         created_at, updated_at,
         domain AS domaine, surface_area AS surface, surface_unit AS surface_unite
  FROM public.cultisos;

CREATE OR REPLACE FUNCTION ops.refleter_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, ops
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM ops.operations WHERE transaction_id = OLD.id;
    RETURN OLD;
  END IF;
  IF NEW.amount < 0 THEN
    RETURN NEW;
  END IF;
  INSERT INTO ops.operations (entreprise_id, type, date_operation, libelle, montant, source, transaction_id, saisi_par, donnees, note)
  VALUES (NEW.cultiso_id, CASE NEW.type WHEN 'income' THEN 'recette' ELSE 'depense' END, NEW.date,
          left(COALESCE(NULLIF(trim(NEW.description), ''), NEW.category, 'Opération'), 200), NEW.amount, 'transactions', NEW.id, NULL,
          jsonb_build_object('categorie', NEW.category), NULLIF(trim(NEW.description), ''))
  ON CONFLICT (transaction_id) DO UPDATE
    SET type = EXCLUDED.type, date_operation = EXCLUDED.date_operation, libelle = EXCLUDED.libelle, montant = EXCLUDED.montant,
        donnees = EXCLUDED.donnees, note = EXCLUDED.note;
  RETURN NEW;
END;
$$;

UPDATE ops.operations o
   SET donnees = jsonb_build_object('categorie', t.category), note = NULLIF(trim(t.description), '')
  FROM public.transactions t
 WHERE o.transaction_id = t.id AND o.source = 'transactions' AND NOT (o.donnees ? 'categorie');
