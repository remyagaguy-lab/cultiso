-- Reprise additive des anciennes tables public vers le socle v1.
-- Les tables public restent en place et ne sont ni renommées, ni vidées, ni supprimées.

DO $migration$
DECLARE
  v_table TEXT;
  v_has_rows BOOLEAN;
BEGIN
  -- Les tables métier de l'ancien modèle ne sont pas encore reprises dans le nouveau modèle.
  -- Tant qu'elles sont vides, la bascule est sûre ; sinon on arrête au lieu de laisser des
  -- données de compte dans l'ancien modèle sans chemin de reprise.
  FOREACH v_table IN ARRAY ARRAY[
    'business_plans', 'cultisos', 'transactions', 'cultiso_members',
    'chat_sessions', 'chat_messages', 'ateliers', 'contexte_terrain', 'plans',
    'plan_lignes', 'profil_porteur', 'profil_existant', 'profil_credits'
  ] LOOP
    IF to_regclass(format('public.%I', v_table)) IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I)', v_table) INTO v_has_rows;
      IF v_has_rows THEN
        RAISE EXCEPTION 'Reprise interrompue : public.% contient des données métier à mapper avant la bascule.', v_table;
      END IF;
    END IF;
  END LOOP;

  -- Les sources RAG sont reprises ensemble. Une installation locale vierge n'a aucune table
  -- legacy et passe donc sans action ; un corpus partiel est considéré comme une erreur.
  IF to_regclass('public.savoir_documents') IS NOT NULL
     AND to_regclass('public.savoir_morceaux') IS NOT NULL
     AND to_regclass('public.savoir_lexemes') IS NOT NULL
     AND to_regclass('public.savoir_mots_vides') IS NOT NULL THEN
    INSERT INTO ia.savoir_mots_vides (lexeme)
    SELECT lexeme FROM public.savoir_mots_vides
    ON CONFLICT (lexeme) DO NOTHING;

    INSERT INTO ia.savoir_documents (
      id, titre, auteurs, annee, domaine, sous_domaine, type, langue,
      contexte_geo, pertinence, droits, sha256, empreinte, nb_morceaux, charge_le
    )
    SELECT
      id, titre, auteurs, annee, domaine, sous_domaine, type, langue,
      contexte_geo, pertinence, droits, sha256, empreinte, nb_morceaux, charge_le
    FROM public.savoir_documents
    ON CONFLICT (id) DO UPDATE SET
      titre = EXCLUDED.titre,
      auteurs = EXCLUDED.auteurs,
      annee = EXCLUDED.annee,
      domaine = EXCLUDED.domaine,
      sous_domaine = EXCLUDED.sous_domaine,
      type = EXCLUDED.type,
      langue = EXCLUDED.langue,
      contexte_geo = EXCLUDED.contexte_geo,
      pertinence = EXCLUDED.pertinence,
      droits = EXCLUDED.droits,
      sha256 = EXCLUDED.sha256,
      empreinte = EXCLUDED.empreinte,
      nb_morceaux = EXCLUDED.nb_morceaux,
      charge_le = EXCLUDED.charge_le;

    INSERT INTO ia.savoir_morceaux (
      id, doc_id, rang, section, pages, contexte, texte, embedding
    ) OVERRIDING SYSTEM VALUE
    SELECT id, doc_id, rang, section, pages, contexte, texte, embedding
    FROM public.savoir_morceaux
    ON CONFLICT (id) DO UPDATE SET
      doc_id = EXCLUDED.doc_id,
      rang = EXCLUDED.rang,
      section = EXCLUDED.section,
      pages = EXCLUDED.pages,
      contexte = EXCLUDED.contexte,
      texte = EXCLUDED.texte,
      embedding = EXCLUDED.embedding;

    INSERT INTO ia.savoir_lexemes (lexeme, nb)
    SELECT lexeme, nb FROM public.savoir_lexemes
    ON CONFLICT (lexeme) DO UPDATE SET nb = EXCLUDED.nb;

    IF EXISTS (
      SELECT 1 FROM public.savoir_documents source
      LEFT JOIN ia.savoir_documents cible ON cible.id = source.id
      WHERE cible.id IS NULL
    ) OR EXISTS (
      SELECT 1 FROM public.savoir_morceaux source
      LEFT JOIN ia.savoir_morceaux cible ON cible.id = source.id
      WHERE cible.id IS NULL
    ) THEN
      RAISE EXCEPTION 'Reprise RAG incomplète : un document ou un morceau source manque dans ia.';
    END IF;

    PERFORM setval(
      pg_get_serial_sequence('ia.savoir_morceaux', 'id'),
      COALESCE((SELECT max(id) FROM ia.savoir_morceaux), 1),
      EXISTS (SELECT 1 FROM ia.savoir_morceaux)
    );
  ELSIF to_regclass('public.savoir_documents') IS NOT NULL
     OR to_regclass('public.savoir_morceaux') IS NOT NULL
     OR to_regclass('public.savoir_lexemes') IS NOT NULL
     OR to_regclass('public.savoir_mots_vides') IS NOT NULL THEN
    RAISE EXCEPTION 'Reprise RAG interrompue : les quatre tables public.savoir_* doivent être présentes ensemble.';
  END IF;

  -- Les anciennes tables de référence Cultiplan restent conservées dans public. Les lignes
  -- absentes des nouveaux référentiels sont ajoutées par leur clé métier, sans écraser les
  -- versions déjà présentes dans ref.
  IF to_regclass('public.cultiplan_crops') IS NOT NULL THEN
    INSERT INTO ref.cultiplan_crops (
      id, slug, name, base_temperature_c, upper_temperature_c,
      reference_harvest_index_pct, water_productivity_normalized
    )
    SELECT
      id, slug, name, base_temperature_c, upper_temperature_c,
      reference_harvest_index_pct, water_productivity_normalized
    FROM public.cultiplan_crops
    ON CONFLICT (slug) DO NOTHING;
  END IF;

  IF to_regclass('public.cultiplan_soils') IS NOT NULL THEN
    INSERT INTO ref.cultiplan_soils (
      id, slug, name, curve_number, saturation_vol_pct,
      field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day
    )
    SELECT
      id, slug, name, curve_number, saturation_vol_pct,
      field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day
    FROM public.cultiplan_soils
    ON CONFLICT (slug) DO NOTHING;
  END IF;

  IF to_regclass('public.cultiplan_zae_togo') IS NOT NULL THEN
    INSERT INTO ref.cultiplan_zae_togo (
      id, zone_id, name, description, rainfall_min_mm, rainfall_max_mm, created_at
    )
    SELECT
      id, zone_id, name, description, rainfall_min_mm, rainfall_max_mm, created_at
    FROM public.cultiplan_zae_togo
    ON CONFLICT (zone_id) DO NOTHING;
  END IF;

  -- Le catalogue de prix historique est réconcilié avec le catalogue unique et le modèle
  -- prix v1. Les unités absentes sur les anciens relevés viennent de l'unité par défaut du
  -- produit ; les unités locales/non standard restent distinctes et sans conversion inventée.
  IF to_regclass('public.products') IS NOT NULL
     AND to_regclass('public.price_records') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.products
      WHERE name IS NULL OR btrim(name) = '' OR default_unit IS NULL OR btrim(default_unit) = ''
    ) THEN
      RAISE EXCEPTION 'Reprise prix interrompue : un produit n’a ni nom ni unité par défaut.';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.price_records pr
      LEFT JOIN public.products p ON p.id = pr.product_id
      WHERE p.id IS NULL OR pr.price IS NULL OR pr.price <= 0 OR pr.record_date IS NULL
         OR pr.source IS NULL OR btrim(pr.source) = ''
         OR coalesce(upper(btrim(pr.currency)), '') <> 'FCFA'
         OR coalesce(lower(btrim(pr.country)), '') <> 'togo'
    ) THEN
      RAISE EXCEPTION 'Reprise prix interrompue : relevé orphelin, incomplet, devise ou pays non mappé.';
    END IF;

    CREATE TEMP TABLE cultiso_legacy_unite_map ON COMMIT DROP AS
    WITH libelles AS (
      SELECT DISTINCT btrim(default_unit) AS libelle FROM public.products
      UNION
      SELECT DISTINCT btrim(unit) FROM public.price_records WHERE unit IS NOT NULL AND btrim(unit) <> ''
    )
    SELECT libelle,
      CASE lower(libelle)
        WHEN 'kg' THEN 'kg'
        WHEN 'ha' THEN 'ha'
        WHEN 'bol' THEN 'bol'
        WHEN 'panier' THEN 'panier'
        WHEN 'tete' THEN 'tete'
        WHEN 'tête' THEN 'tete'
        WHEN 'unite' THEN 'unite'
        WHEN 'unité' THEN 'unite'
        WHEN 'litre' THEN 'l'
        ELSE 'legacy_unite_' || md5(libelle)
      END AS code
    FROM libelles;

    INSERT INTO ref.unites (code, libelle, grandeur, facteur_base, unite_base)
    SELECT code, libelle, 'unite', 1, code
    FROM cultiso_legacy_unite_map
    WHERE code LIKE 'legacy_unite_%'
    ON CONFLICT (code) DO NOTHING;

    INSERT INTO ref.sources (code, nom, usage_commercial, note)
    VALUES (
      'legacy_public_products',
      'Catalogue historique public.products',
      NULL,
      'Licence et validation commerciale non vérifiées ; source historique conservée dans public.products.'
    )
    ON CONFLICT (code) DO NOTHING;

    INSERT INTO ref.sources (code, nom, usage_commercial, note)
    SELECT DISTINCT
      'legacy_prix_' || md5(btrim(source)),
      btrim(source),
      NULL::BOOLEAN,
      'Source historique importée depuis public.price_records ; licence et validation commerciale non vérifiées.'
    FROM public.price_records
    ON CONFLICT (code) DO NOTHING;

    INSERT INTO ref.produits (
      id, code, nom, categorie, unite_defaut, statut, source_id, cree_le, maj_le
    )
    SELECT
      p.id,
      'legacy_' || replace(p.id::text, '-', ''),
      p.name,
      CASE upper(btrim(p.category))
        WHEN 'BÉTAIL' THEN 'produit_animal'
        WHEN 'CEREALE' THEN 'produit_vegetal'
        WHEN 'LÉGUMINEUSE' THEN 'produit_vegetal'
        WHEN 'MARAÎCHER' THEN 'produit_vegetal'
        WHEN 'INTRANT' THEN 'intrant'
        WHEN 'SEMENCE' THEN 'intrant'
        WHEN 'PRODUIT ALIMENTAIRE' THEN 'produit_transforme'
        WHEN 'SERVICE AGRICOLE' THEN 'service'
        WHEN 'CHARGE FIXE' THEN 'service'
        ELSE 'autre'
      END,
      unite.code,
      'a_valider',
      source_catalogue.id,
      p.created_at,
      p.updated_at
    FROM public.products p
    JOIN cultiso_legacy_unite_map unite ON unite.libelle = btrim(p.default_unit)
    CROSS JOIN ref.sources source_catalogue
    WHERE source_catalogue.code = 'legacy_public_products'
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO prix.releves (
      id, produit_id, pays, prix, devise, unite, circuit, date_releve,
      source_id, contributeur, statut, fiabilite, texte_brut, cree_le
    )
    SELECT
      pr.id,
      pr.product_id,
      'TG',
      pr.price,
      'XOF',
      unite.code,
      CASE WHEN lower(btrim(coalesce(pr.location, ''))) IN ('bord-champ', 'bord champ')
        THEN 'bord_champ' ELSE NULL END,
      pr.record_date,
      source_prix.id,
      NULL::UUID,
      'propose',
      NULL::NUMERIC,
      concat_ws(E'\n\n', pr.raw_text,
        CASE WHEN pr.location IS NOT NULL THEN '[Lieu historique] ' || pr.location END),
      pr.created_at
    FROM public.price_records pr
    JOIN public.products p ON p.id = pr.product_id
    JOIN cultiso_legacy_unite_map unite
      ON unite.libelle = btrim(coalesce(nullif(btrim(pr.unit), ''), p.default_unit))
    JOIN ref.sources source_prix ON source_prix.code = 'legacy_prix_' || md5(btrim(pr.source))
    ON CONFLICT (id) DO NOTHING;

    IF EXISTS (
      SELECT 1 FROM public.products source
      LEFT JOIN ref.produits cible ON cible.id = source.id
      WHERE cible.id IS NULL
    ) OR EXISTS (
      SELECT 1 FROM public.price_records source
      LEFT JOIN prix.releves cible ON cible.id = source.id
      WHERE cible.id IS NULL
    ) THEN
      RAISE EXCEPTION 'Reprise prix incomplète : un produit ou relevé source manque dans les nouveaux schémas.';
    END IF;
  ELSIF to_regclass('public.products') IS NOT NULL
     OR to_regclass('public.price_records') IS NOT NULL THEN
    RAISE EXCEPTION 'Reprise prix interrompue : public.products et public.price_records doivent être présentes ensemble.';
  END IF;
END;
$migration$;
