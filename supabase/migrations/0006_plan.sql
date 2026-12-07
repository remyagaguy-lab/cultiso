-- Cultiso, schéma socle v1 : 0006, le plan (le dossier de simulation, la référence, la prévision).
-- Remplace public.plans, public.plan_lignes, public.ateliers (côté projet), public.profil_porteur et public.business_plans.
-- Décision D3 : le simulateur est un dossier ; le fil guidé, l'écriture libre à Cultisia et la vue complète le remplissent.
-- Décision du 07/12 : une seule simulation gratuite par compte (socle.parametres.quota_projets_gratuits).

CREATE SCHEMA plan;
GRANT USAGE ON SCHEMA plan TO authenticated, service_role;

-- 1. Le projet : une simulation, pour une entreprise en projet ou existante.
CREATE TABLE plan.projets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 1 AND 160),
  niveau TEXT NOT NULL DEFAULT 'etude' CHECK (niveau IN ('express', 'etude', 'bancable')),
  statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon', 'calcule', 'reference', 'lance', 'archive')),
  part_dossier NUMERIC NOT NULL DEFAULT 0 CHECK (part_dossier >= 0 AND part_dossier <= 1),
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entreprise_id, id)
);
CREATE INDEX idx_projets_entreprise ON plan.projets (entreprise_id);
CREATE INDEX idx_projets_createur ON plan.projets (cree_par);
CREATE TRIGGER horodater BEFORE UPDATE ON plan.projets FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- Quota de simulations. Point d'extension : le domaine Compte remplacera plan.quota_projets (abonnements).
CREATE FUNCTION plan.quota_projets(p_user UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = plan AS $$
  SELECT socle.parametre_entier('quota_projets_gratuits', 1);
$$;

CREATE FUNCTION plan.projets_comptes(p_user UUID)
RETURNS INT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = plan, org AS $$
  SELECT count(*)::INT FROM plan.projets p JOIN org.entreprises e ON e.id = p.entreprise_id
  WHERE p.cree_par = p_user AND e.statut <> 'demo';
$$;

CREATE FUNCTION plan.verifier_quota()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan, org AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;  -- clé de service (démo, Studio)
  NEW.cree_par := auth.uid();  -- le compte ne choisit pas à qui la simulation est comptée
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
CREATE TRIGGER verifier_quota BEFORE INSERT ON plan.projets FOR EACH ROW EXECUTE FUNCTION plan.verifier_quota();

-- Le créateur d'une simulation ne se change pas depuis un compte, et elle ne quitte pas son entreprise.
CREATE FUNCTION plan.figer_rattachement()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.cree_par := OLD.cree_par;
    NEW.entreprise_id := OLD.entreprise_id;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER figer_rattachement BEFORE UPDATE OF cree_par, entreprise_id ON plan.projets
  FOR EACH ROW EXECUTE FUNCTION plan.figer_rattachement();

-- 2. Les versions (et variantes) d'un projet : chaque calcul est attaché à une version.
CREATE TABLE plan.versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  projet_id UUID NOT NULL,
  numero INT NOT NULL CHECK (numero > 0),
  variante_de UUID REFERENCES plan.versions(id) ON DELETE SET NULL,
  libelle TEXT,
  statut TEXT NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon', 'lance', 'archive')),
  revision INT NOT NULL DEFAULT 1 CHECK (revision > 0),  -- augmente à chaque recalcul
  generation JSONB,  -- ce que la génération a appliqué ; NULL tant que le budget n'est pas généré
  financement JSONB NOT NULL DEFAULT '{}',
  resultats JSONB,
  version_moteur TEXT,
  version_referentiel INT REFERENCES ref.versions(id),
  calcule_le TIMESTAMPTZ,
  figee BOOLEAN NOT NULL DEFAULT false,
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, projet_id) REFERENCES plan.projets(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (projet_id, numero),
  UNIQUE (entreprise_id, id)
);
CREATE TRIGGER horodater BEFORE UPDATE ON plan.versions FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- 3. Les hypothèses : le contenu du dossier, une valeur par clé, avec son origine (badge) et sa source.
CREATE TABLE plan.hypotheses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  version_id UUID NOT NULL,
  temps SMALLINT NOT NULL CHECK (temps BETWEEN 1 AND 6),
  cle TEXT NOT NULL CHECK (cle ~ '^[a-z0-9_.]+$'),
  valeur JSONB NOT NULL,
  unite TEXT REFERENCES ref.unites(code),
  origine TEXT NOT NULL CHECK (origine IN ('reference', 'estimation', 'terrain', 'atlas', 'saisie', 'cultisia')),
  source_id UUID REFERENCES ref.sources(id),
  confiance NUMERIC CHECK (confiance IS NULL OR (confiance >= 0 AND confiance <= 1)),
  confirmee BOOLEAN NOT NULL DEFAULT false,
  maj_par UUID DEFAULT auth.uid(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (version_id, cle)
);
CREATE TRIGGER horodater BEFORE UPDATE ON plan.hypotheses FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- 4. Le profil du porteur (temps 1) : terre, eau, apport, temps, compétences, ménage. Repris de la v0.3.
CREATE TABLE plan.profils_porteur (
  entreprise_id UUID PRIMARY KEY REFERENCES org.entreprises(id) ON DELETE CASCADE,
  terre_surface_ha NUMERIC, terre_statut TEXT, terre_piece TEXT, terre_duree_annees NUMERIC, terre_sol TEXT, terre_pente TEXT,
  terre_jachere BOOLEAN, terre_extension_possible BOOLEAN, terre_extension_ha NUMERIC,
  eau_source TEXT, eau_saison TEXT, eau_debit_m3_jour NUMERIC,
  epargne_fcfa NUMERIC, apport_especes_fcfa NUMERIC, apport_nature_fcfa NUMERIC,
  temps_engagement TEXT, temps_autre_activite TEXT, temps_heures_semaine NUMERIC,
  famille_actifs INT, famille_heures_semaine NUMERIC,
  competence_technique TEXT, competence_gestion TEXT, competence_vente TEXT,
  menage_personnes INT, menage_bouches INT, menage_cout_vie_annuel_fcfa NUMERIC, menage_revenus_exterieurs_annuels_fcfa NUMERIC,
  finalites TEXT[], avancement TEXT,
  sans_existant BOOLEAN NOT NULL DEFAULT false, sans_credit BOOLEAN NOT NULL DEFAULT false, inconnus TEXT[] NOT NULL DEFAULT '{}',
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON plan.profils_porteur FOR EACH ROW EXECUTE FUNCTION socle.horodater();

CREATE TABLE plan.existant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  categorie TEXT NOT NULL, libelle TEXT NOT NULL, quantite NUMERIC, etat TEXT, annee INT, valeur_estimee_fcfa NUMERIC,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE plan.credits_en_cours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  creancier TEXT CHECK (length(creancier) <= 120),
  capital_restant_fcfa NUMERIC CHECK (capital_restant_fcfa >= 0),
  mensualite_fcfa NUMERIC NOT NULL CHECK (mensualite_fcfa >= 0),
  mois_restants INT CHECK (mois_restants >= 0),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_existant_entreprise ON plan.existant (entreprise_id);
CREATE INDEX idx_credits_en_cours_entreprise ON plan.credits_en_cours (entreprise_id);

-- 5. Les activités simulées (une ou plusieurs par version), ex-« ateliers » côté projet.
CREATE TABLE plan.activites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  version_id UUID NOT NULL,
  type_activite TEXT NOT NULL CHECK (type_activite IN ('vegetal', 'animal', 'halieutique', 'transformation', 'services', 'negoce')),
  speculation_code TEXT,
  recette_id UUID REFERENCES ref.recettes(id),
  libelle TEXT NOT NULL,
  libre BOOLEAN NOT NULL DEFAULT false,
  taille NUMERIC CHECK (taille IS NULL OR taille > 0),
  unite TEXT CHECK (unite IS NULL OR length(unite) BETWEEN 1 AND 30),  -- unité d'échelle de la spéculation (ha, sujet...)
  date_demarrage DATE,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  activite_reelle_id UUID REFERENCES exploitation.activites(id) ON DELETE SET NULL,
  ordre INT NOT NULL DEFAULT 0,
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (entreprise_id, id)
);

-- 6. Les lignes du budget (charges, investissements, revenus), avec leur origine. Colonnes reprises de plan_lignes.
CREATE TABLE plan.lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  version_id UUID NOT NULL,
  activite_id UUID,
  sens TEXT NOT NULL CHECK (sens IN ('charge', 'revenu')),
  type TEXT NOT NULL,
  libelle TEXT NOT NULL,
  produit_id UUID REFERENCES ref.produits(id),
  unite TEXT,
  quantite NUMERIC,
  quantite_pessimiste NUMERIC, quantite_realiste NUMERIC, quantite_optimiste NUMERIC,
  prix_unitaire NUMERIC,
  frequence NUMERIC,
  base TEXT,
  cycles_par_an NUMERIC,
  nature TEXT,
  classe TEXT,
  duree_vie_ans NUMERIC,
  mois INT[],
  pertes NUMERIC,
  origine TEXT NOT NULL DEFAULT 'reference' CHECK (origine IN ('reference', 'estimation', 'terrain', 'atlas', 'saisie', 'cultisia', 'prix_marche')),
  modele_id UUID,
  ajustements JSONB,
  source_prix JSONB,
  champs_controle JSONB,
  ordre INT NOT NULL DEFAULT 0,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  -- Retirer une activité garde les lignes déjà générées.
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES plan.activites(entreprise_id, id) ON DELETE SET NULL (activite_id),
  UNIQUE (entreprise_id, id)
);
CREATE INDEX idx_lignes_version ON plan.lignes (version_id);
CREATE TRIGGER horodater BEFORE UPDATE ON plan.lignes FOR EACH ROW EXECUTE FUNCTION socle.horodater();

-- 7. Flux internes entre activités simulées (maïs -> provende -> poulets), valorisés au prix de cession.
CREATE TABLE plan.flux_internes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  version_id UUID NOT NULL,
  de_activite UUID NOT NULL,
  vers_activite UUID NOT NULL,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  prix_cession NUMERIC CHECK (prix_cession IS NULL OR prix_cession >= 0),
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, de_activite) REFERENCES plan.activites(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, vers_activite) REFERENCES plan.activites(entreprise_id, id) ON DELETE CASCADE,
  CHECK (de_activite <> vers_activite)
);

-- 8. Les exports produits (PDF, DOCX, XLSX), avec leurs mentions obligatoires.
CREATE TABLE plan.exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  version_id UUID NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('pdf_bancable', 'pdf_porteur', 'docx', 'xlsx', 'canvas', 'resume')),
  chemin TEXT NOT NULL,
  mentions JSONB NOT NULL,
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  CHECK (mentions ? 'version_moteur' AND mentions ? 'version_referentiel' AND mentions ? 'part_validee')
);

-- 9. La référence : la version figée présentée au financeur ; la prévision vivante la recalcule avec le réel.
CREATE TABLE plan.references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  projet_id UUID NOT NULL,
  version_id UUID NOT NULL UNIQUE,
  figee_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  figee_par UUID DEFAULT auth.uid(),
  empreinte TEXT,
  FOREIGN KEY (entreprise_id, projet_id) REFERENCES plan.projets(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, version_id) REFERENCES plan.versions(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (entreprise_id, id)
);
ALTER TABLE exploitation.cycles ADD CONSTRAINT cycle_reference_fk
  FOREIGN KEY (reference_id) REFERENCES plan.references(id) ON DELETE SET NULL;

CREATE TABLE plan.previsions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  reference_id UUID NOT NULL,
  calcule_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  version_moteur TEXT NOT NULL,
  entrees JSONB NOT NULL,
  resultats JSONB NOT NULL,
  FOREIGN KEY (entreprise_id, reference_id) REFERENCES plan.references(entreprise_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_previsions_reference ON plan.previsions (reference_id, calcule_le DESC);

-- Figer : la version devient non modifiable, avec ses hypothèses, activités, lignes et flux.
CREATE FUNCTION plan.figer_version()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan AS $$
BEGIN
  UPDATE plan.versions SET figee = true WHERE id = NEW.version_id;
  UPDATE plan.projets SET statut = 'reference' WHERE id = NEW.projet_id AND statut IN ('brouillon', 'calcule');
  PERFORM socle.publier('reference.figee', NEW.entreprise_id, 'reference', NEW.id, jsonb_build_object('version_id', NEW.version_id));
  RETURN NEW;
END;
$$;
CREATE TRIGGER figer AFTER INSERT ON plan.references FOR EACH ROW EXECUTE FUNCTION plan.figer_version();

CREATE FUNCTION plan.refuser_si_figee()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan AS $$
DECLARE
  v UUID := (to_jsonb(OLD) ->> CASE WHEN TG_TABLE_NAME = 'versions' THEN 'id' ELSE 'version_id' END)::UUID;
BEGIN
  IF TG_TABLE_NAME = 'versions' THEN
    -- Une version encore libre se modifie (c'est ainsi qu'on la fige).
    IF TG_OP = 'UPDATE' AND NOT (to_jsonb(OLD) ->> 'figee')::BOOLEAN THEN RETURN NEW; END IF;
    -- Suppression en cascade du projet (ou de l'entreprise) : le parent a déjà disparu, on laisse faire.
    IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM plan.projets WHERE id = (to_jsonb(OLD) ->> 'projet_id')::UUID) THEN
      RETURN OLD;
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM plan.versions WHERE id = v AND figee) THEN
    RAISE EXCEPTION 'VERSION_FIGEE: cette version est une référence, crée une nouvelle version pour la modifier.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER refuser_si_figee BEFORE UPDATE OR DELETE ON plan.versions FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_figee();
CREATE TRIGGER refuser_si_figee BEFORE UPDATE OR DELETE ON plan.hypotheses FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_figee();
CREATE TRIGGER refuser_si_figee BEFORE UPDATE OR DELETE ON plan.activites FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_figee();
CREATE TRIGGER refuser_si_figee BEFORE UPDATE OR DELETE ON plan.lignes FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_figee();
CREATE TRIGGER refuser_si_figee BEFORE UPDATE OR DELETE ON plan.flux_internes FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_figee();

CREATE FUNCTION plan.refuser_ajout_si_figee()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM plan.versions WHERE id = NEW.version_id AND figee) THEN
    RAISE EXCEPTION 'VERSION_FIGEE: cette version est une référence, crée une nouvelle version pour la modifier.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER refuser_ajout_si_figee BEFORE INSERT ON plan.hypotheses FOR EACH ROW EXECUTE FUNCTION plan.refuser_ajout_si_figee();
CREATE TRIGGER refuser_ajout_si_figee BEFORE INSERT ON plan.activites FOR EACH ROW EXECUTE FUNCTION plan.refuser_ajout_si_figee();
CREATE TRIGGER refuser_ajout_si_figee BEFORE INSERT ON plan.lignes FOR EACH ROW EXECUTE FUNCTION plan.refuser_ajout_si_figee();
CREATE TRIGGER refuser_ajout_si_figee BEFORE INSERT ON plan.flux_internes FOR EACH ROW EXECUTE FUNCTION plan.refuser_ajout_si_figee();
-- Une version lancée ou archivée garde son budget et ses hypothèses : on en ouvre une autre (« Et si ? »).
CREATE FUNCTION plan.refuser_si_lancee()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = plan AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM plan.versions WHERE id = (to_jsonb(COALESCE(NEW, OLD)) ->> 'version_id')::UUID AND statut <> 'brouillon') THEN
    RAISE EXCEPTION 'VERSION_FIGEE: ce plan est lancé ou archivé, duplique-le pour tester une variante.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER refuser_si_lancee BEFORE INSERT OR UPDATE OR DELETE ON plan.hypotheses FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_lancee();
CREATE TRIGGER refuser_si_lancee BEFORE INSERT OR UPDATE OR DELETE ON plan.lignes FOR EACH ROW EXECUTE FUNCTION plan.refuser_si_lancee();
CREATE TRIGGER auditer AFTER INSERT OR UPDATE OR DELETE ON plan.references FOR EACH ROW EXECUTE FUNCTION socle.auditer();

-- 10. Sécurité : le plan relève de la direction (propriétaire, gérant, comptable en lecture, conseiller en lecture).
CREATE FUNCTION plan.peut_lire(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT org.peut_voir_gestion(p_entreprise) OR org.role_effectif(p_entreprise) = 'conseiller';
$$;
REVOKE ALL ON FUNCTION plan.peut_lire(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION plan.peut_lire(UUID) TO authenticated, service_role;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['projets', 'versions', 'hypotheses', 'profils_porteur', 'existant', 'credits_en_cours', 'activites', 'lignes',
    'flux_internes', 'exports', 'references', 'previsions'] LOOP
    EXECUTE format('ALTER TABLE plan.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY lecture ON plan.%I FOR SELECT TO authenticated USING (plan.peut_lire(entreprise_id))', t);
    IF t NOT IN ('previsions') THEN
      EXECUTE format('CREATE POLICY ecriture ON plan.%I FOR ALL TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id))', t);
    END IF;
  END LOOP;
END $$;
-- Les prévisions sont écrites par les moteurs (clé de service), jamais par l'écran.

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA plan TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON plan.previsions FROM authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA plan TO service_role;
