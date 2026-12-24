-- Cultiso, tous les types d'utilisateurs (1 sur 2) : les organisations et ce qui les relie.
-- Références : CASQUETTES-ET-PASSAGES.md §4 à §7, INTERFACES-PAR-TYPE-D-UTILISATEUR.md §10, §15, §16, §18, §19.
-- PAS appliqué en ligne : attend le feu vert de Remyaga. Même appliqué, tout reste fermé par les drapeaux.
--
-- Quatre règles tenues ici, pas par l'écran :
--   1. un lien entre deux organisations est demandé par l'une, accepté par l'autre, et chacune peut le rompre ;
--   2. c'est l'entreprise qui choisit ce qu'elle montre, et elle change d'avis quand elle veut ;
--   3. pas de juge et partie : on ne vérifie, ne finance ni ne certifie ce qui nous concerne ;
--   4. Cultiso ne garde pas l'argent : prêts, parts et paies sont notés, jamais encaissés.

CREATE SCHEMA reseau;
GRANT USAGE ON SCHEMA reseau TO authenticated, service_role;

INSERT INTO socle.drapeaux (cle, actif, note) VALUES
  ('reseau.cooperative', false, 'Coopérative : membres, collecte, parts, achats groupés'),
  ('reseau.partenaires', false, 'Banques et programmes : dossiers, portefeuille, indicateurs'),
  ('reseau.conservation', false, 'Chambres froides et magasins (prévu pour 2028)'),
  ('reseau.liens', false, 'Mes partages et mes suivis : qui voit quoi'),
  ('personne.passages', false, 'Faire plus avec Cultiso : ajouter une casquette ou une activité'),
  ('reseau.verifications', false, 'File de vérification de l''équipe Cultiso')
ON CONFLICT (cle) DO NOTHING;
INSERT INTO socle.parametres (cle, valeur, note) VALUES
  ('prevision_fermes_min', '5', 'Nombre de fermes sous lequel aucune prévision de zone n''est montrée (décision du 20/12/2026)')
ON CONFLICT (cle) DO NOTHING;
INSERT INTO ref.types_operation (code, libelle, famille, sens_tresorerie, sens_stock, ordre) VALUES
  ('collecte', 'Apport d''un membre', 'matiere', 0, 1, 56),
  ('consommation_personnelle', 'Pris pour la maison', 'matiere', 0, -1, 57)
ON CONFLICT DO NOTHING;

CREATE FUNCTION socle.exiger_drapeau(p_cle TEXT) RETURNS VOID LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = socle AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connecte-toi d''abord.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF NOT socle.drapeau_actif(p_cle) THEN RAISE EXCEPTION 'Cette fonction n''est pas encore ouverte.' USING ERRCODE = 'check_violation'; END IF;
END;
$$;

-- Écrit le signal et prévient tout de suite la personne ou la direction concernée.
CREATE FUNCTION socle.signaler(p_type TEXT, p_objet_type TEXT, p_objet UUID, p_entreprise UUID, p_user UUID, p_titre TEXT, p_corps TEXT, p_lien TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = socle AS $$
DECLARE v BIGINT;
BEGIN
  INSERT INTO socle.evenements (type, entreprise_id, objet_type, objet_id, donnees, auteur, traite_le)
  VALUES (p_type, p_entreprise, p_objet_type, p_objet, '{}', auth.uid(), now()) RETURNING id INTO v;
  IF p_user IS NOT NULL THEN PERFORM socle.notifier(p_user, p_entreprise, p_type, p_titre, p_corps, p_lien, v);
  ELSE PERFORM socle.notifier_direction(p_entreprise, p_type, p_titre, p_corps, p_lien, v); END IF;
END;
$$;

-- ============================================================================
-- 1. CE QU'UNE ENTREPRISE FAIT EN PLUS DE PRODUIRE
-- ============================================================================
CREATE TABLE org.modules_entreprise (
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  module TEXT NOT NULL CHECK (module IN ('boutique', 'restauration', 'livraison', 'groupement', 'agrofourniture', 'conservation')),
  -- Ce qui demande un agrément attend le contrôle de Cultiso ; le reste de l'entreprise continue.
  etat TEXT NOT NULL CHECK (etat IN ('actif', 'en_attente', 'eteint')),
  verifie_le TIMESTAMPTZ,
  allume_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entreprise_id, module)
);
CREATE FUNCTION org.module_actif(p_entreprise UUID, p_module TEXT) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT EXISTS (SELECT 1 FROM org.modules_entreprise WHERE entreprise_id = p_entreprise AND module = p_module AND etat = 'actif');
$$;
CREATE FUNCTION org.regler_module(p_entreprise UUID, p_module TEXT, p_allumer BOOLEAN) RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
DECLARE v_etat TEXT;
BEGIN
  IF NOT org.peut_gerer(p_entreprise) THEN RAISE EXCEPTION 'Seule la direction choisit les activités.' USING ERRCODE = 'insufficient_privilege'; END IF;
  INSERT INTO org.modules_entreprise (entreprise_id, module, etat)
  VALUES (p_entreprise, p_module, CASE WHEN NOT p_allumer THEN 'eteint' WHEN p_module IN ('livraison', 'agrofourniture', 'conservation') THEN 'en_attente' ELSE 'actif' END)
  -- Éteindre n'est pas supprimer : ce qui a été vérifié une fois se rallume sans nouveau contrôle.
  ON CONFLICT (entreprise_id, module) DO UPDATE SET etat = CASE WHEN EXCLUDED.etat = 'en_attente' AND org.modules_entreprise.verifie_le IS NOT NULL THEN 'actif' ELSE EXCLUDED.etat END
  RETURNING etat INTO v_etat;
  RETURN v_etat;
END;
$$;

-- « Ouvrir ma boutique », « Préparer mon projet » : une entreprise en un geste. La casquette « Moi » ne bouge pas.
CREATE FUNCTION org.ouvrir_entreprise(p_id UUID, p_nom TEXT, p_ville TEXT, p_en_projet BOOLEAN DEFAULT false, p_module TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connecte-toi d''abord.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF EXISTS (SELECT 1 FROM org.entreprises WHERE id = p_id) THEN
    IF org.role_effectif(p_id) IS DISTINCT FROM 'proprietaire' THEN RAISE EXCEPTION 'Entreprise introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
    RETURN p_id;
  END IF;
  IF length(btrim(COALESCE(p_nom, ''))) < 2 THEN RAISE EXCEPTION 'Donne un nom à ton entreprise.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO org.entreprises (id, nom, ville, statut, cree_par) VALUES (p_id, btrim(p_nom), NULLIF(btrim(p_ville), ''), CASE WHEN p_en_projet THEN 'en_projet' ELSE 'active' END, auth.uid());
  IF p_module IS NOT NULL THEN PERFORM org.regler_module(p_id, p_module, true); END IF;
  RETURN p_id;
END;
$$;

-- Quitter un poste : l'historique reste à l'entreprise, la personne garde sa casquette « Moi ».
CREATE FUNCTION org.quitter(p_entreprise UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
BEGIN
  IF NOT org.est_membre(p_entreprise) THEN RAISE EXCEPTION 'Tu ne fais pas partie de cette entreprise.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF org.role_effectif(p_entreprise) = 'proprietaire' AND NOT EXISTS (SELECT 1 FROM org.membres WHERE entreprise_id = p_entreprise AND role = 'proprietaire' AND user_id <> auth.uid()) THEN
    RAISE EXCEPTION 'Transmets d''abord l''entreprise à quelqu''un, ou archive-la.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE org.postes_actifs SET fin = GREATEST(now(), debut) WHERE entreprise_id = p_entreprise AND titulaire_id = auth.uid() AND fin IS NULL;
  DELETE FROM org.membres WHERE entreprise_id = p_entreprise AND user_id = auth.uid();
  PERFORM socle.signaler('poste.quitte', 'entreprise', p_entreprise, p_entreprise, NULL, 'Quelqu''un a quitté l''équipe', 'Ses tâches en cours sont à reprendre.', '/gestion/equipe');
END;
$$;

-- Transmettre : la personne choisie est déjà dans l'équipe. L'ancien propriétaire devient gérant et peut partir ensuite.
CREATE FUNCTION org.transmettre(p_entreprise UUID, p_nouveau UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = org AS $$
BEGIN
  IF org.role_effectif(p_entreprise) IS DISTINCT FROM 'proprietaire' THEN RAISE EXCEPTION 'Seul le propriétaire peut transmettre.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_nouveau = auth.uid() OR COALESCE(org.role_effectif_de(p_entreprise, p_nouveau), 'observateur') IN ('conseiller', 'observateur') THEN
    RAISE EXCEPTION 'Choisis quelqu''un de l''équipe.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE org.membres SET role = 'proprietaire' WHERE entreprise_id = p_entreprise AND user_id = p_nouveau;
  UPDATE org.membres SET role = 'gerant' WHERE entreprise_id = p_entreprise AND user_id = auth.uid();
  PERFORM socle.signaler('entreprise.transmise', 'entreprise', p_entreprise, p_entreprise, p_nouveau, 'L''entreprise est à toi', 'Tu en es maintenant propriétaire.', '/accueil');
END;
$$;

-- « Mes suivis » : le comptable de cabinet, le conseiller et l'associé voient toutes les entreprises qui les ont invités.
CREATE FUNCTION org.mes_suivis()
RETURNS TABLE (entreprise_id UUID, nom TEXT, ville TEXT, role TEXT, a_confirmer BIGINT, taches_en_retard BIGINT, derniere_ecriture DATE)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT e.id, e.nom, e.ville, m.role,
    CASE WHEN m.role = 'comptable' THEN (SELECT count(*) FROM ops.operations o WHERE o.entreprise_id = e.id AND o.statut = 'a_confirmer') END,
    CASE WHEN m.role = 'comptable' THEN (SELECT count(*) FROM ops.taches t WHERE t.entreprise_id = e.id AND t.etat IN ('a_faire', 'en_cours') AND t.debut + COALESCE(t.duree_jours, 0) < current_date) END,
    CASE WHEN m.role = 'comptable' THEN (SELECT max(o.date_operation) FROM ops.operations o WHERE o.entreprise_id = e.id AND o.statut <> 'annulee') END
  FROM org.membres m JOIN org.entreprises e ON e.id = m.entreprise_id
  WHERE m.user_id = auth.uid() AND m.role IN ('comptable', 'conseiller', 'observateur') AND e.statut <> 'archivee' ORDER BY e.nom;
$$;

-- Le producteur qui mange sa production : le stock et le coût de revient restent justes.
CREATE FUNCTION ops.consommer(p_id UUID, p_entreprise UUID, p_lot UUID, p_quantite NUMERIC, p_unite TEXT) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = ops AS $$
DECLARE v_lot ops.lots; v_reste NUMERIC; u ref.unites;
BEGIN
  IF NOT marche.a_delegation(p_entreprise, 'stocks') THEN RAISE EXCEPTION 'Tu ne peux pas toucher à ce stock.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF EXISTS (SELECT 1 FROM ops.operations WHERE id = p_id AND entreprise_id = p_entreprise) THEN RETURN; END IF;
  SELECT * INTO v_lot FROM ops.lots WHERE id = p_lot AND entreprise_id = p_entreprise FOR UPDATE;
  SELECT * INTO u FROM ref.unites WHERE code = p_unite;
  IF v_lot.id IS NULL OR u.code IS NULL OR COALESCE(p_quantite, 0) <= 0 THEN RAISE EXCEPTION 'Indique le lot et la quantité prise.' USING ERRCODE = 'check_violation'; END IF;
  SELECT COALESCE(sum(m.quantite_base), 0) - COALESCE((SELECT sum((CASE WHEN o.statut IN ('publiee', 'pause') THEN o.quantite - o.vendue ELSE o.reservee END) * x.facteur_base)
      FROM marche.offres o JOIN ref.unites x ON x.code = o.unite WHERE o.lot_id = p_lot), 0)
    INTO v_reste FROM ops.mouvements_stock m WHERE m.lot_id = p_lot AND m.unite_base = u.unite_base;
  IF p_quantite * u.facteur_base > v_reste THEN RAISE EXCEPTION 'STOCK_INSUFFISANT: il ne reste pas autant, une fois les commandes servies.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO ops.operations (id, entreprise_id, type_operation, libelle, cycle_id, source)
  SELECT p_id, p_entreprise, 'consommation_personnelle', left('Pris pour la maison : ' || p.nom, 200), v_lot.cycle_id, 'formulaire' FROM ref.produits p WHERE p.id = v_lot.produit_id;
  INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id)
  VALUES (p_entreprise, p_id, 'sortie', 'quantite', p_quantite, p_unite, v_lot.produit_id, p_lot);
END;
$$;

-- ============================================================================
-- 2. DEVENIR PARTENAIRE OU EXPERT : une candidature, contrôlée par Cultiso
-- ============================================================================
ALTER TABLE org.entreprises ADD COLUMN genre_partenaire TEXT CHECK (genre_partenaire IS NULL OR genre_partenaire IN ('financeur', 'programme'));
CREATE TABLE reseau.candidatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  genre TEXT NOT NULL CHECK (genre IN ('financeur', 'programme', 'expert')),
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 160),
  ville TEXT CHECK (ville IS NULL OR length(ville) <= 120),
  specialites TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(specialites) <= 12),
  message TEXT NOT NULL CHECK (length(btrim(message)) BETWEEN 10 AND 2000),
  statut TEXT NOT NULL DEFAULT 'envoyee' CHECK (statut IN ('envoyee', 'acceptee', 'refusee')),
  motif TEXT CHECK (motif IS NULL OR length(motif) <= 500),
  organisation_id UUID REFERENCES org.entreprises(id) ON DELETE SET NULL,
  decide_par UUID,
  decide_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_candidature_ouverte ON reseau.candidatures (user_id, genre) WHERE statut = 'envoyee';
ALTER TABLE reseau.candidatures ENABLE ROW LEVEL SECURITY;
CREATE POLICY lecture ON reseau.candidatures FOR SELECT TO authenticated USING (user_id = auth.uid() OR site.est_admin());
CREATE POLICY envoi ON reseau.candidatures FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND statut = 'envoyee' AND motif IS NULL AND organisation_id IS NULL AND decide_par IS NULL AND decide_le IS NULL);

-- ============================================================================
-- 3. LES LIENS ENTRE ORGANISATIONS
-- ============================================================================
CREATE TABLE reseau.codes (
  entreprise_id UUID PRIMARY KEY REFERENCES org.entreprises(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE DEFAULT upper(left(replace(gen_random_uuid()::TEXT, '-', ''), 10))
);
CREATE TABLE reseau.programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 160),
  objectif TEXT CHECK (objectif IS NULL OR length(objectif) <= 2000),
  debut DATE,
  fin DATE,
  statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_preparation', 'en_cours', 'termine')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin IS NULL OR debut IS NULL OR fin >= debut),
  UNIQUE (organisation_id, id)
);
CREATE TABLE reseau.liens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  entreprise_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nature TEXT NOT NULL CHECK (nature IN ('adhesion', 'programme', 'financement')),
  programme_id UUID,
  -- Ce que l'entreprise montre. Vide : l'organisation ne voit que son nom.
  portees TEXT[] NOT NULL DEFAULT '{}' CHECK (portees <@ ARRAY['production', 'recoltes', 'ventes', 'finances', 'retards']::TEXT[]),
  statut TEXT NOT NULL DEFAULT 'demande' CHECK (statut IN ('demande', 'actif', 'refuse', 'termine')),
  demande_par TEXT NOT NULL CHECK (demande_par IN ('organisation', 'entreprise')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  actif_le TIMESTAMPTZ,
  fin_le TIMESTAMPTZ,
  CHECK (organisation_id <> entreprise_id),
  CHECK ((nature = 'programme') = (programme_id IS NOT NULL)),
  FOREIGN KEY (organisation_id, programme_id) REFERENCES reseau.programmes(organisation_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX uq_lien_ouvert ON reseau.liens (organisation_id, entreprise_id, nature, COALESCE(programme_id, '00000000-0000-0000-0000-000000000000')) WHERE statut IN ('demande', 'actif');
CREATE INDEX idx_liens_entreprise ON reseau.liens (entreprise_id, statut);
CREATE TRIGGER auditer AFTER UPDATE ON reseau.liens FOR EACH ROW EXECUTE FUNCTION socle.auditer();
-- Le journal des lectures : l'entreprise sait quel jour on a regardé quoi.
CREATE TABLE reseau.lectures (
  lien_id UUID NOT NULL REFERENCES reseau.liens(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  jour DATE NOT NULL DEFAULT current_date,
  portees TEXT[] NOT NULL,
  PRIMARY KEY (lien_id, user_id, jour)
);

CREATE FUNCTION reseau.drapeau_de(p_nature TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_nature WHEN 'adhesion' THEN 'reseau.cooperative' ELSE 'reseau.partenaires' END;
$$;
CREATE FUNCTION reseau.peut_porter(p_organisation UUID, p_nature TEXT) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = org AS $$
  SELECT CASE p_nature WHEN 'adhesion' THEN org.module_actif(p_organisation, 'groupement')
    ELSE EXISTS (SELECT 1 FROM org.entreprises WHERE id = p_organisation AND famille = 'partenaire' AND genre_partenaire = CASE p_nature WHEN 'financement' THEN 'financeur' ELSE 'programme' END) END;
$$;
CREATE FUNCTION reseau.mon_code(p_entreprise UUID) RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v TEXT;
BEGIN
  IF NOT org.peut_gerer(p_entreprise) THEN RAISE EXCEPTION 'Seule la direction voit ce code.' USING ERRCODE = 'insufficient_privilege'; END IF;
  INSERT INTO reseau.codes (entreprise_id) VALUES (p_entreprise) ON CONFLICT DO NOTHING;
  SELECT code INTO v FROM reseau.codes WHERE entreprise_id = p_entreprise;
  RETURN v;
END;
$$;

-- L'une demande avec le code de l'autre. Si c'est l'entreprise qui demande, elle dit déjà ce qu'elle montre.
CREATE FUNCTION reseau.demander_lien(p_moi UUID, p_code TEXT, p_nature TEXT, p_programme UUID DEFAULT NULL, p_portees TEXT[] DEFAULT '{}')
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v_autre UUID; v_porteur BOOLEAN; v_id UUID;
BEGIN
  PERFORM socle.exiger_drapeau(reseau.drapeau_de(p_nature));
  IF NOT org.peut_gerer(p_moi) THEN RAISE EXCEPTION 'Seule la direction peut demander un lien.' USING ERRCODE = 'insufficient_privilege'; END IF;
  SELECT entreprise_id INTO v_autre FROM reseau.codes WHERE code = upper(btrim(p_code));
  IF v_autre IS NULL OR v_autre = p_moi THEN RAISE EXCEPTION 'Ce code ne correspond à aucune organisation. Vérifie-le.' USING ERRCODE = 'no_data_found'; END IF;
  v_porteur := reseau.peut_porter(p_moi, p_nature);
  IF v_porteur = reseau.peut_porter(v_autre, p_nature) THEN RAISE EXCEPTION 'Ce lien n''est pas possible entre ces deux organisations.' USING ERRCODE = 'check_violation'; END IF;
  IF v_porteur AND cardinality(COALESCE(p_portees, '{}')) > 0 THEN RAISE EXCEPTION 'C''est à l''entreprise de choisir ce qu''elle montre.' USING ERRCODE = 'check_violation'; END IF;
  IF p_nature = 'programme' AND NOT EXISTS (SELECT 1 FROM reseau.programmes WHERE id = p_programme AND organisation_id = CASE WHEN v_porteur THEN p_moi ELSE v_autre END) THEN
    IF v_porteur THEN RAISE EXCEPTION 'Choisis le programme.' USING ERRCODE = 'check_violation'; END IF;
    SELECT id INTO p_programme FROM reseau.programmes WHERE organisation_id = v_autre AND statut = 'en_cours' ORDER BY cree_le DESC LIMIT 1;
    IF p_programme IS NULL THEN RAISE EXCEPTION 'Cette organisation n''a pas de programme ouvert.' USING ERRCODE = 'check_violation'; END IF;
  END IF;
  INSERT INTO reseau.liens (organisation_id, entreprise_id, nature, programme_id, portees, demande_par)
  VALUES (CASE WHEN v_porteur THEN p_moi ELSE v_autre END, CASE WHEN v_porteur THEN v_autre ELSE p_moi END, p_nature,
          CASE WHEN p_nature = 'programme' THEN p_programme END, COALESCE(p_portees, '{}'), CASE WHEN v_porteur THEN 'organisation' ELSE 'entreprise' END)
  RETURNING id INTO v_id;
  PERFORM socle.signaler('lien.demande', 'lien', v_id, v_autre, NULL, (SELECT nom FROM org.entreprises WHERE id = p_moi) || ' veut se relier à toi', 'Accepte ou refuse, et choisis ce qui est montré.',
    CASE WHEN v_porteur THEN '/accueil/liens' WHEN p_nature = 'adhesion' THEN '/gestion/cooperative' ELSE '/partenaire/suivis' END);
  RETURN v_id;
END;
$$;

CREATE FUNCTION reseau.repondre_lien(p_lien UUID, p_accepter BOOLEAN, p_portees TEXT[] DEFAULT NULL) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v reseau.liens;
BEGIN
  SELECT * INTO v FROM reseau.liens WHERE id = p_lien FOR UPDATE;
  IF v.id IS NULL OR NOT org.peut_gerer(CASE v.demande_par WHEN 'organisation' THEN v.entreprise_id ELSE v.organisation_id END) THEN
    RAISE EXCEPTION 'Demande introuvable.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF v.statut <> 'demande' THEN RAISE EXCEPTION 'Cette demande a déjà reçu une réponse.' USING ERRCODE = 'check_violation'; END IF;
  PERFORM socle.exiger_drapeau(reseau.drapeau_de(v.nature));
  UPDATE reseau.liens SET statut = CASE WHEN p_accepter THEN 'actif' ELSE 'refuse' END, actif_le = CASE WHEN p_accepter THEN now() END, fin_le = CASE WHEN NOT p_accepter THEN now() END,
    portees = CASE WHEN v.demande_par = 'organisation' THEN COALESCE(p_portees, '{}') ELSE v.portees END WHERE id = p_lien;
  IF p_accepter AND v.nature = 'adhesion' THEN
    INSERT INTO reseau.coop_membres (cooperative_id, nom, lien_id) SELECT v.organisation_id, e.nom, v.id FROM org.entreprises e WHERE e.id = v.entreprise_id ON CONFLICT DO NOTHING;
  END IF;
  PERFORM socle.signaler(CASE WHEN p_accepter THEN 'lien.accepte' ELSE 'lien.refuse' END, 'lien', v.id, CASE v.demande_par WHEN 'organisation' THEN v.organisation_id ELSE v.entreprise_id END, NULL,
    CASE WHEN p_accepter THEN 'Lien accepté' ELSE 'Lien refusé' END, (SELECT nom FROM org.entreprises WHERE id = CASE v.demande_par WHEN 'organisation' THEN v.entreprise_id ELSE v.organisation_id END),
    CASE WHEN v.demande_par = 'entreprise' THEN '/accueil/liens' WHEN v.nature = 'adhesion' THEN '/gestion/cooperative' ELSE '/partenaire/suivis' END);
END;
$$;

CREATE FUNCTION reseau.regler_portees(p_lien UUID, p_portees TEXT[]) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
BEGIN
  UPDATE reseau.liens SET portees = COALESCE(p_portees, '{}') WHERE id = p_lien AND statut = 'actif' AND org.role_effectif(entreprise_id) = 'proprietaire';
  IF NOT FOUND THEN RAISE EXCEPTION 'Seul le propriétaire de l''entreprise choisit ce qu''elle montre.' USING ERRCODE = 'insufficient_privilege'; END IF;
END;
$$;
CREATE FUNCTION reseau.rompre_lien(p_lien UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v reseau.liens;
BEGIN
  UPDATE reseau.liens SET statut = 'termine', fin_le = now(), portees = '{}'
   WHERE id = p_lien AND statut IN ('demande', 'actif') AND (org.peut_gerer(entreprise_id) OR org.peut_gerer(organisation_id)) RETURNING * INTO v;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Lien introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  -- Les apports passés restent dans le registre de la coopérative : c'est sa comptabilité.
  UPDATE reseau.coop_membres SET parti_le = now() WHERE lien_id = p_lien AND parti_le IS NULL;
  PERFORM socle.signaler('lien.rompu', 'lien', v.id, CASE WHEN org.peut_gerer(v.entreprise_id) THEN v.organisation_id ELSE v.entreprise_id END, NULL, 'Un lien a pris fin', 'Plus rien de nouveau n''est partagé.', '/accueil');
END;
$$;

-- Les liens d'une organisation, vus d'un côté ou de l'autre.
CREATE FUNCTION reseau.mes_liens(p_entreprise UUID)
RETURNS TABLE (id UUID, cote TEXT, autre TEXT, ville TEXT, nature TEXT, programme TEXT, portees TEXT[], statut TEXT, a_repondre BOOLEAN, depuis TIMESTAMPTZ, derniere_lecture DATE)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT l.id, CASE WHEN l.organisation_id = p_entreprise THEN 'organisation' ELSE 'entreprise' END, e.nom, e.ville, l.nature, p.nom, l.portees, l.statut,
         l.statut = 'demande' AND (l.demande_par = 'organisation') = (l.entreprise_id = p_entreprise), COALESCE(l.actif_le, l.cree_le), (SELECT max(jour) FROM reseau.lectures x WHERE x.lien_id = l.id)
  FROM reseau.liens l JOIN org.entreprises e ON e.id = CASE WHEN l.organisation_id = p_entreprise THEN l.entreprise_id ELSE l.organisation_id END
  LEFT JOIN reseau.programmes p ON p.id = l.programme_id
  WHERE p_entreprise IN (l.organisation_id, l.entreprise_id) AND l.statut IN ('demande', 'actif') AND org.peut_voir_gestion(p_entreprise)
  ORDER BY (l.statut = 'demande') DESC, e.nom;
$$;

-- Le tableau d'ensemble : pour chaque entreprise reliée, seulement ce qu'elle montre. NULL veut dire « non partagé », jamais « zéro ».
CREATE FUNCTION reseau.tableau(p_organisation UUID, p_nature TEXT, p_programme UUID DEFAULT NULL)
RETURNS TABLE (lien_id UUID, entreprise TEXT, ville TEXT, portees TEXT[], cycles JSONB, recoltes JSONB, ventes NUMERIC, entrees NUMERIC, sorties NUMERIC, retards BIGINT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
#variable_conflict use_column
BEGIN
  IF NOT org.peut_voir_gestion(p_organisation) THEN RAISE EXCEPTION 'Ce tableau est réservé à la direction.' USING ERRCODE = 'insufficient_privilege'; END IF;
  INSERT INTO reseau.lectures (lien_id, user_id, portees)
  SELECT l.id, auth.uid(), l.portees FROM reseau.liens l WHERE l.organisation_id = p_organisation AND l.nature = p_nature AND l.statut = 'actif'
    AND (p_programme IS NULL OR l.programme_id = p_programme) AND cardinality(l.portees) > 0
  ON CONFLICT (lien_id, user_id, jour) DO UPDATE SET portees = EXCLUDED.portees;
  RETURN QUERY
  SELECT l.id, e.nom, e.ville, l.portees,
    CASE WHEN 'production' = ANY (l.portees) THEN COALESCE((SELECT jsonb_agg(jsonb_build_object('nom', a.libelle, 'campagne', c.nom, 'statut', c.statut, 'debut', c.debut, 'fin_prevue', c.fin_prevue, 'taille', c.taille_valeur, 'unite', c.taille_unite) ORDER BY c.fin_prevue)
      FROM exploitation.cycles c JOIN exploitation.activites a ON a.id = c.activite_id WHERE c.entreprise_id = e.id AND c.statut IN ('prevu', 'en_cours')), '[]') END,
    CASE WHEN 'recoltes' = ANY (l.portees) THEN COALESCE((SELECT jsonb_agg(jsonb_build_object('produit', r.nom, 'quantite', r.q, 'unite', r.unite_base)) FROM (
      SELECT p.nom, sum(m.quantite_base) q, m.unite_base FROM ops.mouvements_stock m JOIN ops.operations o ON o.id = m.operation_id JOIN ref.produits p ON p.id = m.produit_id
      WHERE m.entreprise_id = e.id AND o.type_operation = 'recolte' AND o.statut = 'confirmee' AND o.date_operation >= date_trunc('year', current_date) GROUP BY p.nom, m.unite_base) r), '[]') END,
    CASE WHEN 'ventes' = ANY (l.portees) THEN (SELECT COALESCE(sum(o.montant), 0) FROM ops.operations o WHERE o.entreprise_id = e.id AND o.type_operation IN ('vente', 'encaissement') AND o.statut = 'confirmee' AND o.date_operation >= date_trunc('year', current_date)) END,
    CASE WHEN 'finances' = ANY (l.portees) THEN (SELECT COALESCE(sum(o.montant), 0) FROM ops.operations o JOIN ref.types_operation t ON t.code = o.type_operation WHERE o.entreprise_id = e.id AND t.sens_tresorerie = 1 AND o.statut = 'confirmee' AND o.date_operation >= date_trunc('year', current_date)) END,
    CASE WHEN 'finances' = ANY (l.portees) THEN (SELECT COALESCE(sum(o.montant), 0) FROM ops.operations o JOIN ref.types_operation t ON t.code = o.type_operation WHERE o.entreprise_id = e.id AND t.sens_tresorerie = -1 AND o.statut = 'confirmee' AND o.date_operation >= date_trunc('year', current_date)) END,
    CASE WHEN 'retards' = ANY (l.portees) THEN (SELECT count(*) FROM ops.taches t WHERE t.entreprise_id = e.id AND t.etat IN ('a_faire', 'en_cours') AND t.debut + COALESCE(t.duree_jours, 0) < current_date) END
  FROM reseau.liens l JOIN org.entreprises e ON e.id = l.entreprise_id
  WHERE l.organisation_id = p_organisation AND l.nature = p_nature AND l.statut = 'actif' AND (p_programme IS NULL OR l.programme_id = p_programme) ORDER BY e.nom;
END;
$$;

-- ============================================================================
-- 4. LA COOPÉRATIVE : membres (avec ou sans téléphone), collecte pesée, parts, achats groupés
-- ============================================================================
CREATE TABLE reseau.coop_membres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cooperative_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 160),
  telephone TEXT CHECK (telephone IS NULL OR telephone ~ '^\+?[0-9 ]{8,20}$'),
  village TEXT CHECK (village IS NULL OR length(village) <= 120),
  -- Absent : le membre n'a pas de compte Cultiso, la coopérative tient son registre pour lui.
  lien_id UUID UNIQUE REFERENCES reseau.liens(id) ON DELETE SET NULL,
  parti_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cooperative_id, id)
);
CREATE TABLE reseau.coop_ventes (
  id UUID PRIMARY KEY,
  cooperative_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  campagne TEXT NOT NULL,
  -- Ce qui reste à partager, une fois retirés les frais décidés par la coopérative.
  montant_net NUMERIC NOT NULL CHECK (montant_net > 0 AND montant_net = trunc(montant_net)),
  frais NUMERIC NOT NULL DEFAULT 0 CHECK (frais >= 0),
  faite_par UUID DEFAULT auth.uid(),
  faite_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE reseau.coop_apports (
  id UUID PRIMARY KEY,
  cooperative_id UUID NOT NULL,
  membre_id UUID NOT NULL,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  campagne TEXT NOT NULL CHECK (length(btrim(campagne)) BETWEEN 2 AND 60),
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  quantite_base NUMERIC NOT NULL,
  unite_base TEXT NOT NULL,
  qualite TEXT CHECK (qualite IS NULL OR length(qualite) <= 120),
  recu INT NOT NULL,
  lot_id UUID NOT NULL,
  operation_id UUID NOT NULL,
  vente_id UUID REFERENCES reseau.coop_ventes(id) ON DELETE RESTRICT,
  annule_le TIMESTAMPTZ,
  pese_par UUID DEFAULT auth.uid(),
  pese_le DATE NOT NULL DEFAULT current_date,
  UNIQUE (cooperative_id, recu),
  FOREIGN KEY (cooperative_id, membre_id) REFERENCES reseau.coop_membres(cooperative_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_apports_membre ON reseau.coop_apports (membre_id, pese_le DESC);
CREATE TABLE reseau.coop_parts (
  vente_id UUID NOT NULL REFERENCES reseau.coop_ventes(id) ON DELETE CASCADE,
  membre_id UUID NOT NULL REFERENCES reseau.coop_membres(id) ON DELETE CASCADE,
  quantite_base NUMERIC NOT NULL,
  montant NUMERIC NOT NULL CHECK (montant >= 0),
  verse_le DATE,
  PRIMARY KEY (vente_id, membre_id)
);
CREATE TABLE reseau.coop_achats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cooperative_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  titre TEXT NOT NULL CHECK (length(btrim(titre)) BETWEEN 2 AND 160),
  unite TEXT NOT NULL REFERENCES ref.unites(code),
  jusqu_au DATE NOT NULL,
  statut TEXT NOT NULL DEFAULT 'ouvert' CHECK (statut IN ('ouvert', 'commande', 'distribue', 'annule')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cooperative_id, id)
);
CREATE TABLE reseau.coop_besoins (
  achat_id UUID NOT NULL REFERENCES reseau.coop_achats(id) ON DELETE CASCADE,
  membre_id UUID NOT NULL REFERENCES reseau.coop_membres(id) ON DELETE CASCADE,
  quantite NUMERIC NOT NULL CHECK (quantite > 0),
  recu_le DATE,
  PRIMARY KEY (achat_id, membre_id)
);
CREATE FUNCTION reseau.est_ma_fiche(p_membre UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT EXISTS (SELECT 1 FROM reseau.coop_membres m JOIN reseau.liens l ON l.id = m.lien_id WHERE m.id = p_membre AND org.peut_voir_gestion(l.entreprise_id));
$$;

-- Peser l'apport d'un membre : un reçu numéroté, et l'entrée dans le stock de la coopérative, en un geste.
CREATE FUNCTION reseau.peser_apport(p_id UUID, p_cooperative UUID, p_membre UUID, p_produit UUID, p_campagne TEXT, p_quantite NUMERIC, p_unite TEXT, p_qualite TEXT DEFAULT NULL)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau, ops AS $$
DECLARE u ref.unites; v_recu INT; v_lot UUID; v_op UUID; v_nom TEXT; v_camp TEXT := btrim(p_campagne); v_base TEXT;
BEGIN
  PERFORM socle.exiger_drapeau('reseau.cooperative');
  IF NOT marche.a_delegation(p_cooperative, 'stocks') OR NOT org.module_actif(p_cooperative, 'groupement') THEN RAISE EXCEPTION 'Tu ne peux pas peser pour cette coopérative.' USING ERRCODE = 'insufficient_privilege'; END IF;
  -- Un seul numéro de reçu à la fois, même si deux personnes pèsent ensemble.
  PERFORM pg_advisory_xact_lock(hashtextextended('recu:' || p_cooperative, 0));
  SELECT recu INTO v_recu FROM reseau.coop_apports WHERE id = p_id AND cooperative_id = p_cooperative;
  IF v_recu IS NOT NULL THEN RETURN v_recu; END IF;
  SELECT nom INTO v_nom FROM reseau.coop_membres WHERE id = p_membre AND cooperative_id = p_cooperative AND parti_le IS NULL;
  IF v_nom IS NULL THEN RAISE EXCEPTION 'Ce membre n''est pas dans ta coopérative.' USING ERRCODE = 'no_data_found'; END IF;
  SELECT * INTO u FROM ref.unites WHERE code = p_unite;
  IF u.code IS NULL OR COALESCE(p_quantite, 0) <= 0 OR length(v_camp) < 2 THEN RAISE EXCEPTION 'Indique la campagne et la quantité pesée.' USING ERRCODE = 'check_violation'; END IF;
  SELECT unite_base INTO v_base FROM reseau.coop_apports WHERE cooperative_id = p_cooperative AND produit_id = p_produit AND campagne = v_camp AND annule_le IS NULL LIMIT 1;
  IF v_base IS NOT NULL AND v_base <> u.unite_base THEN RAISE EXCEPTION 'Les autres apports de cette campagne sont comptés en %. Pèse dans la même mesure.', v_base USING ERRCODE = 'check_violation'; END IF;
  SELECT lot_id INTO v_lot FROM reseau.coop_apports WHERE cooperative_id = p_cooperative AND produit_id = p_produit AND campagne = v_camp LIMIT 1;
  IF v_lot IS NULL THEN
    v_lot := gen_random_uuid();
    INSERT INTO ops.lots (id, entreprise_id, produit_id, code, origine) VALUES (v_lot, p_cooperative, p_produit, 'COL-' || upper(left(v_lot::TEXT, 6)), 'achat');
  END IF;
  INSERT INTO ops.operations (entreprise_id, type_operation, libelle, source) VALUES (p_cooperative, 'collecte', left('Apport de ' || v_nom, 200), 'formulaire') RETURNING id INTO v_op;
  INSERT INTO ops.quantites (entreprise_id, operation_id, role, grandeur, valeur, unite, produit_id, lot_id) VALUES (p_cooperative, v_op, 'entree', 'quantite', p_quantite, p_unite, p_produit, v_lot);
  SELECT COALESCE(max(recu), 0) + 1 INTO v_recu FROM reseau.coop_apports WHERE cooperative_id = p_cooperative;
  INSERT INTO reseau.coop_apports (id, cooperative_id, membre_id, produit_id, campagne, quantite, unite, quantite_base, unite_base, qualite, recu, lot_id, operation_id)
  VALUES (p_id, p_cooperative, p_membre, p_produit, v_camp, p_quantite, p_unite, p_quantite * u.facteur_base, u.unite_base, NULLIF(btrim(p_qualite), ''), v_recu, v_lot, v_op);
  PERFORM socle.signaler('apport.pese', 'apport', p_id, l.entreprise_id, NULL, 'Apport pesé, reçu n° ' || v_recu, trim(to_char(p_quantite, 'FM999999990.##'), '.') || ' ' || u.libelle, '/accueil/liens')
    FROM reseau.coop_membres m JOIN reseau.liens l ON l.id = m.lien_id WHERE m.id = p_membre;
  RETURN v_recu;
END;
$$;

-- Une erreur de pesée s'annule tant que la part n'est pas calculée. Le reçu reste, barré.
CREATE FUNCTION reseau.annuler_apport(p_apport UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau, ops AS $$
DECLARE a reseau.coop_apports;
BEGIN
  SELECT * INTO a FROM reseau.coop_apports WHERE id = p_apport FOR UPDATE;
  IF a.id IS NULL OR NOT marche.a_delegation(a.cooperative_id, 'stocks') THEN RAISE EXCEPTION 'Apport introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF a.vente_id IS NOT NULL OR a.annule_le IS NOT NULL THEN RAISE EXCEPTION 'Cet apport ne peut plus être annulé.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE reseau.coop_apports SET annule_le = now() WHERE id = p_apport;
  UPDATE ops.operations SET statut = 'annulee' WHERE id = a.operation_id;
END;
$$;

-- Partager l'argent d'une vente selon les apports. Au franc près : la somme des parts est exactement le montant partagé.
CREATE FUNCTION reseau.partager_vente(p_id UUID, p_cooperative UUID, p_produit UUID, p_campagne TEXT, p_montant NUMERIC, p_frais NUMERIC DEFAULT 0)
RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v_total NUMERIC; v_net NUMERIC := trunc(p_montant - COALESCE(p_frais, 0)); v_n INT;
BEGIN
  PERFORM socle.exiger_drapeau('reseau.cooperative');
  IF NOT org.peut_gerer(p_cooperative) THEN RAISE EXCEPTION 'Seule la direction partage l''argent.' USING ERRCODE = 'insufficient_privilege'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('recu:' || p_cooperative, 0));
  IF EXISTS (SELECT 1 FROM reseau.coop_ventes WHERE id = p_id AND cooperative_id = p_cooperative) THEN RETURN (SELECT count(*) FROM reseau.coop_parts WHERE vente_id = p_id); END IF;
  SELECT sum(quantite_base) INTO v_total FROM reseau.coop_apports WHERE cooperative_id = p_cooperative AND produit_id = p_produit AND campagne = btrim(p_campagne) AND vente_id IS NULL AND annule_le IS NULL;
  IF v_total IS NULL THEN RAISE EXCEPTION 'Aucun apport à partager pour cette campagne.' USING ERRCODE = 'no_data_found'; END IF;
  IF COALESCE(p_frais, 0) < 0 OR v_net IS NULL OR v_net <= 0 THEN RAISE EXCEPTION 'Le montant à partager doit rester positif, une fois les frais retirés.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO reseau.coop_ventes (id, cooperative_id, produit_id, campagne, montant_net, frais) VALUES (p_id, p_cooperative, p_produit, btrim(p_campagne), v_net, COALESCE(p_frais, 0));
  INSERT INTO reseau.coop_parts (vente_id, membre_id, quantite_base, montant)
  SELECT p_id, x.membre_id, x.q, trunc(v_net * x.q / v_total) + CASE WHEN x.rang <= v_net - sum(trunc(v_net * x.q / v_total)) OVER () THEN 1 ELSE 0 END
  FROM (SELECT membre_id, sum(quantite_base) q, row_number() OVER (ORDER BY v_net * sum(quantite_base) / v_total - trunc(v_net * sum(quantite_base) / v_total) DESC, membre_id) rang
        FROM reseau.coop_apports WHERE cooperative_id = p_cooperative AND produit_id = p_produit AND campagne = btrim(p_campagne) AND vente_id IS NULL AND annule_le IS NULL GROUP BY membre_id) x;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  UPDATE reseau.coop_apports SET vente_id = p_id WHERE cooperative_id = p_cooperative AND produit_id = p_produit AND campagne = btrim(p_campagne) AND vente_id IS NULL AND annule_le IS NULL;
  RETURN v_n;
END;
$$;
CREATE FUNCTION reseau.noter_versement(p_vente UUID, p_membre UUID) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau, ops AS $$
DECLARE v reseau.coop_ventes; p reseau.coop_parts; m reseau.coop_membres;
BEGIN
  SELECT * INTO v FROM reseau.coop_ventes WHERE id = p_vente;
  IF v.id IS NULL OR NOT org.peut_gerer(v.cooperative_id) THEN RAISE EXCEPTION 'Part introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  UPDATE reseau.coop_parts SET verse_le = current_date WHERE vente_id = p_vente AND membre_id = p_membre AND verse_le IS NULL RETURNING * INTO p;
  IF p.vente_id IS NULL THEN RETURN; END IF;
  SELECT * INTO m FROM reseau.coop_membres WHERE id = p_membre;
  IF p.montant > 0 THEN INSERT INTO ops.operations (entreprise_id, type_operation, libelle, montant, source) VALUES (v.cooperative_id, 'depense', left('Part versée à ' || m.nom, 200), p.montant, 'formulaire'); END IF;
  PERFORM socle.signaler('part.versee', 'membre', p_membre, l.entreprise_id, NULL, 'Ta part est versée', to_char(p.montant, 'FM999G999G990') || ' FCFA notés par ta coopérative. Vérifie que tu les as reçus.', '/accueil/liens') FROM reseau.liens l WHERE l.id = m.lien_id;
END;
$$;

-- ============================================================================
-- 5. LA BANQUE : le dossier vivant, la décision, les échéances
-- ============================================================================
CREATE TABLE reseau.dossiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lien_id UUID NOT NULL REFERENCES reseau.liens(id) ON DELETE CASCADE,
  version_id UUID REFERENCES plan.versions(id) ON DELETE SET NULL,
  objet TEXT NOT NULL CHECK (length(btrim(objet)) BETWEEN 3 AND 200),
  montant_demande NUMERIC NOT NULL CHECK (montant_demande > 0),
  statut TEXT NOT NULL DEFAULT 'envoye' CHECK (statut IN ('envoye', 'a_completer', 'accorde', 'refuse', 'retire', 'solde')),
  montant_accorde NUMERIC CHECK (montant_accorde IS NULL OR montant_accorde > 0),
  reponse TEXT CHECK (reponse IS NULL OR length(reponse) <= 2000),
  envoye_par UUID NOT NULL DEFAULT auth.uid(),
  decide_par UUID,
  decide_le TIMESTAMPTZ,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  maj_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (statut NOT IN ('accorde', 'solde') OR montant_accorde IS NOT NULL)
);
CREATE INDEX idx_dossiers_lien ON reseau.dossiers (lien_id);
CREATE TRIGGER horodater BEFORE UPDATE ON reseau.dossiers FOR EACH ROW EXECUTE FUNCTION socle.horodater();
CREATE TRIGGER auditer AFTER INSERT OR UPDATE ON reseau.dossiers FOR EACH ROW EXECUTE FUNCTION socle.auditer();
CREATE TABLE reseau.echeances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id UUID NOT NULL REFERENCES reseau.dossiers(id) ON DELETE CASCADE,
  prevue_le DATE NOT NULL,
  montant NUMERIC NOT NULL CHECK (montant > 0),
  recue_le DATE,
  UNIQUE (dossier_id, prevue_le)
);
CREATE FUNCTION reseau.voit_dossier(p_dossier UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT EXISTS (SELECT 1 FROM reseau.dossiers d JOIN reseau.liens l ON l.id = d.lien_id
    WHERE d.id = p_dossier AND (org.peut_voir_gestion(l.entreprise_id) OR (l.statut = 'actif' AND org.est_equipe(l.organisation_id))));
$$;
CREATE FUNCTION reseau.envoyer_dossier(p_id UUID, p_lien UUID, p_objet TEXT, p_montant NUMERIC, p_version UUID DEFAULT NULL) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE l reseau.liens;
BEGIN
  PERFORM socle.exiger_drapeau('reseau.partenaires');
  SELECT * INTO l FROM reseau.liens WHERE id = p_lien AND nature = 'financement' AND statut = 'actif';
  IF l.id IS NULL OR org.role_effectif(l.entreprise_id) IS DISTINCT FROM 'proprietaire' THEN RAISE EXCEPTION 'Seul le propriétaire envoie un dossier de financement.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_version IS NOT NULL AND NOT EXISTS (SELECT 1 FROM plan.versions WHERE id = p_version AND entreprise_id = l.entreprise_id) THEN RAISE EXCEPTION 'Ce projet n''est pas à cette entreprise.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO reseau.dossiers (id, lien_id, version_id, objet, montant_demande) VALUES (p_id, p_lien, p_version, btrim(p_objet), p_montant) ON CONFLICT (id) DO NOTHING;
  IF FOUND THEN PERFORM socle.signaler('dossier.envoye', 'dossier', p_id, l.organisation_id, NULL, 'Nouveau dossier', btrim(p_objet), '/partenaire/dossiers'); END IF;
  RETURN p_id;
END;
$$;
CREATE FUNCTION reseau.repondre_dossier(p_dossier UUID, p_statut TEXT, p_reponse TEXT DEFAULT NULL, p_montant NUMERIC DEFAULT NULL) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE d reseau.dossiers; l reseau.liens; v_banque BOOLEAN;
BEGIN
  SELECT * INTO d FROM reseau.dossiers WHERE id = p_dossier FOR UPDATE;
  SELECT * INTO l FROM reseau.liens WHERE id = d.lien_id;
  v_banque := l.statut = 'actif' AND org.peut_gerer(l.organisation_id);
  IF d.id IS NULL OR NOT (v_banque OR org.role_effectif(l.entreprise_id) IS NOT DISTINCT FROM 'proprietaire') THEN RAISE EXCEPTION 'Dossier introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_statut IN ('accorde', 'refuse', 'a_completer') THEN
    IF NOT v_banque THEN RAISE EXCEPTION 'C''est à la banque de répondre.' USING ERRCODE = 'insufficient_privilege'; END IF;
    IF org.est_membre(l.entreprise_id) THEN RAISE EXCEPTION 'Tu fais partie de cette entreprise : un collègue doit décider.' USING ERRCODE = 'insufficient_privilege'; END IF;
    IF d.statut NOT IN ('envoye', 'a_completer') THEN RAISE EXCEPTION 'Ce dossier est déjà décidé.' USING ERRCODE = 'check_violation'; END IF;
    IF p_statut <> 'accorde' AND length(btrim(COALESCE(p_reponse, ''))) < 3 THEN RAISE EXCEPTION 'Explique ta réponse en une phrase.' USING ERRCODE = 'check_violation'; END IF;
  ELSIF p_statut = 'solde' THEN
    IF NOT v_banque OR d.statut <> 'accorde' THEN RAISE EXCEPTION 'Ce prêt ne peut pas être soldé.' USING ERRCODE = 'check_violation'; END IF;
  ELSIF p_statut IN ('envoye', 'retire') THEN
    IF org.role_effectif(l.entreprise_id) IS DISTINCT FROM 'proprietaire' OR d.statut NOT IN ('envoye', 'a_completer') THEN RAISE EXCEPTION 'Ce dossier ne peut plus changer.' USING ERRCODE = 'check_violation'; END IF;
  ELSE RAISE EXCEPTION 'Réponse inconnue.' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE reseau.dossiers SET statut = p_statut, reponse = COALESCE(NULLIF(btrim(p_reponse), ''), reponse),
    montant_accorde = CASE WHEN p_statut = 'accorde' THEN COALESCE(p_montant, montant_demande) ELSE montant_accorde END,
    decide_par = CASE WHEN p_statut IN ('accorde', 'refuse') THEN auth.uid() ELSE decide_par END, decide_le = CASE WHEN p_statut IN ('accorde', 'refuse') THEN now() ELSE decide_le END WHERE id = p_dossier;
  PERFORM socle.signaler('dossier.' || p_statut, 'dossier', p_dossier, CASE WHEN v_banque THEN l.entreprise_id ELSE l.organisation_id END, NULL,
    CASE p_statut WHEN 'accorde' THEN 'Ton financement est accordé' WHEN 'refuse' THEN 'Ton dossier est refusé' WHEN 'a_completer' THEN 'Ton dossier est à compléter' WHEN 'retire' THEN 'Dossier retiré' WHEN 'solde' THEN 'Prêt soldé' ELSE 'Dossier complété' END,
    COALESCE(NULLIF(btrim(p_reponse), ''), d.objet), CASE WHEN v_banque THEN '/accueil/liens' ELSE '/partenaire/dossiers' END);
END;
$$;
CREATE FUNCTION reseau.poser_echeances(p_dossier UUID, p_echeances JSONB) RETURNS INT LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE v_n INT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM reseau.dossiers d JOIN reseau.liens l ON l.id = d.lien_id WHERE d.id = p_dossier AND d.statut = 'accorde' AND l.statut = 'actif' AND org.peut_gerer(l.organisation_id) AND NOT org.est_membre(l.entreprise_id)) THEN
    RAISE EXCEPTION 'Les échéances se posent sur un prêt accordé, par la banque.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF EXISTS (SELECT 1 FROM reseau.echeances WHERE dossier_id = p_dossier AND recue_le IS NOT NULL) THEN RAISE EXCEPTION 'Une échéance est déjà payée : le calendrier ne change plus.' USING ERRCODE = 'check_violation'; END IF;
  DELETE FROM reseau.echeances WHERE dossier_id = p_dossier;
  INSERT INTO reseau.echeances (dossier_id, prevue_le, montant) SELECT p_dossier, (x ->> 'date')::DATE, (x ->> 'montant')::NUMERIC FROM jsonb_array_elements(p_echeances) x;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;
CREATE FUNCTION reseau.noter_echeance(p_echeance UUID, p_date DATE DEFAULT current_date) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
BEGIN
  UPDATE reseau.echeances e SET recue_le = p_date FROM reseau.dossiers d JOIN reseau.liens l ON l.id = d.lien_id
   WHERE e.id = p_echeance AND d.id = e.dossier_id AND e.recue_le IS NULL AND p_date <= current_date AND org.peut_gerer(l.organisation_id) AND NOT org.est_membre(l.entreprise_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Échéance introuvable ou déjà notée.' USING ERRCODE = 'insufficient_privilege'; END IF;
END;
$$;
-- Le dossier tel que la banque le lit : le projet joint et, si l'entreprise les montre, ses chiffres réels.
CREATE FUNCTION reseau.lire_dossiers(p_entreprise UUID)
RETURNS TABLE (id UUID, lien_id UUID, cote TEXT, autre TEXT, ville TEXT, objet TEXT, montant_demande NUMERIC, montant_accorde NUMERIC, statut TEXT, reponse TEXT, cree_le TIMESTAMPTZ,
               projet TEXT, resultats JSONB, financement JSONB, echeances JSONB, en_retard BOOLEAN, conflit BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT d.id, l.id, CASE WHEN l.organisation_id = p_entreprise THEN 'organisation' ELSE 'entreprise' END, e.nom, e.ville, d.objet, d.montant_demande, d.montant_accorde, d.statut, d.reponse, d.cree_le,
    COALESCE(v.libelle, p.titre), v.resultats, v.financement,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'date', x.prevue_le, 'montant', x.montant, 'recue_le', x.recue_le) ORDER BY x.prevue_le) FROM reseau.echeances x WHERE x.dossier_id = d.id), '[]'),
    EXISTS (SELECT 1 FROM reseau.echeances x WHERE x.dossier_id = d.id AND x.recue_le IS NULL AND x.prevue_le < current_date),
    l.organisation_id = p_entreprise AND org.est_membre(l.entreprise_id)
  FROM reseau.dossiers d JOIN reseau.liens l ON l.id = d.lien_id
  JOIN org.entreprises e ON e.id = CASE WHEN l.organisation_id = p_entreprise THEN l.entreprise_id ELSE l.organisation_id END
  LEFT JOIN plan.versions v ON v.id = d.version_id LEFT JOIN plan.projets p ON p.id = v.projet_id
  WHERE p_entreprise IN (l.organisation_id, l.entreprise_id) AND (l.statut = 'actif' OR l.entreprise_id = p_entreprise)
    AND (org.peut_voir_gestion(p_entreprise) OR (l.organisation_id = p_entreprise AND org.est_equipe(p_entreprise))) ORDER BY d.cree_le DESC;
$$;

-- ============================================================================
-- 6. LE PROGRAMME : des indicateurs qui disent d'où ils viennent
-- ============================================================================
CREATE TABLE reseau.indicateurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_id UUID NOT NULL REFERENCES reseau.programmes(id) ON DELETE CASCADE,
  libelle TEXT NOT NULL CHECK (length(btrim(libelle)) BETWEEN 2 AND 160),
  unite TEXT CHECK (unite IS NULL OR length(unite) <= 40),
  cible NUMERIC CHECK (cible IS NULL OR cible >= 0),
  -- « saisie » : relevé à la main ; sinon calculé sur ce que les bénéficiaires ont accepté de montrer.
  calcul TEXT NOT NULL DEFAULT 'saisie' CHECK (calcul IN ('saisie', 'beneficiaires', 'recolte_kg', 'ventes_fcfa', 'cycles_en_cours')),
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE reseau.releves_indicateur (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  indicateur_id UUID NOT NULL REFERENCES reseau.indicateurs(id) ON DELETE CASCADE,
  releve_le DATE NOT NULL DEFAULT current_date CHECK (releve_le <= current_date),
  valeur NUMERIC NOT NULL,
  origine TEXT NOT NULL CHECK (origine IN ('declare', 'constate', 'estime')),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  saisi_par UUID DEFAULT auth.uid(),
  UNIQUE (indicateur_id, releve_le)
);
CREATE FUNCTION reseau.voit_programme(p_programme UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT EXISTS (SELECT 1 FROM reseau.programmes p WHERE p.id = p_programme AND org.est_equipe(p.organisation_id));
$$;
CREATE FUNCTION reseau.gere_programme(p_programme UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT EXISTS (SELECT 1 FROM reseau.programmes p WHERE p.id = p_programme AND org.peut_gerer(p.organisation_id));
$$;
CREATE FUNCTION reseau.lire_indicateurs(p_programme UUID)
RETURNS TABLE (id UUID, libelle TEXT, unite TEXT, cible NUMERIC, calcul TEXT, valeur NUMERIC, origine TEXT, au DATE, partagent BIGINT, beneficiaires BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  WITH l AS (SELECT * FROM reseau.liens WHERE programme_id = p_programme AND statut = 'actif'),
  besoin AS (SELECT i.*, CASE i.calcul WHEN 'recolte_kg' THEN 'recoltes' WHEN 'ventes_fcfa' THEN 'ventes' WHEN 'cycles_en_cours' THEN 'production' END portee FROM reseau.indicateurs i WHERE i.programme_id = p_programme)
  SELECT b.id, b.libelle, b.unite, b.cible, b.calcul,
    CASE b.calcul WHEN 'saisie' THEN r.valeur WHEN 'beneficiaires' THEN (SELECT count(*) FROM l)
      WHEN 'recolte_kg' THEN (SELECT COALESCE(sum(m.quantite_base), 0) FROM l JOIN ops.mouvements_stock m ON m.entreprise_id = l.entreprise_id JOIN ops.operations o ON o.id = m.operation_id
        WHERE 'recoltes' = ANY (l.portees) AND o.type_operation = 'recolte' AND o.statut = 'confirmee' AND m.unite_base = 'kg' AND o.date_operation >= l.actif_le::DATE)
      WHEN 'ventes_fcfa' THEN (SELECT COALESCE(sum(o.montant), 0) FROM l JOIN ops.operations o ON o.entreprise_id = l.entreprise_id
        WHERE 'ventes' = ANY (l.portees) AND o.type_operation IN ('vente', 'encaissement') AND o.statut = 'confirmee' AND o.date_operation >= l.actif_le::DATE)
      ELSE (SELECT count(*) FROM l JOIN exploitation.cycles c ON c.entreprise_id = l.entreprise_id WHERE 'production' = ANY (l.portees) AND c.statut = 'en_cours') END,
    CASE WHEN b.calcul = 'saisie' THEN r.origine ELSE 'calcule' END, CASE WHEN b.calcul = 'saisie' THEN r.releve_le ELSE current_date END,
    (SELECT count(*) FROM l WHERE b.portee IS NULL OR b.portee = ANY (l.portees)), (SELECT count(*) FROM l)
  FROM besoin b LEFT JOIN LATERAL (SELECT * FROM reseau.releves_indicateur x WHERE x.indicateur_id = b.id ORDER BY x.releve_le DESC LIMIT 1) r ON true
  WHERE reseau.voit_programme(p_programme) ORDER BY b.cree_le;
$$;

-- ============================================================================
-- 7. LA CONSERVATION : places, réservations, récépissés, relevés
-- ============================================================================
CREATE TABLE reseau.chambres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  nom TEXT NOT NULL CHECK (length(btrim(nom)) BETWEEN 2 AND 120),
  genre TEXT NOT NULL CHECK (genre IN ('chambre_froide', 'magasin', 'sechoir')),
  capacite_kg NUMERIC NOT NULL CHECK (capacite_kg > 0),
  temperature_min NUMERIC,
  temperature_max NUMERIC,
  prix_kg_jour NUMERIC CHECK (prix_kg_jour IS NULL OR prix_kg_jour >= 0),
  ouverte BOOLEAN NOT NULL DEFAULT true,
  ville TEXT,
  CHECK (temperature_max IS NULL OR temperature_min IS NULL OR temperature_max >= temperature_min)
);
CREATE TABLE reseau.reservations (
  id UUID PRIMARY KEY,
  chambre_id UUID NOT NULL REFERENCES reseau.chambres(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES org.entreprises(id) ON DELETE CASCADE,
  produit_id UUID NOT NULL REFERENCES ref.produits(id),
  quantite_kg NUMERIC NOT NULL CHECK (quantite_kg > 0),
  debut DATE NOT NULL,
  fin DATE NOT NULL,
  statut TEXT NOT NULL DEFAULT 'demandee' CHECK (statut IN ('demandee', 'confirmee', 'entree', 'sortie', 'refusee', 'annulee')),
  -- Le poids réellement pesé, à l'entrée puis à la sortie.
  entre_kg NUMERIC CHECK (entre_kg IS NULL OR entre_kg > 0),
  sorti_kg NUMERIC CHECK (sorti_kg IS NULL OR sorti_kg >= 0),
  recepisse TEXT UNIQUE,
  entre_le DATE,
  sorti_le DATE,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin >= debut AND fin - debut <= 366)
);
CREATE INDEX idx_reservations_chambre ON reseau.reservations (chambre_id, debut);
CREATE TABLE reseau.releves_chambre (
  id BIGSERIAL PRIMARY KEY,
  chambre_id UUID NOT NULL REFERENCES reseau.chambres(id) ON DELETE CASCADE,
  temperature NUMERIC,
  humidite NUMERIC CHECK (humidite IS NULL OR humidite BETWEEN 0 AND 100),
  releve_le TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (temperature IS NOT NULL OR humidite IS NOT NULL)
);
CREATE FUNCTION reseau.tient_chambre(p_chambre UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT EXISTS (SELECT 1 FROM reseau.chambres WHERE id = p_chambre AND org.est_equipe(organisation_id));
$$;
-- La place libre le jour le plus chargé de la période.
CREATE FUNCTION reseau.place_libre(p_chambre UUID, p_debut DATE, p_fin DATE, p_sauf UUID DEFAULT NULL) RETURNS NUMERIC LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT c.capacite_kg - COALESCE((SELECT max(q) FROM (SELECT sum(COALESCE(r.entre_kg, r.quantite_kg)) q FROM generate_series(p_debut, LEAST(p_fin, p_debut + 366), interval '1 day') j
    JOIN reseau.reservations r ON r.chambre_id = p_chambre AND r.id IS DISTINCT FROM p_sauf
      AND ((r.statut = 'confirmee' AND j::DATE BETWEEN r.debut AND r.fin) OR (r.statut = 'entree' AND j::DATE BETWEEN r.entre_le AND GREATEST(r.fin, current_date))) GROUP BY j) x), 0)
  FROM reseau.chambres c WHERE c.id = p_chambre;
$$;
CREATE FUNCTION reseau.reserver(p_id UUID, p_chambre UUID, p_client UUID, p_produit UUID, p_kg NUMERIC, p_debut DATE, p_fin DATE) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
BEGIN
  PERFORM socle.exiger_drapeau('reseau.conservation');
  IF NOT marche.a_delegation(p_client, 'stocks') THEN RAISE EXCEPTION 'Tu ne peux pas réserver pour cette entreprise.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF EXISTS (SELECT 1 FROM reseau.reservations WHERE id = p_id) THEN RETURN; END IF;
  IF p_debut < current_date OR NOT EXISTS (SELECT 1 FROM reseau.chambres WHERE id = p_chambre AND ouverte) THEN RAISE EXCEPTION 'Choisis un lieu ouvert et une date à venir.' USING ERRCODE = 'check_violation'; END IF;
  IF p_kg > reseau.place_libre(p_chambre, p_debut, p_fin) THEN RAISE EXCEPTION 'Il n''y a plus assez de place à ces dates.' USING ERRCODE = 'check_violation'; END IF;
  INSERT INTO reseau.reservations (id, chambre_id, client_id, produit_id, quantite_kg, debut, fin) VALUES (p_id, p_chambre, p_client, p_produit, p_kg, p_debut, p_fin);
  PERFORM socle.signaler('reservation.demandee', 'reservation', p_id, c.organisation_id, NULL, 'Demande de place', c.nom, '/gestion/conservation') FROM reseau.chambres c WHERE c.id = p_chambre;
END;
$$;
CREATE FUNCTION reseau.avancer_reservation(p_reservation UUID, p_statut TEXT, p_kg NUMERIC DEFAULT NULL) RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = reseau AS $$
DECLARE r reseau.reservations; c reseau.chambres; v_tenant BOOLEAN; v_recu TEXT;
BEGIN
  SELECT * INTO c FROM reseau.chambres WHERE id = (SELECT chambre_id FROM reseau.reservations WHERE id = p_reservation) FOR UPDATE;
  SELECT * INTO r FROM reseau.reservations WHERE id = p_reservation FOR UPDATE;
  v_tenant := marche.a_delegation(c.organisation_id, 'stocks');
  IF r.id IS NULL OR NOT (v_tenant OR marche.a_delegation(r.client_id, 'stocks')) THEN RAISE EXCEPTION 'Réservation introuvable.' USING ERRCODE = 'insufficient_privilege'; END IF;
  IF p_statut = 'annulee' THEN
    IF r.statut NOT IN ('demandee', 'confirmee') THEN RAISE EXCEPTION 'La marchandise est déjà entrée.' USING ERRCODE = 'check_violation'; END IF;
  ELSIF NOT v_tenant OR NOT ((r.statut = 'demandee' AND p_statut IN ('confirmee', 'refusee')) OR (r.statut = 'confirmee' AND p_statut = 'entree') OR (r.statut = 'entree' AND p_statut = 'sortie')) THEN
    RAISE EXCEPTION 'Cette étape n''est pas possible maintenant.' USING ERRCODE = 'check_violation';
  END IF;
  IF p_statut = 'confirmee' AND r.quantite_kg > reseau.place_libre(c.id, r.debut, r.fin, r.id) THEN RAISE EXCEPTION 'Il n''y a plus assez de place à ces dates.' USING ERRCODE = 'check_violation'; END IF;
  IF p_statut = 'entree' THEN
    IF COALESCE(p_kg, 0) <= 0 THEN RAISE EXCEPTION 'Pèse la marchandise à l''entrée.' USING ERRCODE = 'check_violation'; END IF;
    IF p_kg > reseau.place_libre(c.id, current_date, GREATEST(r.fin, current_date), r.id) THEN RAISE EXCEPTION 'Il n''y a pas assez de place pour ce poids.' USING ERRCODE = 'check_violation'; END IF;
  END IF;
  IF p_statut = 'sortie' AND (p_kg IS NULL OR p_kg < 0 OR p_kg > r.entre_kg) THEN RAISE EXCEPTION 'Le poids sorti ne peut pas dépasser le poids entré.' USING ERRCODE = 'check_violation'; END IF;
  UPDATE reseau.reservations SET statut = p_statut, entre_kg = CASE WHEN p_statut = 'entree' THEN p_kg ELSE entre_kg END, entre_le = CASE WHEN p_statut = 'entree' THEN current_date ELSE entre_le END,
    sorti_kg = CASE WHEN p_statut = 'sortie' THEN p_kg END, sorti_le = CASE WHEN p_statut = 'sortie' THEN current_date END,
    recepisse = CASE WHEN p_statut = 'entree' THEN 'REC-' || to_char(current_date, 'YYMMDD') || '-' || upper(left(replace(gen_random_uuid()::TEXT, '-', ''), 6)) ELSE recepisse END
  WHERE id = p_reservation RETURNING recepisse INTO v_recu;
  PERFORM socle.signaler('reservation.' || p_statut, 'reservation', r.id, CASE WHEN v_tenant THEN r.client_id ELSE c.organisation_id END, NULL,
    CASE p_statut WHEN 'confirmee' THEN 'Place confirmée' WHEN 'refusee' THEN 'Place refusée' WHEN 'entree' THEN 'Marchandise entrée, reçu ' || v_recu WHEN 'sortie' THEN 'Marchandise sortie' ELSE 'Réservation annulée' END, c.nom, '/gestion/conservation');
  RETURN v_recu;
END;
$$;
CREATE FUNCTION reseau.lire_reservations(p_entreprise UUID)
RETURNS TABLE (id UUID, cote TEXT, chambre_id UUID, chambre TEXT, autre TEXT, produit TEXT, quantite_kg NUMERIC, entre_kg NUMERIC, sorti_kg NUMERIC, debut DATE, fin DATE, statut TEXT, recepisse TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT r.id, CASE WHEN c.organisation_id = p_entreprise THEN 'tenant' ELSE 'client' END, c.id, c.nom, e.nom, p.nom, r.quantite_kg, r.entre_kg, r.sorti_kg, r.debut, r.fin, r.statut, r.recepisse
  FROM reseau.reservations r JOIN reseau.chambres c ON c.id = r.chambre_id JOIN ref.produits p ON p.id = r.produit_id
  JOIN org.entreprises e ON e.id = CASE WHEN c.organisation_id = p_entreprise THEN r.client_id ELSE c.organisation_id END
  WHERE p_entreprise IN (c.organisation_id, r.client_id) AND org.est_equipe(p_entreprise) ORDER BY r.debut DESC LIMIT 200;
$$;

-- ============================================================================
-- 8. LES PRÉVISIONS DE ZONE : anonymes, et muettes sous cinq fermes
-- ============================================================================
CREATE FUNCTION reseau.recoltes_a_venir()
RETURNS TABLE (region TEXT, activite TEXT, mois DATE, fermes BIGINT) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = reseau AS $$
  SELECT e.region, lower(btrim(a.libelle)), date_trunc('month', c.fin_prevue)::DATE, count(DISTINCT e.id)
  FROM exploitation.cycles c JOIN exploitation.activites a ON a.id = c.activite_id JOIN org.entreprises e ON e.id = c.entreprise_id
  WHERE auth.uid() IS NOT NULL AND e.statut = 'active' AND e.region IS NOT NULL AND c.statut IN ('prevu', 'en_cours') AND c.fin_prevue BETWEEN current_date AND current_date + 183
  GROUP BY 1, 2, 3 HAVING count(DISTINCT e.id) >= GREATEST(5, (SELECT valeur::TEXT::INT FROM socle.parametres WHERE cle = 'prevision_fermes_min')) ORDER BY 3, 4 DESC;
$$;

-- ============================================================================
-- 9. QUI LIT QUOI
-- ============================================================================
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('org.modules_entreprise', 'org.est_membre(entreprise_id)'),
    ('reseau.codes', 'false'),
    ('reseau.liens', 'org.peut_voir_gestion(organisation_id) OR org.peut_voir_gestion(entreprise_id)'),
    ('reseau.lectures', 'EXISTS (SELECT 1 FROM reseau.liens l WHERE l.id = lien_id AND org.peut_voir_gestion(l.entreprise_id))'),
    ('reseau.programmes', 'org.est_equipe(organisation_id)'),
    ('reseau.coop_membres', 'org.est_equipe(cooperative_id) OR reseau.est_ma_fiche(id)'),
    ('reseau.coop_ventes', 'org.est_equipe(cooperative_id)'),
    ('reseau.coop_apports', 'org.est_equipe(cooperative_id) OR reseau.est_ma_fiche(membre_id)'),
    ('reseau.coop_parts', 'reseau.est_ma_fiche(membre_id) OR EXISTS (SELECT 1 FROM reseau.coop_ventes v WHERE v.id = vente_id AND org.peut_voir_gestion(v.cooperative_id))'),
    ('reseau.coop_achats', 'org.est_equipe(cooperative_id)'),
    ('reseau.coop_besoins', 'reseau.est_ma_fiche(membre_id) OR EXISTS (SELECT 1 FROM reseau.coop_achats a WHERE a.id = achat_id AND org.est_equipe(a.cooperative_id))'),
    ('reseau.dossiers', 'reseau.voit_dossier(id)'),
    ('reseau.echeances', 'reseau.voit_dossier(dossier_id)'),
    ('reseau.indicateurs', 'reseau.voit_programme(programme_id)'),
    ('reseau.releves_indicateur', 'EXISTS (SELECT 1 FROM reseau.indicateurs i WHERE i.id = indicateur_id AND reseau.voit_programme(i.programme_id))'),
    ('reseau.chambres', 'socle.drapeau_actif(''reseau.conservation'') AND (ouverte OR org.est_equipe(organisation_id))'),
    ('reseau.reservations', 'org.est_equipe(client_id) OR reseau.tient_chambre(chambre_id)'),
    ('reseau.releves_chambre', 'reseau.tient_chambre(chambre_id)')) x(t, regle) LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', r.t);
    EXECUTE format('CREATE POLICY lecture ON %s FOR SELECT TO authenticated USING (%s)', r.t, r.regle);
    EXECUTE format('REVOKE ALL ON %s FROM anon, authenticated', r.t);
    EXECUTE format('GRANT SELECT ON %s TO authenticated', r.t);
    EXECUTE format('GRANT ALL ON %s TO service_role', r.t);
  END LOOP;
END $$;
REVOKE ALL ON reseau.candidatures FROM anon, authenticated;
GRANT SELECT, INSERT ON reseau.candidatures TO authenticated;
GRANT ALL ON reseau.candidatures TO service_role;

-- Les saisies simples passent par les règles de ligne ; les autres passent par les fonctions ci-dessus.
CREATE POLICY gestion ON reseau.programmes FOR ALL TO authenticated USING (org.peut_gerer(organisation_id) AND reseau.peut_porter(organisation_id, 'programme'))
  WITH CHECK (org.peut_gerer(organisation_id) AND reseau.peut_porter(organisation_id, 'programme'));
CREATE POLICY gestion ON reseau.indicateurs FOR ALL TO authenticated USING (reseau.gere_programme(programme_id)) WITH CHECK (reseau.gere_programme(programme_id));
CREATE POLICY saisie ON reseau.releves_indicateur FOR INSERT TO authenticated
  WITH CHECK (saisi_par = auth.uid() AND EXISTS (SELECT 1 FROM reseau.indicateurs i WHERE i.id = indicateur_id AND i.calcul = 'saisie' AND reseau.voit_programme(i.programme_id)));
CREATE POLICY ajout ON reseau.coop_membres FOR INSERT TO authenticated WITH CHECK (org.peut_gerer(cooperative_id) AND org.module_actif(cooperative_id, 'groupement') AND lien_id IS NULL);
CREATE POLICY correction ON reseau.coop_membres FOR UPDATE TO authenticated USING (org.peut_gerer(cooperative_id)) WITH CHECK (org.peut_gerer(cooperative_id));
CREATE POLICY gestion ON reseau.coop_achats FOR ALL TO authenticated USING (org.peut_gerer(cooperative_id)) WITH CHECK (org.peut_gerer(cooperative_id) AND org.module_actif(cooperative_id, 'groupement'));
CREATE POLICY gestion ON reseau.coop_besoins FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM reseau.coop_achats a WHERE a.id = achat_id AND org.peut_gerer(a.cooperative_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM reseau.coop_achats a JOIN reseau.coop_membres m ON m.cooperative_id = a.cooperative_id WHERE a.id = achat_id AND m.id = membre_id AND a.statut = 'ouvert' AND org.peut_gerer(a.cooperative_id)));
CREATE POLICY gestion ON reseau.chambres FOR ALL TO authenticated USING (org.peut_gerer(organisation_id)) WITH CHECK (org.peut_gerer(organisation_id) AND org.module_actif(organisation_id, 'conservation'));
CREATE POLICY saisie ON reseau.releves_chambre FOR INSERT TO authenticated WITH CHECK (reseau.tient_chambre(chambre_id));
GRANT INSERT, UPDATE ON reseau.programmes, reseau.chambres TO authenticated;
GRANT INSERT, UPDATE, DELETE ON reseau.indicateurs, reseau.coop_achats, reseau.coop_besoins TO authenticated;
GRANT INSERT ON reseau.releves_indicateur, reseau.releves_chambre, reseau.coop_membres TO authenticated;
GRANT UPDATE (nom, telephone, village, parti_le) ON reseau.coop_membres TO authenticated;
GRANT USAGE ON SEQUENCE reseau.releves_chambre_id_seq TO authenticated, service_role;

DO $$
DECLARE f REGPROCEDURE;
BEGIN
  FOR f IN SELECT p.oid::REGPROCEDURE FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'reseau' OR (n.nspname, p.proname) IN (('org', 'module_actif'), ('org', 'regler_module'), ('org', 'ouvrir_entreprise'), ('org', 'quitter'), ('org', 'transmettre'), ('org', 'mes_suivis'), ('ops', 'consommer')) LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION socle.exiger_drapeau(TEXT), socle.signaler(TEXT, TEXT, UUID, UUID, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
