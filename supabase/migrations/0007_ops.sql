-- Cultiso, schéma socle v1 : 0007, les opérations (le réel) et le flux de matière.
-- Remplace ops.operations, ops.taches, ops.fiches_tache et public.transactions.
-- Décision D2 : produits, lots, stocks et mouvements relient végétal, animal, halieutique, transformation, services,
-- négoce et vente. Une saisie = une opération typée + des quantités ; le stock et la trésorerie en sont déduits.

CREATE SCHEMA IF NOT EXISTS ops;
GRANT USAGE ON SCHEMA ops TO authenticated, service_role;

-- 1. Tiers : clients, fournisseurs, prestataires, financeurs.
CREATE TABLE ops.tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  type_tiers TEXT NOT NULL CHECK (type_tiers IN ('client', 'fournisseur', 'prestataire', 'financeur', 'autre')),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 1 AND 160),
  telephone TEXT,
  ville TEXT,
  note TEXT,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entreprise_id, id)
);

-- 2. Comptes de trésorerie : caisse, mobile money, banque.
CREATE TABLE ops.comptes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  type_compte TEXT NOT NULL CHECK (type_compte IN ('caisse', 'mobile_money', 'banque')),
  devise CHAR(3) NOT NULL DEFAULT 'XOF',
  solde_initial NUMERIC NOT NULL DEFAULT 0,
  ouvert_le DATE NOT NULL DEFAULT current_date,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entreprise_id, id)
);

-- 3. Lots : une quantité identifiée d'un produit, avec son origine (traçabilité).
CREATE TABLE ops.lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  code TEXT NOT NULL,
  origine TEXT NOT NULL CHECK (origine IN ('recolte', 'production', 'achat', 'transformation', 'stock_initial')),
  cycle_id UUID,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  lot_parent_id UUID REFERENCES ops.lots(id) ON DELETE SET NULL,
  date_peremption DATE,
  clos BOOLEAN NOT NULL DEFAULT false,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, cycle_id) REFERENCES exploitation.cycles(entreprise_id, id) ON DELETE SET NULL (cycle_id),
  UNIQUE (entreprise_id, code),
  UNIQUE (entreprise_id, id)
);

-- 4. Ventes et achats (en-têtes et lignes). Les encaissements et paiements sont des opérations liées.
CREATE TABLE ops.ventes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  client_id UUID,
  date_vente DATE NOT NULL DEFAULT current_date,
  canal TEXT NOT NULL DEFAULT 'marche_local' CHECK (canal IN ('marche_local', 'client_direct', 'boutique', 'cooperative', 'export', 'autre')),
  statut TEXT NOT NULL DEFAULT 'commandee' CHECK (statut IN ('devis', 'commandee', 'livree', 'facturee', 'payee', 'annulee')),
  echeance DATE,
  numero TEXT,
  note TEXT,
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, client_id) REFERENCES ops.tiers(entreprise_id, id) ON DELETE SET NULL (client_id),
  UNIQUE (entreprise_id, id)
);
CREATE TABLE ops.vente_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  vente_id UUID NOT NULL,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  lot_id UUID,
  activite_id UUID,
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  prix_unitaire NUMERIC NOT NULL CHECK (prix_unitaire >= 0),
  FOREIGN KEY (entreprise_id, vente_id) REFERENCES ops.ventes(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, lot_id) REFERENCES ops.lots(entreprise_id, id),
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES exploitation.activites(entreprise_id, id) ON DELETE SET NULL (activite_id)
);
CREATE TABLE ops.achats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  fournisseur_id UUID,
  date_achat DATE NOT NULL DEFAULT current_date,
  statut TEXT NOT NULL DEFAULT 'commande' CHECK (statut IN ('commande', 'recu', 'paye', 'annule')),
  echeance DATE,
  note TEXT,
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, fournisseur_id) REFERENCES ops.tiers(entreprise_id, id) ON DELETE SET NULL (fournisseur_id),
  UNIQUE (entreprise_id, id)
);
CREATE TABLE ops.achat_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  achat_id UUID NOT NULL,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  activite_id UUID,
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  prix_unitaire NUMERIC NOT NULL CHECK (prix_unitaire >= 0),
  FOREIGN KEY (entreprise_id, achat_id) REFERENCES ops.achats(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES exploitation.activites(entreprise_id, id) ON DELETE SET NULL (activite_id)
);

-- 5. Tâches (le prévu) et leurs fiches d'étape. Repris de la v0.3.
CREATE TABLE ops.taches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  activite_id UUID NOT NULL,
  cycle_id UUID,
  ordre INT NOT NULL DEFAULT 0,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 1 AND 200),
  categorie TEXT,
  debut DATE,
  duree_jours INT CHECK (duree_jours IS NULL OR duree_jours >= 0),
  etat TEXT NOT NULL DEFAULT 'a_faire' CHECK (etat IN ('a_faire', 'en_cours', 'faite', 'reportee', 'annulee')),
  terminee_le TIMESTAMPTZ,
  criticite TEXT NOT NULL DEFAULT 'normale' CHECK (criticite IN ('normale', 'importante', 'critique')),
  assigne_a UUID,
  plan_ligne_id UUID REFERENCES plan.lignes(id) ON DELETE SET NULL,
  etape_ref_id UUID,
  recurrence JSONB,
  note TEXT,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES exploitation.activites(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, cycle_id) REFERENCES exploitation.cycles(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (entreprise_id, id)
);
CREATE INDEX idx_taches_cycle ON ops.taches (cycle_id, debut);
CREATE INDEX idx_taches_assigne ON ops.taches (assigne_a, etat);

CREATE TABLE ops.fiches_tache (
  tache_id UUID PRIMARY KEY REFERENCES ops.taches(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  statut_contenu ref.statut_validation NOT NULL DEFAULT 'brouillon_ia',
  produit_et_dose_bloques BOOLEAN NOT NULL DEFAULT true,
  action TEXT, interet TEXT, erreurs TEXT, indicateur TEXT, materiel TEXT,
  fiche_ref_id UUID,
  source TEXT,
  valide_par UUID,
  valide_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Le journal : une opération typée (ref.types_operation) et ses quantités structurées.
CREATE TABLE ops.operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  type_operation TEXT NOT NULL REFERENCES ref.types_operation(code),
  date_operation DATE NOT NULL DEFAULT current_date,
  libelle TEXT NOT NULL CHECK (length(libelle) BETWEEN 1 AND 200),
  montant NUMERIC CHECK (montant IS NULL OR montant >= 0),
  compte_id UUID,
  compte_destination_id UUID,
  activite_id UUID,
  cycle_id UUID,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  tache_id UUID,
  plan_ligne_id UUID REFERENCES plan.lignes(id) ON DELETE SET NULL,
  tiers_id UUID,
  vente_id UUID,
  achat_id UUID,
  statut TEXT NOT NULL DEFAULT 'confirmee' CHECK (statut IN ('a_confirmer', 'confirmee', 'annulee')),
  source TEXT NOT NULL DEFAULT 'formulaire' CHECK (source IN ('formulaire', 'voix', 'photo', 'tache', 'import', 'cultisia', 'capteur', 'demo')),
  piece_chemin TEXT,
  saisi_par UUID DEFAULT auth.uid(),
  note TEXT,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, compte_id) REFERENCES ops.comptes(entreprise_id, id),
  FOREIGN KEY (entreprise_id, compte_destination_id) REFERENCES ops.comptes(entreprise_id, id),
  FOREIGN KEY (entreprise_id, activite_id) REFERENCES exploitation.activites(entreprise_id, id) ON DELETE SET NULL (activite_id),
  FOREIGN KEY (entreprise_id, cycle_id) REFERENCES exploitation.cycles(entreprise_id, id) ON DELETE SET NULL (cycle_id),
  FOREIGN KEY (entreprise_id, tache_id) REFERENCES ops.taches(entreprise_id, id) ON DELETE SET NULL (tache_id),
  FOREIGN KEY (entreprise_id, tiers_id) REFERENCES ops.tiers(entreprise_id, id) ON DELETE SET NULL (tiers_id),
  FOREIGN KEY (entreprise_id, vente_id) REFERENCES ops.ventes(entreprise_id, id) ON DELETE SET NULL (vente_id),
  FOREIGN KEY (entreprise_id, achat_id) REFERENCES ops.achats(entreprise_id, id) ON DELETE SET NULL (achat_id),
  UNIQUE (entreprise_id, id)
);
CREATE INDEX idx_operations_entreprise_date ON ops.operations (entreprise_id, date_operation DESC);
CREATE INDEX idx_operations_cycle ON ops.operations (cycle_id);
CREATE INDEX idx_operations_vente ON ops.operations (vente_id) WHERE vente_id IS NOT NULL;

CREATE TABLE ops.quantites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  operation_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('entree', 'sortie', 'mesure')),
  grandeur TEXT NOT NULL CHECK (grandeur ~ '^[a-z_]+$'),
  valeur NUMERIC NOT NULL,
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  produit_id UUID REFERENCES ref.produits(id),
  lot_id UUID,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  valeur_fcfa NUMERIC CHECK (valeur_fcfa IS NULL OR valeur_fcfa >= 0),
  FOREIGN KEY (entreprise_id, operation_id) REFERENCES ops.operations(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, lot_id) REFERENCES ops.lots(entreprise_id, id),
  CHECK (role = 'mesure' OR (produit_id IS NOT NULL AND valeur > 0))
);
CREATE INDEX idx_quantites_operation ON ops.quantites (operation_id);

-- 7. Mouvements de stock : déduits des quantités d'entrée et de sortie. Le stock est la somme des mouvements.
CREATE TABLE ops.mouvements_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  quantite_id UUID NOT NULL UNIQUE REFERENCES ops.quantites(id) ON DELETE CASCADE,
  operation_id UUID NOT NULL,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  lot_id UUID,
  site_id UUID REFERENCES exploitation.sites(id) ON DELETE SET NULL,
  quantite NUMERIC NOT NULL CHECK (quantite <> 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  quantite_base NUMERIC NOT NULL,
  unite_base TEXT NOT NULL,
  valeur_fcfa NUMERIC,
  date_mouvement DATE NOT NULL,
  FOREIGN KEY (entreprise_id, operation_id) REFERENCES ops.operations(entreprise_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_mouvements_produit ON ops.mouvements_stock (entreprise_id, produit_id, lot_id);

CREATE FUNCTION ops.deduire_mouvement()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ops, ref AS $$
DECLARE
  op RECORD;
  u RECORD;
BEGIN
  IF NEW.role = 'mesure' THEN RETURN NEW; END IF;
  SELECT o.date_operation, o.statut, o.site_id INTO op FROM ops.operations o WHERE o.id = NEW.operation_id;
  IF op.statut = 'annulee' THEN RETURN NEW; END IF;
  SELECT facteur_base, unite_base INTO u FROM ref.unites WHERE code = NEW.unite;
  INSERT INTO ops.mouvements_stock (entreprise_id, quantite_id, operation_id, produit_id, lot_id, site_id, quantite, unite,
                                    quantite_base, unite_base, valeur_fcfa, date_mouvement)
  VALUES (NEW.entreprise_id, NEW.id, NEW.operation_id, NEW.produit_id, NEW.lot_id, COALESCE(NEW.site_id, op.site_id),
          CASE NEW.role WHEN 'entree' THEN NEW.valeur ELSE -NEW.valeur END, NEW.unite,
          CASE NEW.role WHEN 'entree' THEN NEW.valeur ELSE -NEW.valeur END * u.facteur_base, u.unite_base,
          NEW.valeur_fcfa, op.date_operation);
  RETURN NEW;
END;
$$;
CREATE TRIGGER deduire_mouvement AFTER INSERT ON ops.quantites FOR EACH ROW EXECUTE FUNCTION ops.deduire_mouvement();

-- Une opération annulée retire ses mouvements (on n'efface jamais l'opération : elle reste au journal).
CREATE FUNCTION ops.annuler_mouvements()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ops AS $$
BEGIN
  IF NEW.statut = 'annulee' AND OLD.statut <> 'annulee' THEN
    DELETE FROM ops.mouvements_stock WHERE operation_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER annuler_mouvements AFTER UPDATE OF statut ON ops.operations FOR EACH ROW EXECUTE FUNCTION ops.annuler_mouvements();

-- 8. Vues calculées : stock, trésorerie, créances, dettes.
CREATE VIEW ops.stocks WITH (security_invoker = true) AS
SELECT m.entreprise_id, m.produit_id, p.nom AS produit_nom, m.lot_id, m.site_id, m.unite_base,
       sum(m.quantite_base) AS quantite_base, sum(COALESCE(m.valeur_fcfa, 0) * sign(m.quantite)) AS valeur_fcfa
FROM ops.mouvements_stock m JOIN ref.produits p ON p.id = m.produit_id
GROUP BY m.entreprise_id, m.produit_id, p.nom, m.lot_id, m.site_id, m.unite_base;

CREATE VIEW ops.tresorerie WITH (security_invoker = true) AS
SELECT c.entreprise_id, c.id AS compte_id, c.nom, c.type_compte,
       c.solde_initial
       + COALESCE(sum(o.montant * t.sens_tresorerie) FILTER (WHERE o.compte_id = c.id), 0)
       + COALESCE(sum(o.montant) FILTER (WHERE o.type_operation = 'transfert_tresorerie' AND o.compte_destination_id = c.id), 0)
       - COALESCE(sum(o.montant) FILTER (WHERE o.type_operation = 'transfert_tresorerie' AND o.compte_id = c.id), 0) AS solde
FROM ops.comptes c
LEFT JOIN ops.operations o ON o.entreprise_id = c.entreprise_id AND o.statut = 'confirmee'
  AND (o.compte_id = c.id OR o.compte_destination_id = c.id)
LEFT JOIN ref.types_operation t ON t.code = o.type_operation
GROUP BY c.entreprise_id, c.id, c.nom, c.type_compte, c.solde_initial;

CREATE VIEW ops.creances WITH (security_invoker = true) AS
SELECT v.entreprise_id, v.id AS vente_id, v.client_id, v.date_vente, v.echeance, v.statut,
       COALESCE((SELECT sum(l.quantite * l.prix_unitaire) FROM ops.vente_lignes l WHERE l.vente_id = v.id), 0) AS montant_du,
       COALESCE((SELECT sum(o.montant) FROM ops.operations o WHERE o.vente_id = v.id AND o.statut = 'confirmee'
                 AND o.type_operation IN ('vente', 'encaissement', 'recette')), 0) AS montant_encaisse
FROM ops.ventes v WHERE v.statut <> 'annulee';

CREATE VIEW ops.dettes WITH (security_invoker = true) AS
SELECT a.entreprise_id, a.id AS achat_id, a.fournisseur_id, a.date_achat, a.echeance, a.statut,
       COALESCE((SELECT sum(l.quantite * l.prix_unitaire) FROM ops.achat_lignes l WHERE l.achat_id = a.id), 0) AS montant_du,
       COALESCE((SELECT sum(o.montant) FROM ops.operations o WHERE o.achat_id = a.id AND o.statut = 'confirmee'
                 AND o.type_operation IN ('achat', 'decaissement', 'depense')), 0) AS montant_paye
FROM ops.achats a WHERE a.statut <> 'annule';

-- 9. Échéances de prêt : issues du plan de financement au lancement, payées par une opération « remboursement ».
CREATE TABLE ops.echeances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  financeur_id UUID,
  reference_id UUID REFERENCES plan.references(id) ON DELETE SET NULL,
  date_echeance DATE NOT NULL,
  capital NUMERIC NOT NULL DEFAULT 0 CHECK (capital >= 0),
  interet NUMERIC NOT NULL DEFAULT 0 CHECK (interet >= 0),
  operation_id UUID,
  FOREIGN KEY (entreprise_id, financeur_id) REFERENCES ops.tiers(entreprise_id, id) ON DELETE SET NULL (financeur_id),
  FOREIGN KEY (entreprise_id, operation_id) REFERENCES ops.operations(entreprise_id, id) ON DELETE SET NULL (operation_id)
);

-- 10. Horodatage, événements, audit.
CREATE TRIGGER horodater BEFORE UPDATE ON ops.tiers FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER horodater BEFORE UPDATE ON ops.ventes FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER horodater BEFORE UPDATE ON ops.achats FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER horodater BEFORE UPDATE ON ops.taches FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER horodater BEFORE UPDATE ON ops.fiches_tache FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER horodater BEFORE UPDATE ON ops.operations FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER publier AFTER INSERT OR UPDATE OF statut, montant ON ops.operations
  FOR EACH ROW EXECUTE FUNCTION socle.publier_changement('operation');
CREATE TRIGGER publier AFTER INSERT OR UPDATE OF statut ON ops.ventes
  FOR EACH ROW EXECUTE FUNCTION socle.publier_changement('vente');
CREATE TRIGGER publier AFTER UPDATE OF etat ON ops.taches
  FOR EACH ROW EXECUTE FUNCTION socle.publier_changement('tache');
CREATE TRIGGER auditer AFTER UPDATE OR DELETE ON ops.operations FOR EACH ROW EXECUTE FUNCTION socle.auditer();

-- 11. Sécurité par ligne.
-- Lecture : direction et démo ; chefs d'équipe et ouvriers sur leurs activités. Écriture : peut_saisir sur l'activité.
DO $$
DECLARE t TEXT;
BEGIN
  -- Tables rattachées à une activité.
  FOREACH t IN ARRAY ARRAY['taches', 'operations'] LOOP
    EXECUTE format('ALTER TABLE ops.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY lecture ON ops.%I FOR SELECT TO authenticated USING (org.voit_activite(entreprise_id, activite_id))', t);
    EXECUTE format('CREATE POLICY ecriture ON ops.%I FOR ALL TO authenticated USING (org.peut_saisir(entreprise_id, activite_id)) WITH CHECK (org.peut_saisir(entreprise_id, activite_id))', t);
  END LOOP;
  -- Tables de l'entreprise entière (argent, tiers, stock) : direction seulement.
  FOREACH t IN ARRAY ARRAY['tiers', 'comptes', 'lots', 'ventes', 'vente_lignes', 'achats', 'achat_lignes', 'echeances', 'fiches_tache'] LOOP
    EXECUTE format('ALTER TABLE ops.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY lecture ON ops.%I FOR SELECT TO authenticated USING (org.peut_voir_gestion(entreprise_id))', t);
    EXECUTE format('CREATE POLICY ecriture ON ops.%I FOR ALL TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id))', t);
  END LOOP;
END $$;

-- Les quantités suivent leur opération ; les mouvements sont écrits par le déclencheur seulement.
ALTER TABLE ops.quantites ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON ops.quantites FOR SELECT TO authenticated USING (EXISTS (
  SELECT 1 FROM ops.operations o WHERE o.id = operation_id));
CREATE POLICY ecriture ON ops.quantites FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM ops.operations o WHERE o.id = operation_id AND org.peut_saisir(o.entreprise_id, o.activite_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM ops.operations o WHERE o.id = operation_id AND o.entreprise_id = quantites.entreprise_id
                      AND org.peut_saisir(o.entreprise_id, o.activite_id)));

ALTER TABLE ops.mouvements_stock ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON ops.mouvements_stock FOR SELECT TO authenticated USING (org.peut_voir_gestion(entreprise_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ops TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON ops.mouvements_stock FROM authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA ops TO service_role;
