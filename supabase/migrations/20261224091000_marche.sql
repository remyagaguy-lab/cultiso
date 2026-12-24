-- Cultiso, lot 1 du développement complet : le Marché réel (offres, commandes, réception).
-- Références : CARTE-INTERACTIONS-ECOSYSTEME-2026-12-22.md §6.1, §6.3 ; TYPES-UTILISATEURS-ET-LIVRAISON.md §4.
-- Remplace la proposition archivée 20261203100000_marche_ecosysteme_socle.sql.
-- PAS appliqué en ligne : attend le feu vert de Remyaga. Même appliqué, tout reste fermé par les drapeaux.
--
-- Trois règles :
--   1. une offre vient d'un lot réel ou d'une récolte prévue, jamais d'un stock ressaisi ;
--   2. la jauge (réservé <= publié) est tenue par la base, pas par l'écran ;
--   3. Cultiso ne garde pas l'argent : la commande suit l'état du paiement, elle n'encaisse rien.

CREATE SCHEMA marche;
GRANT USAGE ON SCHEMA marche TO anon, authenticated, service_role;

INSERT INTO socle.parametres (cle, valeur, note) VALUES
  ('marche_ecart_pesee_pct', '10', 'Au-delà de cet écart en moins à la réception, le vendeur doit être d''accord (valeur de départ, à régler)')
ON CONFLICT (cle) DO NOTHING;
INSERT INTO ref.types_operation (code, libelle, famille, sens_tresorerie, sens_stock, ordre) VALUES ('inventaire', 'Stock compté', 'matiere', 0, 1, 55) ON CONFLICT DO NOTHING;

-- ============================================================================
-- 1. LE DÉLAI AVANT RÉCOLTE : un traitement bloque la vente jusqu'à la date permise.
-- ============================================================================
CREATE TABLE ops.delais_recolte (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL,
  cycle_id UUID NOT NULL,
  operation_id UUID,
  produit TEXT NOT NULL CHECK (length(produit) BETWEEN 1 AND 160),
  applique_le DATE NOT NULL,
  delai_jours INT NOT NULL CHECK (delai_jours BETWEEN 0 AND 730),
  -- D'où vient ce délai : l'étiquette, l'ordonnance, une fiche. Jamais une valeur devinée.
  source TEXT NOT NULL CHECK (length(btrim(source)) >= 3),
  vente_possible_le DATE GENERATED ALWAYS AS (applique_le + delai_jours) STORED,
  saisi_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (entreprise_id, cycle_id) REFERENCES exploitation.cycles(entreprise_id, id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id, operation_id) REFERENCES ops.operations(entreprise_id, id) ON DELETE SET NULL (operation_id)
);
CREATE INDEX idx_delais_cycle ON ops.delais_recolte (cycle_id, vente_possible_le DESC);
ALTER TABLE ops.delais_recolte ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON ops.delais_recolte FOR SELECT TO authenticated USING (EXISTS (
  SELECT 1 FROM exploitation.cycles c WHERE c.id = cycle_id AND org.voit_activite(c.entreprise_id, c.activite_id)));
CREATE POLICY saisie ON ops.delais_recolte FOR INSERT TO authenticated WITH CHECK (EXISTS (
  SELECT 1 FROM exploitation.cycles c WHERE c.id = cycle_id AND c.entreprise_id = delais_recolte.entreprise_id AND org.peut_saisir(c.entreprise_id, c.activite_id)));
CREATE POLICY suppression ON ops.delais_recolte FOR DELETE TO authenticated USING (org.peut_gerer(entreprise_id));
REVOKE ALL ON ops.delais_recolte FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON ops.delais_recolte TO authenticated;
GRANT ALL ON ops.delais_recolte TO service_role;
CREATE TRIGGER auditer AFTER INSERT OR DELETE ON ops.delais_recolte FOR EACH ROW EXECUTE FUNCTION socle.auditer();

CREATE FUNCTION ops.vente_possible_le(p_cycle UUID)
RETURNS DATE LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ops AS $$
  SELECT max(vente_possible_le) FROM ops.delais_recolte WHERE cycle_id = p_cycle;
$$;
REVOKE ALL ON FUNCTION ops.vente_possible_le(UUID) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 2. LA BOUTIQUE ET LES OFFRES
-- ============================================================================
CREATE TABLE marche.boutiques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL UNIQUE REFERENCES org.entreprises(id) ON DELETE CASCADE,
  adresse TEXT NOT NULL UNIQUE CHECK (adresse ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(adresse) BETWEEN 3 AND 80),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 120),
  presentation TEXT CHECK (presentation IS NULL OR length(presentation) <= 1500),
  ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  lieu_retrait_id UUID REFERENCES socle.lieux(id) ON DELETE SET NULL,
  horaires TEXT CHECK (horaires IS NULL OR length(horaires) <= 240),
  ouverte BOOLEAN NOT NULL DEFAULT false,
  -- Posé par l'équipe Cultiso seulement (identité contrôlée avant la première vente).
  verifiee_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER horodater BEFORE UPDATE ON marche.boutiques FOR EACH ROW EXECUTE FUNCTION socle.horodater();

CREATE TABLE marche.offres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nature TEXT NOT NULL CHECK (nature IN ('lot', 'recolte_prevue')),
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  lot_id UUID,
  cycle_id UUID,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 2 AND 160),
  description TEXT CHECK (description IS NULL OR length(description) <= 2000),
  photos TEXT[] NOT NULL DEFAULT '{}',
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  prix_unitaire NUMERIC NOT NULL CHECK (prix_unitaire > 0),
  -- Prix dégressifs : [{"a_partir_de": 50, "prix": 400}]
  paliers JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(paliers) = 'array'),
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  reservee NUMERIC NOT NULL DEFAULT 0 CHECK (reservee >= 0),
  vendue NUMERIC NOT NULL DEFAULT 0 CHECK (vendue >= 0),
  minimum NUMERIC NOT NULL DEFAULT 1 CHECK (minimum > 0),
  disponible_le DATE,
  froid BOOLEAN NOT NULL DEFAULT false,
  vivant BOOLEAN NOT NULL DEFAULT false,
  retrait BOOLEAN NOT NULL DEFAULT true,
  livraison BOOLEAN NOT NULL DEFAULT false,
  statut TEXT NOT NULL DEFAULT 'publiee' CHECK (statut IN ('publiee', 'pause', 'epuisee', 'retiree')),
  cree_par UUID DEFAULT auth.uid(),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT jauge CHECK (reservee + vendue <= quantite),
  CHECK (retrait OR livraison),
  CHECK ((nature = 'lot') = (cycle_id IS NULL)),
  CHECK (nature <> 'lot' OR lot_id IS NOT NULL),
  CHECK (nature <> 'recolte_prevue' OR disponible_le IS NOT NULL),
  FOREIGN KEY (entreprise_id, lot_id) REFERENCES ops.lots(entreprise_id, id),
  FOREIGN KEY (entreprise_id, cycle_id) REFERENCES exploitation.cycles(entreprise_id, id) ON DELETE CASCADE,
  UNIQUE (entreprise_id, id)
);
CREATE INDEX idx_offres_publiees ON marche.offres (produit_id, prix_unitaire) WHERE statut = 'publiee';
CREATE INDEX idx_offres_entreprise ON marche.offres (entreprise_id, statut);
-- Une récolte prévue ne se publie qu'une fois tant que l'offre vit.
CREATE UNIQUE INDEX uq_offre_recolte ON marche.offres (cycle_id, produit_id) WHERE nature = 'recolte_prevue' AND statut IN ('publiee', 'pause');
CREATE TRIGGER horodater BEFORE UPDATE ON marche.offres FOR EACH ROW EXECUTE FUNCTION socle.horodater();

CREATE FUNCTION marche.prix_pour(p_prix NUMERIC, p_paliers JSONB, p_quantite NUMERIC)
RETURNS NUMERIC LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE((SELECT (x ->> 'prix')::NUMERIC FROM jsonb_array_elements(p_paliers) x
                   WHERE (x ->> 'a_partir_de')::NUMERIC <= p_quantite ORDER BY (x ->> 'a_partir_de')::NUMERIC DESC LIMIT 1), p_prix);
$$;
GRANT EXECUTE ON FUNCTION marche.prix_pour(NUMERIC, JSONB, NUMERIC) TO anon, authenticated, service_role;

-- ============================================================================
-- 3. LES COMMANDES : une par vendeur ; un panier en regroupe plusieurs.
-- ============================================================================
CREATE TABLE marche.commandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  -- Clé posée par l'appareil : renvoyer le même panier après une coupure ne commande pas deux fois.
  panier_id UUID NOT NULL,
  vendeur_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE RESTRICT,
  acheteur_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  acheteur_entreprise_id UUID REFERENCES org.entreprises(id) ON DELETE SET NULL,
  acheteur_nom TEXT NOT NULL,
  statut TEXT NOT NULL DEFAULT 'a_confirmer' CHECK (statut IN
    ('a_confirmer', 'confirmee', 'prete', 'en_livraison', 'livree', 'recue', 'ecart', 'annulee')),
  remise TEXT NOT NULL CHECK (remise IN ('retrait', 'livraison')),
  lieu_remise_id UUID REFERENCES socle.lieux(id) ON DELETE SET NULL,
  societe_livraison_id UUID REFERENCES org.entreprises(id) ON DELETE SET NULL,
  frais_livraison NUMERIC NOT NULL DEFAULT 0 CHECK (frais_livraison >= 0),
  souhaitee_le DATE,
  paiement TEXT NOT NULL DEFAULT 'a_la_remise' CHECK (paiement IN ('a_la_remise', 'mobile_money', 'facture')),
  regle NUMERIC NOT NULL DEFAULT 0 CHECK (regle >= 0),
  annulation_libre BOOLEAN NOT NULL DEFAULT false,
  motif_annulation TEXT CHECK (motif_annulation IS NULL OR length(motif_annulation) <= 300),
  annulee_par TEXT CHECK (annulee_par IN ('acheteur', 'vendeur', 'cultiso')),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  vente_id UUID,
  achat_id UUID,
  confirmee_le TIMESTAMPTZ,
  recue_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (panier_id, vendeur_id)
);
CREATE INDEX idx_commandes_vendeur ON marche.commandes (vendeur_id, statut, cree_le DESC);
CREATE INDEX idx_commandes_acheteur ON marche.commandes (acheteur_user_id, cree_le DESC);
CREATE INDEX idx_commandes_acheteur_ent ON marche.commandes (acheteur_entreprise_id, cree_le DESC);
CREATE TRIGGER horodater BEFORE UPDATE ON marche.commandes FOR EACH ROW EXECUTE FUNCTION socle.horodater();

CREATE TABLE marche.commande_lignes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID NOT NULL REFERENCES marche.commandes(id) ON DELETE CASCADE,
  offre_id UUID NOT NULL REFERENCES marche.offres(id) ON DELETE RESTRICT,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  titre TEXT NOT NULL,
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  quantite_commandee NUMERIC NOT NULL CHECK (quantite_commandee > 0),
  -- Peut baisser si la récolte est plus faible que prévu.
  quantite NUMERIC NOT NULL CHECK (quantite >= 0),
  quantite_recue NUMERIC CHECK (quantite_recue IS NULL OR quantite_recue >= 0),
  prix_unitaire NUMERIC NOT NULL CHECK (prix_unitaire > 0),
  UNIQUE (commande_id, offre_id)
);
CREATE INDEX idx_commande_lignes_offre ON marche.commande_lignes (offre_id);

CREATE TABLE marche.avis (
  commande_id UUID PRIMARY KEY REFERENCES marche.commandes(id) ON DELETE CASCADE,
  vendeur_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  auteur_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note SMALLINT NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire TEXT CHECK (commentaire IS NULL OR length(commentaire) <= 800),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. QUI VOIT QUOI
-- ============================================================================
CREATE FUNCTION marche.a_delegation(p_entreprise UUID, p_delegation TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT org.peut_gerer(p_entreprise) OR EXISTS (SELECT 1 FROM org.postes_actifs p WHERE p.entreprise_id = p_entreprise
    AND p.titulaire_id = auth.uid() AND p.fin IS NULL AND p_delegation = ANY (p.delegations));
$$;
CREATE FUNCTION marche.est_vendeur(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT marche.a_delegation(p_entreprise, 'ventes');
$$;
CREATE FUNCTION marche.est_acheteur(p_commande UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche AS $$
  SELECT EXISTS (SELECT 1 FROM marche.commandes c WHERE c.id = p_commande AND
    CASE WHEN c.acheteur_entreprise_id IS NULL THEN c.acheteur_user_id = auth.uid()
         ELSE marche.a_delegation(c.acheteur_entreprise_id, 'stocks') END);
$$;
CREATE FUNCTION marche.voit_commande(p_commande UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche AS $$
  SELECT EXISTS (SELECT 1 FROM marche.commandes c WHERE c.id = p_commande
    AND (marche.est_acheteur(c.id) OR marche.est_vendeur(c.vendeur_id) OR org.peut_voir_gestion(c.vendeur_id)
         OR (c.acheteur_entreprise_id IS NOT NULL AND org.peut_voir_gestion(c.acheteur_entreprise_id))));
$$;
CREATE FUNCTION marche.boutique_visible(p_entreprise UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche AS $$
  SELECT socle.drapeau_actif('marche.acheter') AND EXISTS (
    SELECT 1 FROM marche.boutiques b JOIN org.entreprises e ON e.id = b.entreprise_id
    WHERE b.entreprise_id = p_entreprise AND b.ouverte AND b.verifiee_le IS NOT NULL AND e.statut = 'active');
$$;

ALTER TABLE marche.boutiques ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture_publique ON marche.boutiques FOR SELECT TO anon, authenticated USING (marche.boutique_visible(entreprise_id));
CREATE POLICY lecture_membre ON marche.boutiques FOR SELECT TO authenticated USING (org.est_membre(entreprise_id));
CREATE POLICY creation ON marche.boutiques FOR INSERT TO authenticated WITH CHECK (org.peut_gerer(entreprise_id));
CREATE POLICY modification ON marche.boutiques FOR UPDATE TO authenticated USING (org.peut_gerer(entreprise_id)) WITH CHECK (org.peut_gerer(entreprise_id));
ALTER TABLE marche.offres ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture_publique ON marche.offres FOR SELECT TO anon, authenticated
  USING (statut IN ('publiee', 'epuisee') AND marche.boutique_visible(entreprise_id));
CREATE POLICY lecture_vendeur ON marche.offres FOR SELECT TO authenticated
  USING (marche.est_vendeur(entreprise_id) OR org.peut_voir_gestion(entreprise_id));
ALTER TABLE marche.commandes ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON marche.commandes FOR SELECT TO authenticated USING (marche.voit_commande(id));
ALTER TABLE marche.commande_lignes ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON marche.commande_lignes FOR SELECT TO authenticated USING (marche.voit_commande(commande_id));
ALTER TABLE marche.avis ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture_publique ON marche.avis FOR SELECT TO anon, authenticated USING (marche.boutique_visible(vendeur_id));
CREATE POLICY lecture_concernes ON marche.avis FOR SELECT TO authenticated USING (org.est_membre(vendeur_id) OR auteur_id = auth.uid());
CREATE POLICY creation ON marche.avis FOR INSERT TO authenticated WITH CHECK (auteur_id = auth.uid() AND marche.est_acheteur(commande_id)
  AND EXISTS (SELECT 1 FROM marche.commandes c WHERE c.id = commande_id AND c.statut = 'recue' AND c.vendeur_id = avis.vendeur_id));

REVOKE ALL ON ALL TABLES IN SCHEMA marche FROM anon, authenticated;
GRANT SELECT ON marche.boutiques, marche.offres, marche.avis TO anon, authenticated;
GRANT SELECT ON marche.commandes, marche.commande_lignes TO authenticated;
GRANT INSERT ON marche.avis TO authenticated;
GRANT INSERT (entreprise_id, adresse, nom, presentation, ville, lieu_retrait_id, horaires, ouverte) ON marche.boutiques TO authenticated;
GRANT UPDATE (adresse, nom, presentation, ville, lieu_retrait_id, horaires, ouverte) ON marche.boutiques TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA marche TO service_role;

-- ============================================================================
-- 5. PUBLIER, METTRE EN PAUSE, DÉCALER
-- ============================================================================
CREATE FUNCTION marche.verifier_delai(p_cycle UUID, p_disponible DATE)
RETURNS VOID LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ops AS $$
DECLARE v DATE := ops.vente_possible_le(p_cycle);
BEGIN
  IF v IS NOT NULL AND v > p_disponible THEN
    RAISE EXCEPTION 'DELAI_RECOLTE: un traitement bloque la vente jusqu''au %.', to_char(v, 'DD/MM/YYYY') USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- p : {lot_id | cycle_id, produit_id, titre, description, unite, prix_unitaire, paliers, quantite, minimum, disponible_le, froid, vivant, retrait, livraison, photos}
CREATE FUNCTION marche.publier_offre(p_entreprise UUID, p JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche, ops, ref AS $$
DECLARE
  v_lot ops.lots;
  v_cycle UUID := (p ->> 'cycle_id')::UUID;
  v_nature TEXT := CASE WHEN p ->> 'lot_id' IS NOT NULL THEN 'lot' ELSE 'recolte_prevue' END;
  v_produit UUID := (p ->> 'produit_id')::UUID;
  v_unite ref.unites;
  v_quantite NUMERIC := (p ->> 'quantite')::NUMERIC;
  v_dispo DATE := (p ->> 'disponible_le')::DATE;
  v_stock NUMERIC;
  v_deja NUMERIC;
  v_id UUID;
BEGIN
  IF NOT marche.est_vendeur(p_entreprise) THEN
    RAISE EXCEPTION 'Tu ne peux pas vendre au nom de cette entreprise.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF (SELECT statut FROM org.entreprises WHERE id = p_entreprise) IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Seule une entreprise active peut vendre.' USING ERRCODE = 'check_violation';
  END IF;
  -- La même offre renvoyée après une coupure n'est publiée qu'une fois.
  SELECT id INTO v_id FROM marche.offres WHERE id = (p ->> 'id')::UUID AND entreprise_id = p_entreprise;
  IF FOUND THEN RETURN v_id; END IF;
  SELECT * INTO v_unite FROM ref.unites WHERE code = p ->> 'unite';
  IF NOT FOUND THEN RAISE EXCEPTION 'Unité inconnue.' USING ERRCODE = 'check_violation'; END IF;
  IF jsonb_path_exists(COALESCE(p -> 'paliers', '[]'), '$[*] ? (!(@.prix > 0) || !(@.a_partir_de > 0))') THEN
    RAISE EXCEPTION 'Un prix par quantité est incomplet.' USING ERRCODE = 'check_violation';
  END IF;

  IF v_nature = 'lot' THEN
    SELECT * INTO v_lot FROM ops.lots WHERE id = (p ->> 'lot_id')::UUID AND entreprise_id = p_entreprise FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Lot introuvable.' USING ERRCODE = 'no_data_found'; END IF;
    v_produit := v_lot.produit_id;
    PERFORM marche.verifier_delai(v_lot.cycle_id, COALESCE(v_dispo, current_date));
    SELECT COALESCE(sum(m.quantite_base) FILTER (WHERE m.unite_base = v_unite.unite_base), 0) INTO v_stock
      FROM ops.mouvements_stock m WHERE m.lot_id = v_lot.id;
    -- Ce qui est vendu est déjà sorti du stock : on ne compte que ce qui reste promis.
    SELECT COALESCE(sum((CASE WHEN o.statut IN ('publiee', 'pause') THEN o.quantite - o.vendue ELSE o.reservee END) * u.facteur_base), 0) INTO v_deja
      FROM marche.offres o JOIN ref.unites u ON u.code = o.unite WHERE o.lot_id = v_lot.id;
    IF v_quantite * v_unite.facteur_base > v_stock - v_deja THEN
      RAISE EXCEPTION 'STOCK_INSUFFISANT: il reste % % à vendre dans ce lot.',
        trim(to_char(GREATEST(v_stock - v_deja, 0) / v_unite.facteur_base, 'FM999999990.##'), '.'), v_unite.libelle USING ERRCODE = 'check_violation';
    END IF;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM exploitation.cycles c WHERE c.id = v_cycle AND c.entreprise_id = p_entreprise AND c.statut IN ('prevu', 'en_cours')) THEN
      RAISE EXCEPTION 'Choisis un lot, ou une campagne en cours.' USING ERRCODE = 'check_violation';
    END IF;
    IF v_dispo IS NULL OR v_dispo < current_date THEN
      RAISE EXCEPTION 'Indique la date de récolte prévue.' USING ERRCODE = 'check_violation';
    END IF;
    PERFORM marche.verifier_delai(v_cycle, v_dispo);
  END IF;

  INSERT INTO marche.offres (id, entreprise_id, nature, produit_id, lot_id, cycle_id, titre, description, photos, unite, prix_unitaire, paliers,
                             quantite, minimum, disponible_le, froid, vivant, retrait, livraison)
  VALUES (COALESCE((p ->> 'id')::UUID, gen_random_uuid()), p_entreprise, v_nature, v_produit, v_lot.id, CASE WHEN v_nature = 'recolte_prevue' THEN v_cycle END, btrim(p ->> 'titre'), p ->> 'description',
          COALESCE(ARRAY(SELECT jsonb_array_elements_text(p -> 'photos')), '{}'), v_unite.code, (p ->> 'prix_unitaire')::NUMERIC, COALESCE(p -> 'paliers', '[]'),
          v_quantite, COALESCE((p ->> 'minimum')::NUMERIC, 1), v_dispo, COALESCE((p ->> 'froid')::BOOLEAN, false), COALESCE((p ->> 'vivant')::BOOLEAN, false),
          COALESCE((p ->> 'retrait')::BOOLEAN, true), COALESCE((p ->> 'livraison')::BOOLEAN, false))
  RETURNING id INTO v_id;
  PERFORM socle.publier('offre.publiee', p_entreprise, 'offre', v_id, '{}');
  RETURN v_id;
END;
$$;

CREATE FUNCTION marche.changer_statut_offre(p_offre UUID, p_statut TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE o marche.offres;
BEGIN
  SELECT * INTO o FROM marche.offres WHERE id = p_offre FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(o.entreprise_id) THEN RAISE EXCEPTION 'Offre introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_statut NOT IN ('publiee', 'pause', 'retiree') OR o.statut = 'retiree' THEN RAISE EXCEPTION 'Changement impossible.' USING ERRCODE = 'check_violation'; END IF;
  IF p_statut = 'publiee' THEN
    PERFORM marche.verifier_delai(COALESCE(o.cycle_id, (SELECT cycle_id FROM ops.lots WHERE id = o.lot_id)), COALESCE(o.disponible_le, current_date));
  END IF;
  UPDATE marche.offres SET statut = p_statut WHERE id = p_offre;
END;
$$;

-- La pluie retarde la récolte : les acheteurs sont prévenus et peuvent annuler sans frais.
CREATE FUNCTION marche.decaler_recolte(p_offre UUID, p_date DATE)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE o marche.offres; n INT;
BEGIN
  SELECT * INTO o FROM marche.offres WHERE id = p_offre FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(o.entreprise_id) THEN RAISE EXCEPTION 'Offre introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF o.nature <> 'recolte_prevue' OR o.lot_id IS NOT NULL THEN RAISE EXCEPTION 'Cette récolte est déjà faite.' USING ERRCODE = 'check_violation'; END IF;
  IF p_date < current_date THEN RAISE EXCEPTION 'Choisis une date à venir.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM marche.verifier_delai(o.cycle_id, p_date);
  UPDATE marche.offres SET disponible_le = p_date WHERE id = p_offre;
  UPDATE marche.commandes c SET annulation_libre = true
   WHERE c.statut IN ('a_confirmer', 'confirmee') AND EXISTS (SELECT 1 FROM marche.commande_lignes l WHERE l.commande_id = c.id AND l.offre_id = p_offre);
  GET DIAGNOSTICS n = ROW_COUNT;
  PERFORM socle.publier('recolte.decalee', o.entreprise_id, 'offre', p_offre, jsonb_build_object('avant', o.disponible_le, 'apres', p_date));
  RETURN n;
END;
$$;

-- La récolte est faite et pesée : l'offre reçoit son lot réel. Si elle est plus faible que promis, chacun reçoit sa part au prorata.
CREATE FUNCTION marche.confirmer_recolte(p_offre UUID, p_lot UUID, p_quantite NUMERIC)
RETURNS NUMERIC LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche, ops AS $$
DECLARE o marche.offres; v_lot ops.lots; v_part NUMERIC := 1; v_stock NUMERIC;
BEGIN
  SELECT * INTO o FROM marche.offres WHERE id = p_offre FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(o.entreprise_id) THEN RAISE EXCEPTION 'Offre introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF o.nature <> 'recolte_prevue' OR o.lot_id IS NOT NULL THEN RAISE EXCEPTION 'Cette récolte est déjà confirmée.' USING ERRCODE = 'check_violation'; END IF;
  SELECT * INTO v_lot FROM ops.lots WHERE id = p_lot AND entreprise_id = o.entreprise_id;
  IF NOT FOUND OR v_lot.produit_id <> o.produit_id OR v_lot.cycle_id IS DISTINCT FROM o.cycle_id THEN
    RAISE EXCEPTION 'Ce lot ne vient pas de cette campagne.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_quantite IS NULL OR p_quantite <= 0 THEN RAISE EXCEPTION 'Indique la quantité récoltée à vendre.' USING ERRCODE = 'check_violation'; END IF;
  SELECT COALESCE(sum(m.quantite_base), 0) / u.facteur_base INTO v_stock FROM ref.unites u
    LEFT JOIN ops.mouvements_stock m ON m.lot_id = p_lot AND m.unite_base = u.unite_base WHERE u.code = o.unite GROUP BY u.facteur_base;
  v_stock := v_stock - COALESCE((SELECT sum((CASE WHEN x.statut IN ('publiee', 'pause') THEN x.quantite - x.vendue ELSE x.reservee END) * u.facteur_base)
    FROM marche.offres x JOIN ref.unites u ON u.code = x.unite WHERE x.lot_id = p_lot), 0) / (SELECT facteur_base FROM ref.unites WHERE code = o.unite);
  IF p_quantite > v_stock THEN RAISE EXCEPTION 'STOCK_INSUFFISANT: ce lot ne contient pas cette quantité.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM marche.verifier_delai(o.cycle_id, current_date);
  IF p_quantite < o.reservee THEN
    v_part := p_quantite / o.reservee;
    UPDATE marche.commande_lignes l SET quantite = trunc(l.quantite * v_part, 2)
      FROM marche.commandes c WHERE c.id = l.commande_id AND l.offre_id = p_offre AND c.statut IN ('a_confirmer', 'confirmee');
    UPDATE marche.commandes c SET annulation_libre = true
     WHERE c.statut IN ('a_confirmer', 'confirmee') AND EXISTS (SELECT 1 FROM marche.commande_lignes l WHERE l.commande_id = c.id AND l.offre_id = p_offre);
  END IF;
  UPDATE marche.offres SET lot_id = p_lot, quantite = p_quantite, disponible_le = current_date,
         reservee = (SELECT COALESCE(sum(l.quantite), 0) FROM marche.commande_lignes l JOIN marche.commandes c ON c.id = l.commande_id
                     WHERE l.offre_id = p_offre AND c.statut IN ('a_confirmer', 'confirmee')) WHERE id = p_offre;
  PERFORM socle.publier('recolte.confirmee', o.entreprise_id, 'offre', p_offre, jsonb_build_object('part', round(v_part, 4)));
  RETURN round(v_part, 4);
END;
$$;

-- ============================================================================
-- 6. COMMANDER, CONFIRMER, ANNULER
-- ============================================================================
CREATE SEQUENCE marche.numero_commande;
GRANT USAGE ON SEQUENCE marche.numero_commande TO service_role;

-- p_lignes : [{"offre": uuid, "quantite": n}]. Renvoie une commande par vendeur.
CREATE FUNCTION marche.commander(p_panier UUID, p_lignes JSONB, p_remise TEXT, p_lieu UUID DEFAULT NULL, p_entreprise UUID DEFAULT NULL,
                                 p_paiement TEXT DEFAULT 'a_la_remise', p_souhaitee DATE DEFAULT NULL, p_note TEXT DEFAULT NULL)
RETURNS SETOF marche.commandes LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE
  l RECORD;
  o marche.offres;
  c marche.commandes;
  v_nom TEXT;
  v_devis RECORD;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connecte-toi pour commander.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF NOT socle.drapeau_actif('marche.acheter') THEN RAISE EXCEPTION 'Le Marché n''est pas encore ouvert.' USING ERRCODE = 'check_violation'; END IF;
  IF p_entreprise IS NOT NULL AND NOT marche.a_delegation(p_entreprise, 'stocks') THEN
    RAISE EXCEPTION 'Tu ne peux pas acheter au nom de cette entreprise.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- Même panier renvoyé (réseau coupé) : on rend les commandes déjà prises.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_panier::TEXT, 0));
  IF EXISTS (SELECT 1 FROM marche.commandes WHERE panier_id = p_panier) THEN
    RETURN QUERY SELECT * FROM marche.commandes x WHERE x.panier_id = p_panier AND x.acheteur_user_id = auth.uid() ORDER BY x.reference;
    RETURN;
  END IF;
  IF jsonb_typeof(p_lignes) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lignes) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Ton panier est vide.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_remise = 'livraison' AND NOT EXISTS (SELECT 1 FROM socle.lieux x WHERE x.id = p_lieu AND x.position IS NOT NULL
       AND (x.user_id = auth.uid() OR (p_entreprise IS NOT NULL AND x.entreprise_id = p_entreprise))) THEN
    RAISE EXCEPTION 'Indique où livrer, avec le point sur la carte.' USING ERRCODE = 'check_violation';
  END IF;
  v_nom := COALESCE((SELECT nom FROM org.entreprises WHERE id = p_entreprise), (SELECT nom FROM compte.profils WHERE user_id = auth.uid()), 'Client Cultiso');

  -- Les offres sont verrouillées dans un ordre fixe : deux acheteurs simultanés se suivent, la jauge ne ment jamais.
  FOR l IN SELECT (x ->> 'offre')::UUID AS offre, sum((x ->> 'quantite')::NUMERIC) AS quantite
           FROM jsonb_array_elements(p_lignes) x GROUP BY 1 ORDER BY 1 LOOP
    SELECT * INTO o FROM marche.offres WHERE id = l.offre FOR UPDATE;
    IF NOT FOUND OR o.statut <> 'publiee' OR NOT marche.boutique_visible(o.entreprise_id) THEN
      RAISE EXCEPTION 'OFFRE_FERMEE: une offre du panier n''est plus en vente.' USING ERRCODE = 'check_violation';
    END IF;
    IF p_entreprise = o.entreprise_id OR org.est_membre(o.entreprise_id) THEN
      RAISE EXCEPTION 'Tu ne peux pas acheter à ta propre entreprise.' USING ERRCODE = 'check_violation';
    END IF;
    IF l.quantite IS NULL OR l.quantite < o.minimum THEN
      RAISE EXCEPTION 'MINIMUM: « % » se vend à partir de % %.', o.titre, o.minimum, o.unite USING ERRCODE = 'check_violation';
    END IF;
    IF l.quantite > o.quantite - o.reservee - o.vendue THEN
      RAISE EXCEPTION 'JAUGE: il ne reste que % % pour « % ».', o.quantite - o.reservee - o.vendue, o.unite, o.titre USING ERRCODE = 'check_violation';
    END IF;
    IF (p_remise = 'retrait' AND NOT o.retrait) OR (p_remise = 'livraison' AND NOT o.livraison) THEN
      RAISE EXCEPTION 'REMISE: « % » ne propose pas ce mode de remise.', o.titre USING ERRCODE = 'check_violation';
    END IF;
    SELECT * INTO c FROM marche.commandes x WHERE x.panier_id = p_panier AND x.vendeur_id = o.entreprise_id;
    IF NOT FOUND THEN
      INSERT INTO marche.commandes (reference, panier_id, vendeur_id, acheteur_user_id, acheteur_entreprise_id, acheteur_nom, remise, lieu_remise_id, paiement, souhaitee_le, note)
      VALUES ('CM-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('marche.numero_commande')::TEXT, 5, '0'), p_panier, o.entreprise_id, auth.uid(), p_entreprise,
              v_nom, p_remise, CASE WHEN p_remise = 'livraison' THEN p_lieu END, p_paiement, p_souhaitee, p_note)
      RETURNING * INTO c;
    END IF;
    INSERT INTO marche.commande_lignes (commande_id, offre_id, produit_id, titre, unite, quantite_commandee, quantite, prix_unitaire)
    VALUES (c.id, o.id, o.produit_id, o.titre, o.unite, l.quantite, l.quantite, marche.prix_pour(o.prix_unitaire, o.paliers, l.quantite));
    UPDATE marche.offres SET reservee = reservee + l.quantite,
           statut = CASE WHEN reservee + vendue + l.quantite >= quantite THEN 'epuisee' ELSE statut END WHERE id = o.id;
  END LOOP;

  FOR c IN SELECT * FROM marche.commandes x WHERE x.panier_id = p_panier ORDER BY x.reference LOOP
    -- Les frais sont connus avant de s'engager : la société est choisie maintenant.
    IF p_remise = 'livraison' THEN
      SELECT * INTO v_devis FROM livraison.devis_commande(c.id) LIMIT 1;
      IF v_devis.societe_id IS NULL THEN
        RAISE EXCEPTION 'LIVRAISON_IMPOSSIBLE: aucune société ne relie ces deux lieux. Choisis le retrait.' USING ERRCODE = 'check_violation';
      END IF;
      UPDATE marche.commandes SET societe_livraison_id = v_devis.societe_id, frais_livraison = v_devis.prix WHERE id = c.id RETURNING * INTO c;
    END IF;
    PERFORM socle.publier('commande.reservee', c.vendeur_id, 'commande', c.id, '{}');
    RETURN NEXT c;
  END LOOP;
END;
$$;

CREATE FUNCTION marche.confirmer_commande(p_commande UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE c marche.commandes;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(c.vendeur_id) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut = 'confirmee' THEN RETURN; END IF;
  IF c.statut <> 'a_confirmer' THEN RAISE EXCEPTION 'Cette commande n''attend plus ta confirmation.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE marche.commandes SET statut = 'confirmee', confirmee_le = now() WHERE id = p_commande;
  PERFORM socle.publier('commande.confirmee', c.vendeur_id, 'commande', c.id, '{}');
END;
$$;

-- Prête : tout vient d'un lot réel. C'est ce signal qui appelle la livraison.
CREATE FUNCTION marche.preparer_commande(p_commande UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE c marche.commandes; v_titre TEXT;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(c.vendeur_id) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut = 'prete' THEN RETURN; END IF;
  IF c.statut <> 'confirmee' THEN RAISE EXCEPTION 'Confirme d''abord la commande.' USING ERRCODE = 'check_violation'; END IF;
  SELECT o.titre INTO v_titre FROM marche.commande_lignes l JOIN marche.offres o ON o.id = l.offre_id WHERE l.commande_id = p_commande AND o.lot_id IS NULL LIMIT 1;
  IF FOUND THEN RAISE EXCEPTION 'RECOLTE_ATTENDUE: confirme d''abord la récolte de « % ».', v_titre USING ERRCODE = 'check_violation'; END IF;
  -- Un traitement noté après la publication bloque aussi la remise.
  PERFORM marche.verifier_delai(lo.cycle_id, current_date) FROM marche.commande_lignes l JOIN marche.offres o ON o.id = l.offre_id
    JOIN ops.lots lo ON lo.id = o.lot_id WHERE l.commande_id = p_commande AND lo.cycle_id IS NOT NULL;
  UPDATE marche.commandes SET statut = 'prete' WHERE id = p_commande;
  PERFORM socle.publier('commande.prete', c.vendeur_id, 'commande', c.id, jsonb_build_object('remise', c.remise));
END;
$$;

CREATE FUNCTION marche.annuler_commande(p_commande UUID, p_motif TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE c marche.commandes; v_par TEXT;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  v_par := CASE WHEN marche.est_acheteur(p_commande) THEN 'acheteur' WHEN marche.est_vendeur(c.vendeur_id) THEN 'vendeur' END;
  IF v_par IS NULL THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut = 'annulee' THEN RETURN; END IF;
  IF v_par = 'acheteur' AND c.statut <> 'a_confirmer' AND NOT (c.annulation_libre AND c.statut = 'confirmee') THEN
    RAISE EXCEPTION 'Le vendeur prépare déjà ta commande : écris-lui pour l''annuler.' USING ERRCODE = 'check_violation';
  END IF;
  IF c.statut NOT IN ('a_confirmer', 'confirmee', 'prete') THEN RAISE EXCEPTION 'Cette commande est déjà partie.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE marche.offres o SET reservee = GREATEST(o.reservee - l.quantite, 0), statut = CASE WHEN o.statut = 'epuisee' THEN 'publiee' ELSE o.statut END
    FROM marche.commande_lignes l WHERE l.commande_id = p_commande AND o.id = l.offre_id;
  UPDATE marche.commandes SET statut = 'annulee', annulee_par = v_par, motif_annulation = left(p_motif, 300) WHERE id = p_commande;
  PERFORM socle.publier('commande.annulee', c.vendeur_id, 'commande', c.id, jsonb_build_object('par', v_par));
END;
$$;

-- ============================================================================
-- 7. LA RÉCEPTION : le stock, la recette et la dépense s'écrivent des deux côtés, une seule fois.
-- ============================================================================
CREATE FUNCTION marche.tiers_pour(p_entreprise UUID, p_type TEXT, p_nom TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = ops AS $$
DECLARE v UUID;
BEGIN
  SELECT id INTO v FROM ops.tiers WHERE entreprise_id = p_entreprise AND type_tiers = p_type AND lower(nom) = lower(p_nom) ORDER BY cree_le LIMIT 1;
  IF v IS NULL THEN INSERT INTO ops.tiers (entreprise_id, type_tiers, nom) VALUES (p_entreprise, p_type, p_nom) RETURNING id INTO v; END IF;
  RETURN v;
END;
$$;

CREATE FUNCTION marche.ecrire_reception(p_commande UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche, ops AS $$
DECLARE
  c marche.commandes;
  l RECORD;
  v_vente UUID; v_achat UUID; v_op UUID; v_lot UUID; v_vendeur TEXT;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF c.statut = 'recue' THEN RETURN; END IF;
  SELECT nom INTO v_vendeur FROM org.entreprises WHERE id = c.vendeur_id;

  INSERT INTO ops.ventes (entreprise_id, client_id, canal, statut, numero, note)
  VALUES (c.vendeur_id, marche.tiers_pour(c.vendeur_id, 'client', c.acheteur_nom), 'boutique', 'livree', c.reference, 'Commande du Marché')
  RETURNING id INTO v_vente;
  IF c.acheteur_entreprise_id IS NOT NULL THEN
    INSERT INTO ops.achats (entreprise_id, fournisseur_id, statut, note)
    VALUES (c.acheteur_entreprise_id, marche.tiers_pour(c.acheteur_entreprise_id, 'fournisseur', v_vendeur), 'recu', 'Commande ' || c.reference)
    RETURNING id INTO v_achat;
  END IF;

  FOR l IN SELECT x.*, o.lot_id, lo.cycle_id, cy.activite_id FROM marche.commande_lignes x JOIN marche.offres o ON o.id = x.offre_id
           JOIN ops.lots lo ON lo.id = o.lot_id LEFT JOIN exploitation.cycles cy ON cy.id = lo.cycle_id
           WHERE x.commande_id = p_commande ORDER BY x.offre_id LOOP
    UPDATE marche.offres SET reservee = GREATEST(reservee - l.quantite, 0), vendue = vendue + l.quantite_recue,
           statut = CASE WHEN statut = 'epuisee' AND GREATEST(reservee - l.quantite, 0) + vendue + l.quantite_recue < quantite THEN 'publiee' ELSE statut END
     WHERE id = l.offre_id;
    CONTINUE WHEN l.quantite_recue = 0;
    INSERT INTO ops.vente_lignes (entreprise_id, vente_id, produit_id, lot_id, activite_id, quantite, unite, prix_unitaire)
    VALUES (c.vendeur_id, v_vente, l.produit_id, l.lot_id, l.activite_id, l.quantite_recue, l.unite, l.prix_unitaire);
    -- Le montant reste vide : la sortie de stock est faite, l'argent s'écrit quand il arrive (enregistrer_reglement).
    INSERT INTO ops.operations (entreprise_id, type_operation, libelle, activite_id, cycle_id, vente_id, source, note)
    VALUES (c.vendeur_id, 'vente', left('Vente ' || l.titre, 200), l.activite_id, l.cycle_id, v_vente, 'tache', c.reference) RETURNING id INTO v_op;
    INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id, valeur_fcfa)
    VALUES (c.vendeur_id, v_op, 'sortie', 'quantite', l.quantite_recue, l.unite, l.produit_id, l.lot_id, round(l.quantite_recue * l.prix_unitaire));
    IF v_achat IS NOT NULL THEN
      INSERT INTO ops.achat_lignes (entreprise_id, achat_id, produit_id, quantite, unite, prix_unitaire)
      VALUES (c.acheteur_entreprise_id, v_achat, l.produit_id, l.quantite_recue, l.unite, l.prix_unitaire);
      INSERT INTO ops.lots (entreprise_id, produit_id, code, origine) VALUES (c.acheteur_entreprise_id, l.produit_id, c.reference || '-' || left(l.id::TEXT, 4), 'achat')
      RETURNING id INTO v_lot;
      INSERT INTO ops.operations (entreprise_id, type_operation, libelle, achat_id, source, note)
      VALUES (c.acheteur_entreprise_id, 'achat', left('Achat ' || l.titre, 200), v_achat, 'tache', c.reference) RETURNING id INTO v_op;
      INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id, valeur_fcfa)
      VALUES (c.acheteur_entreprise_id, v_op, 'entree', 'quantite', l.quantite_recue, l.unite, l.produit_id, v_lot, round(l.quantite_recue * l.prix_unitaire));
    END IF;
  END LOOP;
  UPDATE marche.commandes SET statut = 'recue', recue_le = now(), vente_id = v_vente, achat_id = v_achat WHERE id = p_commande;
  PERFORM socle.publier('reception.confirmee', c.vendeur_id, 'commande', c.id, '{}');
END;
$$;

-- p_recu : {"<ligne>": quantité pesée}. Une ligne absente vaut la quantité prévue. Renvoie « recue » ou « ecart ».
CREATE FUNCTION marche.receptionner(p_commande UUID, p_recu JSONB DEFAULT '{}')
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE c marche.commandes; v_ecart BOOLEAN;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_acheteur(p_commande) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut IN ('recue', 'ecart') THEN RETURN c.statut; END IF;
  IF NOT (c.statut = 'livree' OR (c.statut = 'prete' AND c.remise = 'retrait')) THEN
    RAISE EXCEPTION 'Cette commande n''est pas encore arrivée.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE marche.commande_lignes l SET quantite_recue = COALESCE((p_recu ->> l.id::TEXT)::NUMERIC, l.quantite) WHERE l.commande_id = p_commande;
  IF EXISTS (SELECT 1 FROM marche.commande_lignes l JOIN marche.offres o ON o.id = l.offre_id WHERE l.commande_id = p_commande
             AND l.quantite_recue - l.quantite > o.quantite - o.reservee - o.vendue) THEN
    RAISE EXCEPTION 'JAUGE: tu as reçu plus que ce que le vendeur a en vente. Vois avec lui.' USING ERRCODE = 'check_violation';
  END IF;
  SELECT bool_or(l.quantite_recue < l.quantite * (1 - socle.parametre_entier('marche_ecart_pesee_pct', 10) / 100.0)) INTO v_ecart
    FROM marche.commande_lignes l WHERE l.commande_id = p_commande;
  IF v_ecart THEN
    UPDATE marche.commandes SET statut = 'ecart' WHERE id = p_commande;
    PERFORM socle.publier('reception.ecart', c.vendeur_id, 'commande', c.id, '{}');
    RETURN 'ecart';
  END IF;
  PERFORM marche.ecrire_reception(p_commande);
  RETURN 'recue';
END;
$$;

CREATE FUNCTION marche.accepter_ecart(p_commande UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE c marche.commandes;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF NOT FOUND OR NOT marche.est_vendeur(c.vendeur_id) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut <> 'ecart' THEN RAISE EXCEPTION 'Aucun écart à accepter.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM marche.ecrire_reception(p_commande);
END;
$$;

CREATE FUNCTION marche.total_commande(p_commande UUID)
RETURNS NUMERIC LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche AS $$
  SELECT round(COALESCE(sum(COALESCE(l.quantite_recue, l.quantite) * l.prix_unitaire), 0)) FROM marche.commande_lignes l
  WHERE l.commande_id = p_commande AND marche.voit_commande(p_commande);
$$;

-- Le vendeur dit qu'il a reçu l'argent : l'encaissement s'écrit chez lui, le paiement chez l'acheteur professionnel.
CREATE FUNCTION marche.enregistrer_reglement(p_commande UUID, p_montant NUMERIC, p_compte UUID DEFAULT NULL, p_envoi UUID DEFAULT NULL)
RETURNS NUMERIC LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche, ops AS $$
DECLARE c marche.commandes; v_total NUMERIC;
BEGIN
  SELECT * INTO c FROM marche.commandes WHERE id = p_commande FOR UPDATE;
  IF NOT FOUND OR NOT org.peut_gerer(c.vendeur_id) THEN RAISE EXCEPTION 'Commande introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF c.statut <> 'recue' THEN RAISE EXCEPTION 'Le règlement se note après la réception.' USING ERRCODE = 'check_violation'; END IF;
  v_total := marche.total_commande(p_commande);
  -- Le même argent noté sans réseau puis renvoyé ne compte qu'une fois.
  IF EXISTS (SELECT 1 FROM ops.operations WHERE id = p_envoi AND entreprise_id = c.vendeur_id AND vente_id = c.vente_id) THEN RETURN v_total - c.regle; END IF;
  IF p_montant IS NULL OR p_montant <= 0 OR c.regle + p_montant > v_total THEN
    RAISE EXCEPTION 'MONTANT: il reste % FCFA à régler.', v_total - c.regle USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO ops.operations (id, entreprise_id, type_operation, libelle, montant, compte_id, vente_id, source, note)
  VALUES (COALESCE(p_envoi, gen_random_uuid()), c.vendeur_id, 'encaissement', 'Règlement ' || c.reference, p_montant, p_compte, c.vente_id, 'formulaire', c.reference);
  IF c.achat_id IS NOT NULL THEN
    INSERT INTO ops.operations (entreprise_id, type_operation, libelle, montant, achat_id, source, statut, note)
    VALUES (c.acheteur_entreprise_id, 'decaissement', 'Règlement ' || c.reference, p_montant, c.achat_id, 'tache', 'a_confirmer', c.reference);
  END IF;
  UPDATE marche.commandes SET regle = regle + p_montant WHERE id = p_commande;
  IF c.regle + p_montant >= v_total THEN
    UPDATE ops.ventes SET statut = 'payee' WHERE id = c.vente_id;
    PERFORM socle.publier('commande.reglee', c.vendeur_id, 'commande', p_commande, '{}');
  END IF;
  RETURN v_total - c.regle - p_montant;
END;
$$;

-- ============================================================================
-- 8. LES RÉACTIONS : qui est prévenu de quoi.
-- ============================================================================
CREATE FUNCTION marche.prevenir(ev socle.evenements)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche AS $$
DECLARE
  c marche.commandes;
  o marche.offres;
  v_vendeur TEXT;
BEGIN
  IF ev.objet_type = 'offre' THEN
    SELECT * INTO o FROM marche.offres WHERE id = ev.objet_id;
    FOR c IN SELECT DISTINCT x.* FROM marche.commandes x JOIN marche.commande_lignes l ON l.commande_id = x.id
             WHERE l.offre_id = ev.objet_id AND x.statut IN ('a_confirmer', 'confirmee') LOOP
      IF ev.type = 'recolte.decalee' THEN
        PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Récolte décalée : ' || o.titre,
          'Nouvelle date : ' || to_char((ev.donnees ->> 'apres')::DATE, 'DD/MM/YYYY') || '. Tu peux garder ta commande ou l''annuler sans frais.', '/marche/commandes?c=' || c.id, ev.id);
      ELSIF (ev.donnees ->> 'part')::NUMERIC < 1 THEN
        PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Récolte plus faible : ' || o.titre,
          'Chacun reçoit ' || round((ev.donnees ->> 'part')::NUMERIC * 100) || ' % de sa commande. Tu peux l''annuler sans frais.', '/marche/commandes?c=' || c.id, ev.id);
      ELSE
        PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Récolte faite : ' || o.titre, 'Ta commande sera bientôt prête.', '/marche/commandes?c=' || c.id, ev.id);
      END IF;
    END LOOP;
    RETURN;
  END IF;

  SELECT * INTO c FROM marche.commandes WHERE id = ev.objet_id;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT nom INTO v_vendeur FROM org.entreprises WHERE id = c.vendeur_id;
  CASE ev.type
    WHEN 'commande.reservee' THEN
      PERFORM socle.notifier_direction(c.vendeur_id, ev.type, 'Nouvelle commande ' || c.reference, c.acheteur_nom || ' attend ta confirmation.', '/marche/boutique?c=' || c.id, ev.id);
    WHEN 'commande.confirmee' THEN
      PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Commande confirmée', v_vendeur || ' prépare ta commande ' || c.reference || '.', '/marche/commandes?c=' || c.id, ev.id);
    WHEN 'commande.prete' THEN
      PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Commande prête',
        CASE c.remise WHEN 'retrait' THEN 'Tu peux passer la prendre chez ' || v_vendeur || '.' ELSE 'On cherche un livreur.' END, '/marche/commandes?c=' || c.id, ev.id);
    WHEN 'commande.annulee' THEN
      IF ev.donnees ->> 'par' = 'acheteur' THEN
        PERFORM socle.notifier_direction(c.vendeur_id, ev.type, 'Commande annulée ' || c.reference, c.motif_annulation, '/marche/boutique?c=' || c.id, ev.id);
      ELSE
        PERFORM socle.notifier(c.acheteur_user_id, c.acheteur_entreprise_id, ev.type, 'Commande annulée ' || c.reference, c.motif_annulation, '/marche/commandes?c=' || c.id, ev.id);
      END IF;
    WHEN 'reception.confirmee' THEN
      PERFORM socle.notifier_direction(c.vendeur_id, ev.type, 'Commande reçue ' || c.reference, 'Ton stock et ta vente sont à jour. Note le règlement quand il arrive.', '/marche/boutique?c=' || c.id, ev.id);
    WHEN 'reception.ecart' THEN
      PERFORM socle.notifier_direction(c.vendeur_id, ev.type, 'Écart de pesée ' || c.reference, c.acheteur_nom || ' a reçu moins que prévu. Vérifie et réponds.', '/marche/boutique?c=' || c.id, ev.id);
    ELSE NULL;
  END CASE;
END;
$$;
INSERT INTO socle.abonnements (type, reaction) SELECT t, 'marche.prevenir' FROM unnest(ARRAY['commande.reservee', 'commande.confirmee', 'commande.prete',
  'commande.annulee', 'reception.confirmee', 'reception.ecart', 'recolte.decalee', 'recolte.confirmee']) t;

-- ============================================================================
-- 8 bis. CE QUE LES ÉCRANS LISENT
-- ============================================================================
-- Peser une récolte (ou déclarer un stock déjà là) : une opération, un lot, une entrée en stock, en un seul geste.
-- p_id vient de l'appareil : renvoyer la même pesée après une coupure ne compte pas deux fois.
CREATE FUNCTION marche.entrer_lot(p_id UUID, p_entreprise UUID, p_produit UUID, p_quantite NUMERIC, p_unite TEXT, p_cycle UUID DEFAULT NULL, p_date DATE DEFAULT current_date)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = marche, ops AS $$
DECLARE v_activite UUID; v_op UUID; v_nom TEXT;
BEGIN
  IF p_cycle IS NOT NULL THEN
    SELECT activite_id INTO v_activite FROM exploitation.cycles WHERE id = p_cycle AND entreprise_id = p_entreprise;
    IF NOT FOUND THEN RAISE EXCEPTION 'Campagne introuvable.' USING ERRCODE = 'no_data_found'; END IF;
  END IF;
  IF NOT (marche.a_delegation(p_entreprise, 'stocks') OR (v_activite IS NOT NULL AND org.peut_saisir(p_entreprise, v_activite))) THEN
    RAISE EXCEPTION 'Tu ne peux pas saisir ce stock.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF EXISTS (SELECT 1 FROM ops.lots WHERE id = p_id AND entreprise_id = p_entreprise) THEN RETURN p_id; END IF;
  IF p_quantite IS NULL OR p_quantite <= 0 THEN RAISE EXCEPTION 'Indique la quantité pesée.' USING ERRCODE = 'check_violation'; END IF;
  IF p_date > current_date THEN RAISE EXCEPTION 'La date ne peut pas être à venir.' USING ERRCODE = 'check_violation'; END IF;
  SELECT nom INTO v_nom FROM ref.produits WHERE id = p_produit;
  INSERT INTO ops.lots (id, entreprise_id, produit_id, code, origine, cycle_id)
  VALUES (p_id, p_entreprise, p_produit, to_char(p_date, 'YYMMDD') || '-' || upper(left(p_id::TEXT, 6)), CASE WHEN p_cycle IS NULL THEN 'stock_initial' ELSE 'recolte' END, p_cycle);
  INSERT INTO ops.operations (entreprise_id, type_operation, libelle, date_operation, activite_id, cycle_id, source)
  VALUES (p_entreprise, CASE WHEN p_cycle IS NULL THEN 'inventaire' ELSE 'recolte' END, left(CASE WHEN p_cycle IS NULL THEN 'Stock de départ : ' ELSE 'Récolte : ' END || v_nom, 200), p_date, v_activite, p_cycle, 'formulaire')
  RETURNING id INTO v_op;
  INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id)
  VALUES (p_entreprise, v_op, 'entree', 'quantite', p_quantite, p_unite, p_produit, p_id);
  RETURN p_id;
END;
$$;

-- Ce qui reste à vendre dans chaque lot : la même règle que publier_offre, en unité de base.
CREATE FUNCTION marche.lots_vendables(p_entreprise UUID)
RETURNS TABLE (lot_id UUID, code TEXT, produit_id UUID, produit TEXT, cycle_id UUID, reste NUMERIC, unite TEXT, vente_possible_le DATE)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche, ops AS $$
  SELECT * FROM (
    SELECT l.id, l.code, l.produit_id, p.nom, l.cycle_id,
           sum(m.quantite_base) - COALESCE((SELECT sum((CASE WHEN o.statut IN ('publiee', 'pause') THEN o.quantite - o.vendue ELSE o.reservee END) * u.facteur_base)
             FROM marche.offres o JOIN ref.unites u ON u.code = o.unite WHERE o.lot_id = l.id), 0) AS reste,
           m.unite_base, ops.vente_possible_le(l.cycle_id)
    FROM ops.lots l JOIN ref.produits p ON p.id = l.produit_id JOIN ops.mouvements_stock m ON m.lot_id = l.id
    WHERE l.entreprise_id = p_entreprise AND NOT l.clos AND marche.est_vendeur(p_entreprise)
    GROUP BY l.id, p.nom, m.unite_base) x
  WHERE x.reste > 0 ORDER BY x.nom, x.code;
$$;

-- Le catalogue : une ligne par offre, avec ce qu'il faut pour choisir. Les règles d'accès des tables s'appliquent.
CREATE VIEW marche.catalogue WITH (security_invoker = true) AS
SELECT o.id, o.entreprise_id, o.nature, o.produit_id, p.nom AS produit, p.categorie, o.titre, o.description, o.photos, o.unite, u.libelle AS unite_libelle, u.unite_base, u.facteur_base,
       o.prix_unitaire, o.paliers, o.quantite - o.reservee - o.vendue AS reste, o.minimum, o.disponible_le, o.lot_id IS NOT NULL AS recoltee, o.froid, o.vivant, o.retrait, o.livraison, o.statut, o.cree_le,
       b.nom AS vendeur, b.adresse AS boutique, b.ville, b.verifiee_le IS NOT NULL AS verifiee,
       (SELECT round(avg(a.note), 1) FROM marche.avis a WHERE a.vendeur_id = o.entreprise_id) AS note,
       (SELECT count(*) FROM marche.avis a WHERE a.vendeur_id = o.entreprise_id) AS avis
FROM marche.offres o JOIN marche.boutiques b ON b.entreprise_id = o.entreprise_id JOIN ref.produits p ON p.id = o.produit_id JOIN ref.unites u ON u.code = o.unite;
GRANT SELECT ON marche.catalogue TO anon, authenticated, service_role;

-- L'acheteur voit où retirer dès que la commande est confirmée, jamais avant.
CREATE FUNCTION marche.adresse_retrait(p_commande UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = marche, extensions AS $$
  SELECT jsonb_build_object('nom', l.nom, 'ville', l.ville, 'quartier', l.quartier, 'repere', l.repere, 'code_court', l.code_court, 'horaires', b.horaires,
    'lat', ST_Y(l.position::geometry), 'lng', ST_X(l.position::geometry))
  FROM marche.commandes c JOIN marche.boutiques b ON b.entreprise_id = c.vendeur_id JOIN socle.lieux l ON l.id = b.lieu_retrait_id
  WHERE c.id = p_commande AND c.remise = 'retrait' AND c.statut IN ('confirmee', 'prete') AND marche.voit_commande(c.id);
$$;

-- ============================================================================
-- 9. DROITS D'APPEL : ce que l'application appelle, et rien d'autre.
-- ============================================================================
DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig, p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'marche' LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
    IF f.proname = ANY (ARRAY['publier_offre', 'changer_statut_offre', 'decaler_recolte', 'confirmer_recolte', 'commander', 'confirmer_commande', 'preparer_commande',
        'annuler_commande', 'receptionner', 'accepter_ecart', 'enregistrer_reglement', 'total_commande', 'entrer_lot', 'lots_vendables', 'adresse_retrait', 'a_delegation', 'est_vendeur', 'est_acheteur', 'voit_commande']) THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
    ELSIF f.proname IN ('boutique_visible', 'prix_pour') THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f.sig);
    END IF;
  END LOOP;
END $$;
