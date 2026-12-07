-- Cultiso · Écosystème Marché Agricole complet (Lot A : Schéma « marche », multi-acteurs, séquestre, logistique, stockage, RLS).
-- Plan maître : 2_Pilotage/02_Strategie-et-plans/PLAN-EXECUTION-MARCHE-COMPLET.md
-- Dépend de : 20261128130000_v03_t3_renommage_physique.sql (schémas core, ops) & 20261128110000_v03_cycles_taches_operations.sql.
-- IMPORTANT : À appliquer sur base locale puis en ligne UNIQUEMENT avec le feu vert explicite de Remyaga
--             (et exposer le schéma « marche » dans Settings > API sur Supabase).
-- Retour arrière : supabase/en-ligne/20261203_marche_retour_arriere.sql.

CREATE SCHEMA IF NOT EXISTS marche;
GRANT USAGE ON SCHEMA marche TO anon, authenticated, service_role;

-- 1. Boutiques & Profils multi-rôles (16 familles d'acteurs A1-F3, double flux achat/vente, KYC & agréments F3)
CREATE TABLE IF NOT EXISTS marche.boutiques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE CASCADE,
  proprietaire_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$' AND length(slug) BETWEEN 2 AND 90),
  nom TEXT NOT NULL CHECK (length(nom) BETWEEN 2 AND 140),
  famille_acteur TEXT NOT NULL CHECK (famille_acteur IN (
    'A1_intrants_vegetaux', 'A2_intrants_elevage_veto', 'A3_machinistes_equipements',
    'B1_producteur_vegetal', 'B2_producteur_animal_halieutique',
    'C1_transformateur_industrie', 'C2_economie_circulaire',
    'D1_collecteur_grossiste', 'D2_stockage_conservation', 'D3_transporteur_logistique',
    'D4_horeca_restauration', 'D5_detaillant_marche',
    'E1_consommateur', 'F1_expert_technique', 'F2_financeur_assureur', 'F3_certificateur'
  )),
  roles_actifs TEXT[] NOT NULL DEFAULT ARRAY['vendeur']::TEXT[],
  description TEXT,
  pays TEXT NOT NULL DEFAULT 'TG' CHECK (pays IN ('TG', 'BJ', 'CI', 'SN', 'GN')),
  region TEXT,
  ville TEXT NOT NULL CHECK (length(ville) BETWEEN 2 AND 120),
  depots_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  horaires_retrait TEXT,
  statut_ouverture TEXT NOT NULL DEFAULT 'ouvert' CHECK (statut_ouverture IN ('ouvert', 'ferme', 'en_pause')),
  telephone_whatsapp TEXT,
  lien_communaute_whatsapp TEXT,
  kyc_statut TEXT NOT NULL DEFAULT 'non_soumis' CHECK (kyc_statut IN ('non_soumis', 'en_verification', 'verifie', 'rejete')),
  agrement_f3_statut TEXT NOT NULL DEFAULT 'non_requis' CHECK (agrement_f3_statut IN ('non_requis', 'en_attente', 'homologue', 'suspendu')),
  agrement_f3_numero TEXT,
  onboarding_etapes JSONB NOT NULL DEFAULT '{"profil":true,"identite":false,"depots":false,"horaires":false,"kyc":false,"logistique":false,"paiement":false}'::jsonb,
  note_moyenne NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (note_moyenne BETWEEN 0 AND 5),
  nombre_avis INTEGER NOT NULL DEFAULT 0 CHECK (nombre_avis >= 0),
  actif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_boutiques_pays_famille ON marche.boutiques(pays, famille_acteur, actif);
CREATE INDEX IF NOT EXISTS idx_marche_boutiques_entreprise ON marche.boutiques(entreprise_id);
CREATE TRIGGER update_marche_boutiques_modtime BEFORE UPDATE ON marche.boutiques
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 1b. Données sensibles KYC, pièces F3 et coordonnées d'encaissement (zéro accès anonyme)
CREATE TABLE IF NOT EXISTS marche.boutiques_privees (
  boutique_id UUID PRIMARY KEY REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  compte_mobile_money JSONB NOT NULL DEFAULT '{}'::jsonb,
  iban TEXT,
  kyc_pieces JSONB NOT NULL DEFAULT '[]'::jsonb,
  agrement_f3_pieces JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Offres polymorphes (11 familles, 4 modes, multi-tarifs Détail/HORECA/Gros, poids variable, DAR/froid, consignes)
CREATE TABLE IF NOT EXISTS marche.offres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE SET NULL,
  cycle_id UUID,
  entrepot_id UUID,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 2 AND 160),
  famille_produit TEXT NOT NULL CHECK (famille_produit IN (
    'intrants_vegetaux', 'intrants_elevage_veto', 'jeunes_plants_poussins_alevins',
    'animaux_viandes_oeufs', 'aquaculture_peche', 'vegetaux_frais_secs',
    'transformes_locaux', 'machines_pieces_energie', 'stockage_froid_logistique',
    'economie_circulaire_bsf', 'services_expertise'
  )),
  mode_offre TEXT NOT NULL DEFAULT 'stock' CHECK (mode_offre IN ('stock', 'precommande_cycle', 'location_service', 'flux_circulaire')),
  description TEXT,
  unite TEXT NOT NULL DEFAULT 'kg' CHECK (length(unite) BETWEEN 1 AND 30),
  prix_detail_fcfa INTEGER NOT NULL CHECK (prix_detail_fcfa >= 0),
  prix_horeca_fcfa INTEGER CHECK (prix_horeca_fcfa IS NULL OR prix_horeca_fcfa >= 0),
  seuil_horeca_unite NUMERIC CHECK (seuil_horeca_unite IS NULL OR seuil_horeca_unite > 0),
  prix_gros_fcfa INTEGER CHECK (prix_gros_fcfa IS NULL OR prix_gros_fcfa >= 0),
  seuil_gros_unite NUMERIC CHECK (seuil_gros_unite IS NULL OR seuil_gros_unite > 0),
  stock_disponible NUMERIC NOT NULL DEFAULT 0 CHECK (stock_disponible >= 0),
  poids_variable BOOLEAN NOT NULL DEFAULT false,
  prevente_date_disponibilite DATE,
  etiquette_anti_gaspi BOOLEAN NOT NULL DEFAULT false,
  substance_active TEXT,
  dar_jours INTEGER CHECK (dar_jours IS NULL OR dar_jours >= 0),
  chaine_froid_requise BOOLEAN NOT NULL DEFAULT false,
  homologation_requise BOOLEAN NOT NULL DEFAULT false,
  consigne_active BOOLEAN NOT NULL DEFAULT false,
  consigne_libelle TEXT,
  consigne_montant_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (consigne_montant_fcfa >= 0),
  attributs JSONB NOT NULL DEFAULT '{}'::jsonb,
  images_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  pays TEXT NOT NULL DEFAULT 'TG' CHECK (pays IN ('TG', 'BJ', 'CI', 'SN', 'GN')),
  ville TEXT NOT NULL CHECK (length(ville) BETWEEN 2 AND 120),
  en_vitrine BOOLEAN NOT NULL DEFAULT true,
  actif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_offres_recherche ON marche.offres(famille_produit, pays, actif, en_vitrine);
CREATE INDEX IF NOT EXISTS idx_marche_offres_boutique ON marche.offres(boutique_id, actif);
CREATE INDEX IF NOT EXISTS idx_marche_offres_substance ON marche.offres(substance_active) WHERE substance_active IS NOT NULL;
CREATE TRIGGER update_marche_offres_modtime BEFORE UPDATE ON marche.offres
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 3. Commandes acheteur (unifiées) & Sous-commandes scindées par boutique vendeuse + Pesée + OTP + Bouclage Gestion
CREATE TABLE IF NOT EXISTS marche.commandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE CHECK (length(reference) BETWEEN 4 AND 40),
  acheteur_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  acheteur_entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE SET NULL,
  client_nom TEXT NOT NULL CHECK (length(client_nom) BETWEEN 2 AND 140),
  client_telephone TEXT NOT NULL CHECK (length(client_telephone) BETWEEN 6 AND 40),
  client_email TEXT,
  pays TEXT NOT NULL DEFAULT 'TG' CHECK (pays IN ('TG', 'BJ', 'CI', 'SN', 'GN')),
  adresse_livraison TEXT NOT NULL,
  mode_logistique TEXT NOT NULL CHECK (mode_logistique IN ('retrait_ferme', 'cluster_quartier', 'express_24h', 'vendeur')),
  mode_paiement TEXT NOT NULL CHECK (mode_paiement IN (
    'mobile_money_total', 'acompte_30_solde', 'bon_commande_b2b', 'whatsapp_direct', 'paiement_livraison', 'troc_barter'
  )),
  operateur_mobile_money TEXT,
  agregateur_paiement TEXT CHECK (agregateur_paiement IS NULL OR agregateur_paiement IN ('fedapay', 'paydunya', 'paygate', 'kkiapay', 'cinetpay', 'manuel')),
  agregateur_reference TEXT,
  lien_paiement_url TEXT,
  sous_total_fcfa INTEGER NOT NULL CHECK (sous_total_fcfa >= 0),
  frais_livraison_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (frais_livraison_fcfa >= 0),
  consignes_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (consignes_fcfa >= 0),
  total_fcfa INTEGER NOT NULL CHECK (total_fcfa >= 0),
  acompte_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (acompte_fcfa >= 0),
  statut_paiement TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut_paiement IN (
    'en_attente', 'attente_pesee', 'acompte_paye', 'paye_sequestre', 'libere', 'rembourse', 'echoue'
  )),
  suivi_token_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_commandes_acheteur ON marche.commandes(acheteur_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marche_commandes_ref ON marche.commandes(reference);
CREATE TRIGGER update_marche_commandes_modtime BEFORE UPDATE ON marche.commandes
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

CREATE TABLE IF NOT EXISTS marche.sous_commandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commande_id UUID NOT NULL REFERENCES marche.commandes(id) ON DELETE CASCADE,
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE RESTRICT,
  reference_lot TEXT NOT NULL UNIQUE,
  lignes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  montant_initial_fcfa INTEGER NOT NULL CHECK (montant_initial_fcfa >= 0),
  montant_final_fcfa INTEGER NOT NULL CHECK (montant_final_fcfa >= 0),
  commission_plateforme_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (commission_plateforme_fcfa >= 0),
  part_livreur_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (part_livreur_fcfa >= 0),
  net_vendeur_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (net_vendeur_fcfa >= 0),
  poids_estime_kg NUMERIC,
  poids_pese_kg NUMERIC,
  taux_humidite_pct NUMERIC,
  bon_pesee_confirme BOOLEAN NOT NULL DEFAULT false,
  consignes_caisses_dues INTEGER NOT NULL DEFAULT 0 CHECK (consignes_caisses_dues >= 0),
  statut TEXT NOT NULL DEFAULT 'nouvelle' CHECK (statut IN (
    'nouvelle', 'attente_pesee', 'confirmee', 'en_preparation', 'prete_enlevement', 'en_livraison', 'livree', 'litige', 'annulee'
  )),
  code_otp_hash TEXT,
  photo_reception_url TEXT,
  temp_reception_c NUMERIC,
  livree_le TIMESTAMPTZ,
  injection_gestion_effectuee BOOLEAN NOT NULL DEFAULT false,
  operation_gestion_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_sous_cmd_boutique ON marche.sous_commandes(boutique_id, statut);
CREATE INDEX IF NOT EXISTS idx_marche_sous_cmd_commande ON marche.sous_commandes(commande_id);
CREATE TRIGGER update_marche_sous_commandes_modtime BEFORE UPDATE ON marche.sous_commandes
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 4. Portefeuilles & Mouvements de séquestre (Escrow, COD, retraits)
CREATE TABLE IF NOT EXISTS marche.portefeuilles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulaire_type TEXT NOT NULL CHECK (titulaire_type IN ('boutique', 'livreur', 'entrepot', 'plateforme')),
  titulaire_id UUID NOT NULL,
  solde_sequestre_fcfa INTEGER NOT NULL DEFAULT 0,
  solde_disponible_fcfa INTEGER NOT NULL DEFAULT 0,
  dette_cod_fcfa INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (titulaire_type, titulaire_id)
);

CREATE TABLE IF NOT EXISTS marche.sequestre_mouvements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portefeuille_id UUID NOT NULL REFERENCES marche.portefeuilles(id) ON DELETE CASCADE,
  sous_commande_id UUID REFERENCES marche.sous_commandes(id) ON DELETE SET NULL,
  type_mouvement TEXT NOT NULL CHECK (type_mouvement IN (
    'blocage_commande', 'liberation_otp', 'commission_plateforme', 'part_livreur',
    'remboursement_litige', 'retrait_mobile_money', 'compensation_cod'
  )),
  montant_fcfa INTEGER NOT NULL,
  reference_externe TEXT,
  statut TEXT NOT NULL DEFAULT 'confirme' CHECK (statut IN ('en_attente', 'confirme', 'annule')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_sequestre_portefeuille ON marche.sequestre_mouvements(portefeuille_id, created_at DESC);

-- 5. Devis & Contrats récurrents B2B (HORECA / Transformateurs)
CREATE TABLE IF NOT EXISTS marche.devis_contrats_b2b (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acheteur_entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE SET NULL,
  acheteur_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  offre_id UUID REFERENCES marche.offres(id) ON DELETE SET NULL,
  type_demande TEXT NOT NULL CHECK (type_demande IN ('devis_ponctuel', 'contrat_recurrent', 'prevision_12_semaines')),
  produit_libelle TEXT NOT NULL,
  quantite_par_echeance NUMERIC NOT NULL CHECK (quantite_par_echeance > 0),
  unite TEXT NOT NULL DEFAULT 'kg',
  frequence TEXT CHECK (frequence IS NULL OR frequence IN ('ponctuel', 'hebdomadaire', 'bihebdomadaire', 'mensuel')),
  prix_propose_fcfa INTEGER,
  prix_contre_offre_fcfa INTEGER,
  statut TEXT NOT NULL DEFAULT 'envoyee' CHECK (statut IN ('envoyee', 'contre_offre', 'acceptee', 'active', 'cloturee', 'refusee')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER update_marche_devis_modtime BEFORE UPDATE ON marche.devis_contrats_b2b
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 6. Flotte, Livreurs PWA & Missions de livraison
CREATE TABLE IF NOT EXISTS marche.vehicules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  livreur_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  boutique_id UUID REFERENCES marche.boutiques(id) ON DELETE SET NULL,
  nom_chauffeur TEXT NOT NULL,
  telephone TEXT NOT NULL,
  type_engin TEXT NOT NULL CHECK (type_engin IN ('moto_zem', 'tricycle_cargo', 'pickup', 'camion_plateau', 'betaillere', 'camion_froid')),
  immatriculation TEXT,
  capacite_kg NUMERIC CHECK (capacite_kg IS NULL OR capacite_kg > 0),
  chaine_froid BOOLEAN NOT NULL DEFAULT false,
  zones_couvertes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  statut_disponibilite TEXT NOT NULL DEFAULT 'hors_ligne' CHECK (statut_disponibilite IN ('en_ligne', 'en_mission', 'en_pause', 'hors_ligne')),
  kyc_verifie BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER update_marche_vehicules_modtime BEFORE UPDATE ON marche.vehicules
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

CREATE TABLE IF NOT EXISTS marche.livraisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sous_commande_id UUID NOT NULL UNIQUE REFERENCES marche.sous_commandes(id) ON DELETE CASCADE,
  vehicule_id UUID REFERENCES marche.vehicules(id) ON DELETE SET NULL,
  livreur_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  mode_tournee TEXT NOT NULL DEFAULT 'direct' CHECK (mode_tournee IN ('direct', 'cluster_multi_arrets')),
  statut TEXT NOT NULL DEFAULT 'a_affecter' CHECK (statut IN (
    'a_affecter', 'acceptee', 'en_route_collecte', 'enlevement_confirme', 'en_transit', 'livree', 'incident'
  )),
  photo_enlevement_url TEXT,
  photo_livraison_url TEXT,
  signature_nom TEXT,
  incident_note TEXT,
  tarif_course_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (tarif_course_fcfa >= 0),
  cash_cod_collecte_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (cash_cod_collecte_fcfa >= 0),
  position_lat NUMERIC,
  position_lng NUMERIC,
  eta_minutes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER update_marche_livraisons_modtime BEFORE UPDATE ON marche.livraisons
  FOR EACH ROW EXECUTE PROCEDURE public.update_modified_column();

-- 7. Entrepôts Cultistock, Chambres froides & Réservations de capacités (Machines / Froid / Drones)
CREATE TABLE IF NOT EXISTS marche.entrepots_stockage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  type_installation TEXT NOT NULL CHECK (type_installation IN ('chambre_froide_solaire', 'silo_grains', 'sechoir', 'entrepot_sec')),
  ville TEXT NOT NULL,
  capacite_totale NUMERIC NOT NULL CHECK (capacite_totale > 0),
  capacite_occupee NUMERIC NOT NULL DEFAULT 0 CHECK (capacite_occupee >= 0),
  unite TEXT NOT NULL DEFAULT 'tonnes',
  tarif_jour_fcfa INTEGER NOT NULL CHECK (tarif_jour_fcfa >= 0),
  temp_cible_c NUMERIC,
  warrantage_eligible BOOLEAN NOT NULL DEFAULT false,
  actif BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS marche.reservations_capacites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  offre_id UUID REFERENCES marche.offres(id) ON DELETE SET NULL,
  entrepot_id UUID REFERENCES marche.entrepots_stockage(id) ON DELETE SET NULL,
  type_reservation TEXT NOT NULL CHECK (type_reservation IN ('machine_agricole', 'drone_traitement', 'chambre_froide', 'atelier_transformation')),
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL,
  parcelle_gps TEXT,
  montant_fcfa INTEGER NOT NULL CHECK (montant_fcfa >= 0),
  warrantage_recepisse_code TEXT,
  statut TEXT NOT NULL DEFAULT 'demandee' CHECK (statut IN ('demandee', 'confirmee', 'en_cours', 'terminee', 'annulee')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (date_fin >= date_debut)
);

-- 8. Demandes inversées (#JeCherche) & Groupement coopératif virtuel
CREATE TABLE IF NOT EXISTS marche.demandes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auteur_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE SET NULL,
  titre TEXT NOT NULL CHECK (length(titre) BETWEEN 3 AND 180),
  categorie TEXT NOT NULL,
  volume_cible_kg NUMERIC NOT NULL CHECK (volume_cible_kg > 0),
  budget_plafond_fcfa_kg INTEGER NOT NULL CHECK (budget_plafond_fcfa_kg > 0),
  acheteur_nom TEXT NOT NULL,
  type_acheteur TEXT NOT NULL,
  ville TEXT NOT NULL,
  pays TEXT NOT NULL DEFAULT 'TG' CHECK (pays IN ('TG', 'BJ', 'CI', 'SN', 'GN')),
  delai_souhaite TEXT NOT NULL,
  groupement_eligible BOOLEAN NOT NULL DEFAULT true,
  statut TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'pourvue', 'cloturee')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_marche_demandes_pays ON marche.demandes(pays, statut, created_at DESC);

CREATE TABLE IF NOT EXISTS marche.engagements_groupement (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  demande_id UUID NOT NULL REFERENCES marche.demandes(id) ON DELETE CASCADE,
  producteur_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise_id UUID REFERENCES core.entreprises(id) ON DELETE SET NULL,
  producteur_nom TEXT NOT NULL,
  quantite_kg NUMERIC NOT NULL CHECK (quantite_kg > 0),
  prix_propose_fcfa_kg INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Litiges, Avis vérifiés & Wishlists partageables
CREATE TABLE IF NOT EXISTS marche.litiges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sous_commande_id UUID NOT NULL REFERENCES marche.sous_commandes(id) ON DELETE CASCADE,
  ouvert_par_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  motif TEXT NOT NULL CHECK (motif IN ('poids_manquant', 'qualite_non_conforme', 'chaine_froid_rompue', 'retard_critique', 'produit_endommage', 'autre')),
  description TEXT NOT NULL,
  preuves_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  statut TEXT NOT NULL DEFAULT 'ouvert' CHECK (statut IN ('ouvert', 'en_arbitrage', 'resolu_remboursement', 'resolu_avoir', 'rejete')),
  decision_admin TEXT,
  montant_rembourse_fcfa INTEGER CHECK (montant_rembourse_fcfa IS NULL OR montant_rembourse_fcfa >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS marche.avis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sous_commande_id UUID NOT NULL UNIQUE REFERENCES marche.sous_commandes(id) ON DELETE CASCADE,
  boutique_id UUID NOT NULL REFERENCES marche.boutiques(id) ON DELETE CASCADE,
  auteur_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  note_produit INTEGER NOT NULL CHECK (note_produit BETWEEN 1 AND 5),
  note_livreur INTEGER CHECK (note_livreur IS NULL OR note_livreur BETWEEN 1 AND 5),
  commentaire TEXT,
  photos_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS marche.favoris_partages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auteur_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  jeton_partage TEXT NOT NULL UNIQUE,
  titre TEXT NOT NULL DEFAULT 'Liste d''achats Cultiso',
  offres_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Journal webhooks agrégateurs paiement (idempotence & sécurité)
CREATE TABLE IF NOT EXISTS marche.paiements_webhooks_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agregateur TEXT NOT NULL,
  event_id TEXT NOT NULL,
  type_evenement TEXT NOT NULL,
  statut_traitement TEXT NOT NULL CHECK (statut_traitement IN ('recu', 'traite', 'rejete', 'doublon')),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agregateur, event_id)
);

-- 11. Fonction publique sécurisée de suivi de commande sans connexion (Lot B / Suivi par référence + contact)
CREATE OR REPLACE FUNCTION marche.suivre_commande_publique(p_reference TEXT, p_contact TEXT)
RETURNS TABLE (
  reference TEXT,
  statut_paiement TEXT,
  mode_logistique TEXT,
  total_fcfa INTEGER,
  ville_depart TEXT,
  etapes JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = marche
AS $$
  SELECT
    c.reference,
    c.statut_paiement,
    c.mode_logistique,
    c.total_fcfa,
    COALESCE((SELECT b.ville FROM marche.sous_commandes sc JOIN marche.boutiques b ON b.id = sc.boutique_id WHERE sc.commande_id = c.id LIMIT 1), c.pays) AS ville_depart,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'reference_lot', sc.reference_lot,
        'statut', sc.statut,
        'livree_le', sc.livree_le
      ))
      FROM marche.sous_commandes sc WHERE sc.commande_id = c.id
    ), '[]'::jsonb) AS etapes
  FROM marche.commandes c
  WHERE lower(c.reference) = lower(trim(p_reference))
    AND (
      regexp_replace(c.client_telephone, '\D', '', 'g') = regexp_replace(trim(p_contact), '\D', '', 'g')
      OR (c.client_email IS NOT NULL AND lower(c.client_email) = lower(trim(p_contact)))
    )
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION marche.suivre_commande_publique(TEXT, TEXT) TO anon, authenticated;

-- 12. RLS strict multi-tenant
ALTER TABLE marche.boutiques ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.boutiques_privees ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.offres ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.sous_commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.portefeuilles ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.sequestre_mouvements ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.devis_contrats_b2b ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.vehicules ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.livraisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.entrepots_stockage ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.reservations_capacites ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.demandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.engagements_groupement ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.litiges ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.avis ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.favoris_partages ENABLE ROW LEVEL SECURITY;
ALTER TABLE marche.paiements_webhooks_log ENABLE ROW LEVEL SECURITY;

-- Lecture publique contrôlée (vitrine SEO)
CREATE POLICY marche_boutiques_public_read ON marche.boutiques
  FOR SELECT TO anon, authenticated USING (actif = true);
CREATE POLICY marche_boutiques_owner_write ON marche.boutiques
  FOR ALL TO authenticated
  USING (proprietaire_user_id = auth.uid() OR (entreprise_id IS NOT NULL AND core.peut_gerer(entreprise_id)))
  WITH CHECK (proprietaire_user_id = auth.uid() OR (entreprise_id IS NOT NULL AND core.peut_gerer(entreprise_id)));

CREATE POLICY marche_boutiques_privees_owner ON marche.boutiques_privees
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM marche.boutiques b
      WHERE b.id = boutique_id
        AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.peut_gerer(b.entreprise_id)))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM marche.boutiques b
      WHERE b.id = boutique_id
        AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.peut_gerer(b.entreprise_id)))
    )
  );

CREATE POLICY marche_offres_public_read ON marche.offres
  FOR SELECT TO anon, authenticated USING (actif = true AND en_vitrine = true);
CREATE POLICY marche_offres_seller_write ON marche.offres
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM marche.boutiques b
      WHERE b.id = boutique_id
        AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.peut_gerer(b.entreprise_id)))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM marche.boutiques b
      WHERE b.id = boutique_id
        AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.peut_gerer(b.entreprise_id)))
    )
  );

-- Commandes & Sous-commandes (zéro accès anon direct)
CREATE POLICY marche_commandes_user ON marche.commandes
  FOR ALL TO authenticated
  USING (acheteur_user_id = auth.uid() OR (acheteur_entreprise_id IS NOT NULL AND core.est_equipe(acheteur_entreprise_id)))
  WITH CHECK (acheteur_user_id = auth.uid() OR (acheteur_entreprise_id IS NOT NULL AND core.est_equipe(acheteur_entreprise_id)));

CREATE POLICY marche_sous_cmd_access ON marche.sous_commandes
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM marche.commandes c WHERE c.id = commande_id AND (c.acheteur_user_id = auth.uid() OR (c.acheteur_entreprise_id IS NOT NULL AND core.est_equipe(c.acheteur_entreprise_id))))
    OR EXISTS (SELECT 1 FROM marche.boutiques b WHERE b.id = boutique_id AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.est_equipe(b.entreprise_id))))
    OR EXISTS (SELECT 1 FROM marche.livraisons l WHERE l.sous_commande_id = id AND l.livreur_user_id = auth.uid())
  );

-- Demandes & Groupements (#JeCherche)
CREATE POLICY marche_demandes_read ON marche.demandes
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY marche_demandes_write ON marche.demandes
  FOR ALL TO authenticated
  USING (auteur_user_id = auth.uid() OR (entreprise_id IS NOT NULL AND core.est_equipe(entreprise_id)))
  WITH CHECK (auteur_user_id = auth.uid() OR (entreprise_id IS NOT NULL AND core.est_equipe(entreprise_id)));

CREATE POLICY marche_engagements_read ON marche.engagements_groupement
  FOR SELECT TO authenticated USING (true);
CREATE POLICY marche_engagements_write ON marche.engagements_groupement
  FOR ALL TO authenticated USING (producteur_user_id = auth.uid()) WITH CHECK (producteur_user_id = auth.uid());

-- Devis B2B, Véhicules, Livraisons, Entrepôts, Réservations, Litiges, Avis, Favoris
CREATE POLICY marche_devis_access ON marche.devis_contrats_b2b
  FOR ALL TO authenticated
  USING (
    acheteur_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM marche.boutiques b WHERE b.id = boutique_id AND (b.proprietaire_user_id = auth.uid() OR (b.entreprise_id IS NOT NULL AND core.est_equipe(b.entreprise_id))))
  )
  WITH CHECK (acheteur_user_id = auth.uid() OR EXISTS (SELECT 1 FROM marche.boutiques b WHERE b.id = boutique_id AND b.proprietaire_user_id = auth.uid()));

CREATE POLICY marche_vehicules_owner ON marche.vehicules
  FOR ALL TO authenticated USING (livreur_user_id = auth.uid()) WITH CHECK (livreur_user_id = auth.uid());

CREATE POLICY marche_livraisons_access ON marche.livraisons
  FOR ALL TO authenticated
  USING (
    livreur_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM marche.sous_commandes sc JOIN marche.boutiques b ON b.id = sc.boutique_id
      WHERE sc.id = sous_commande_id AND b.proprietaire_user_id = auth.uid()
    )
  );

CREATE POLICY marche_entrepots_read ON marche.entrepots_stockage
  FOR SELECT TO anon, authenticated USING (actif = true);
CREATE POLICY marche_entrepots_write ON marche.entrepots_stockage
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM marche.boutiques b WHERE b.id = boutique_id AND b.proprietaire_user_id = auth.uid()));

CREATE POLICY marche_reservations_access ON marche.reservations_capacites
  FOR ALL TO authenticated
  USING (
    client_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM marche.boutiques b WHERE b.id = boutique_id AND b.proprietaire_user_id = auth.uid())
  )
  WITH CHECK (client_user_id = auth.uid());

CREATE POLICY marche_litiges_access ON marche.litiges
  FOR ALL TO authenticated
  USING (
    ouvert_par_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM marche.sous_commandes sc JOIN marche.boutiques b ON b.id = sc.boutique_id WHERE sc.id = sous_commande_id AND b.proprietaire_user_id = auth.uid())
  )
  WITH CHECK (ouvert_par_user_id = auth.uid());

CREATE POLICY marche_avis_read ON marche.avis FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY marche_avis_write ON marche.avis FOR INSERT TO authenticated WITH CHECK (auteur_user_id = auth.uid());

CREATE POLICY marche_favoris_owner ON marche.favoris_partages FOR ALL TO authenticated USING (auteur_user_id = auth.uid()) WITH CHECK (auteur_user_id = auth.uid());

CREATE OR REPLACE FUNCTION marche.lire_wishlist_partagee(p_jeton TEXT)
RETURNS TABLE (titre TEXT, offres_ids UUID[])
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = marche
AS $$
  SELECT f.titre, f.offres_ids FROM marche.favoris_partages f WHERE f.jeton_partage = trim(p_jeton) LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION marche.lire_wishlist_partagee(TEXT) TO anon, authenticated;

-- Droits d'accès par défaut (tables financières, privées & webhooks réservées au propriétaire ou service_role)
GRANT SELECT ON marche.boutiques, marche.offres, marche.demandes, marche.entrepots_stockage, marche.avis TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON marche.boutiques, marche.boutiques_privees, marche.offres, marche.commandes, marche.devis_contrats_b2b, marche.vehicules, marche.livraisons, marche.entrepots_stockage, marche.reservations_capacites, marche.demandes, marche.engagements_groupement, marche.litiges, marche.avis, marche.favoris_partages TO authenticated;
GRANT SELECT ON marche.sous_commandes, marche.portefeuilles, marche.sequestre_mouvements TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA marche TO service_role;
