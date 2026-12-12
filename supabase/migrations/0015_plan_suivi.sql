-- Cultiso, schéma socle v1 : 0015, le budget d'un cycle suivi est un projet « suivi », hors du quota de simulations.
-- Un cycle créé dans Gestion garde son budget prévu dans un plan lancé et figé (voir 0006 et `budget-cycle.ts`).
-- Ce plan n'est pas une simulation : il ne doit pas consommer la simulation gratuite du compte.
-- - `plan.projets.nature` : « simulation » (comptée au quota) ou « suivi » (non comptée).
-- - Un projet « suivi » ne se crée que par `plan.creer_suivi`, qui vérifie les droits et relie le cycle ; une insertion
--   directe depuis un compte est refusée, sans quoi la nature « suivi » contournerait le quota.
-- - `plan.creer_suivi` fait tout d'un bloc (projet, version, activité simulée, lignes, lancement, référence, lien du cycle) :
--   un échec ne laisse aucun projet à moitié écrit.

ALTER TABLE plan.projets ADD COLUMN nature TEXT NOT NULL DEFAULT 'simulation' CHECK (nature IN ('simulation', 'suivi'));

CREATE OR REPLACE FUNCTION plan.projets_comptes(p_user UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = plan, org AS $$
  SELECT count(*)::INT FROM plan.projets p JOIN org.entreprises e ON e.id = p.entreprise_id
  WHERE p.cree_par = p_user AND e.statut <> 'demo' AND p.nature = 'simulation';
$$;

CREATE OR REPLACE FUNCTION plan.verifier_quota()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan, org AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;  -- clé de service (démo, Studio)
  NEW.cree_par := auth.uid();  -- le compte ne choisit pas à qui la simulation est comptée
  IF NEW.nature = 'suivi' THEN
    IF current_setting('plan.creation_suivi', true) IS DISTINCT FROM 'oui' THEN
      RAISE EXCEPTION 'SUIVI_RESERVE: un projet de suivi se crée avec le cycle qu''il budgète.' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;  -- hors quota
  END IF;
  IF EXISTS (SELECT 1 FROM org.entreprises WHERE id = NEW.entreprise_id AND statut = 'demo') THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('quota_projets:' || auth.uid()::TEXT, 0));  -- deux créations simultanées
  IF plan.projets_comptes(auth.uid()) >= plan.quota_projets(auth.uid()) THEN
    RAISE EXCEPTION 'QUOTA_SIMULATIONS: limite de % simulation(s) atteinte pour ce compte.', plan.quota_projets(auth.uid())
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

-- La nature ne se change pas depuis un compte (une simulation ne devient pas « suivi » pour échapper au quota).
CREATE OR REPLACE FUNCTION plan.figer_rattachement()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.cree_par := OLD.cree_par;
    NEW.entreprise_id := OLD.entreprise_id;
    NEW.nature := OLD.nature;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER figer_rattachement ON plan.projets;
CREATE TRIGGER figer_rattachement BEFORE UPDATE OF cree_par, entreprise_id, nature ON plan.projets
  FOR EACH ROW EXECUTE FUNCTION plan.figer_rattachement();

-- Crée le budget prévu d'un cycle. `p_lignes` : tableau de lignes {sens, type, libelle, unite, quantite, prix_unitaire,
-- pertes, origine, ajustements, ordre}. Renvoie {reference_id, lignes: [{id, sens, cle}]}.
CREATE FUNCTION plan.creer_suivi(p_cycle UUID, p_lignes JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan, org, exploitation AS $$
DECLARE
  c RECORD;
  a RECORD;
  v_titre TEXT;
  v_projet UUID;
  v_version UUID;
  v_activite UUID;
  v_reference UUID;
  v_lignes JSONB;
BEGIN
  SELECT id, entreprise_id, activite_id, nom, reference_id, taille_valeur, taille_unite INTO c FROM exploitation.cycles WHERE id = p_cycle;
  IF NOT FOUND THEN RAISE EXCEPTION 'SUIVI_CYCLE: cycle introuvable.' USING ERRCODE = 'P0001'; END IF;
  IF auth.uid() IS NULL OR NOT org.peut_gerer(c.entreprise_id) THEN
    RAISE EXCEPTION 'SUIVI_DROIT: seuls les gérants de l''entreprise écrivent un budget.' USING ERRCODE = '42501';
  END IF;
  IF c.reference_id IS NOT NULL THEN
    RAISE EXCEPTION 'SUIVI_DEJA_BUDGETE: ce cycle a déjà un budget.' USING ERRCODE = 'P0001';
  END IF;
  IF jsonb_typeof(p_lignes) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lignes) = 0 THEN
    RAISE EXCEPTION 'SUIVI_LIGNES: aucune ligne de budget.' USING ERRCODE = 'P0001';
  END IF;
  SELECT type_activite, speculation_code, recette_id, libelle, libre, site_principal_id INTO a FROM exploitation.activites WHERE id = c.activite_id;
  v_titre := left(a.libelle || ' · ' || c.nom, 160);

  PERFORM set_config('plan.creation_suivi', 'oui', true);
  INSERT INTO plan.projets (entreprise_id, titre, niveau, statut, nature) VALUES (c.entreprise_id, v_titre, 'etude', 'brouillon', 'suivi') RETURNING id INTO v_projet;
  PERFORM set_config('plan.creation_suivi', '', true);
  INSERT INTO plan.versions (entreprise_id, projet_id, numero, libelle) VALUES (c.entreprise_id, v_projet, 1, v_titre) RETURNING id INTO v_version;
  INSERT INTO plan.activites (entreprise_id, version_id, type_activite, speculation_code, recette_id, libelle, libre, taille, unite, site_id, activite_reelle_id)
  VALUES (c.entreprise_id, v_version, a.type_activite, a.speculation_code, a.recette_id, a.libelle, a.libre,
          CASE WHEN c.taille_valeur > 0 THEN c.taille_valeur END, left(c.taille_unite, 30), a.site_principal_id, c.activite_id)
  RETURNING id INTO v_activite;

  WITH ecrites AS (
    INSERT INTO plan.lignes (entreprise_id, version_id, activite_id, sens, type, libelle, unite, quantite, quantite_realiste, prix_unitaire, pertes, origine, ajustements, ordre)
    SELECT c.entreprise_id, v_version, v_activite, l.sens, COALESCE(l.type, 'autre'), l.libelle, l.unite, l.quantite,
           CASE WHEN l.sens = 'revenu' THEN l.quantite END, l.prix_unitaire, l.pertes, COALESCE(l.origine, 'estimation'), l.ajustements, COALESCE(l.ordre, 0)
    FROM jsonb_to_recordset(p_lignes) AS l(sens TEXT, type TEXT, libelle TEXT, unite TEXT, quantite NUMERIC, prix_unitaire NUMERIC, pertes NUMERIC, origine TEXT, ajustements JSONB, ordre INT)
    RETURNING id, sens, ajustements
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'sens', sens, 'cle', ajustements ->> 'cle')), '[]'::JSONB) INTO v_lignes FROM ecrites;

  -- Lancer puis figer : le prévu d'un cycle en cours ne bouge plus.
  UPDATE plan.versions SET statut = 'lance' WHERE id = v_version;
  UPDATE plan.projets SET statut = 'lance' WHERE id = v_projet;
  INSERT INTO plan.references (entreprise_id, projet_id, version_id) VALUES (c.entreprise_id, v_projet, v_version) RETURNING id INTO v_reference;
  UPDATE exploitation.cycles SET reference_id = v_reference WHERE id = p_cycle;
  RETURN jsonb_build_object('reference_id', v_reference, 'lignes', v_lignes);
END;
$$;
REVOKE ALL ON FUNCTION plan.creer_suivi(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION plan.creer_suivi(UUID, JSONB) TO authenticated, service_role;
