-- Accès à Cultisia : le super admin n'est jamais bloqué, et toute consommation est mesurée.
-- S'applique seule : elle ne dépend que de 0012_compte.sql et de 20261223100000_site_equipe.sql.
-- Pourquoi : les 20 000 jetons offerts partent en une ou deux questions, parce que chaque passage renvoie au modèle les
-- consignes et la description des outils. Pour choisir une bonne dotation, il faut d'abord connaître la dépense réelle.
-- Aucune adresse n'est écrite ici : l'accès suit le rôle « super_admin » de site.equipe.

-- 1. La mesure : une ligne par réponse de Cultisia, pour tout le monde. Elle ne sert pas à faire payer.
CREATE TABLE compte.usages_ia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  entreprise_id UUID REFERENCES org.entreprises(id) ON DELETE SET NULL,
  jetons INTEGER NOT NULL CHECK (jetons > 0),
  motif TEXT NOT NULL,
  illimite BOOLEAN NOT NULL,
  cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_usages_ia_user ON compte.usages_ia (user_id, cree_le DESC);
CREATE INDEX idx_usages_ia_entreprise ON compte.usages_ia (entreprise_id);
CREATE INDEX idx_usages_ia_date ON compte.usages_ia (cree_le DESC);
ALTER TABLE compte.usages_ia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Chacun lit sa propre consommation" ON compte.usages_ia FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
REVOKE ALL ON compte.usages_ia FROM anon, authenticated;
GRANT SELECT ON compte.usages_ia TO authenticated;
GRANT ALL ON compte.usages_ia TO service_role;

-- 2. Qui a l'accès sans limite
CREATE FUNCTION compte.est_illimite(p_user UUID) RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM site.equipe WHERE user_id = p_user AND role = 'super_admin');
$$;
REVOKE ALL ON FUNCTION compte.est_illimite(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION compte.est_illimite(UUID) TO service_role;

-- 3. Le solde vu par le serveur : 2 147 483 647 veut dire « sans limite » (SOLDE_ILLIMITE dans src/cultisia/credits.ts).
--    Le site déjà en ligne refuse seulement un solde nul ou négatif : il laisse donc passer sans nouvelle mise en ligne.
CREATE OR REPLACE FUNCTION compte.solde(p_user UUID, p_entreprise UUID DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_entreprise UUID;
  v_solde INTEGER;
BEGIN
  IF compte.est_illimite(p_user) THEN
    RETURN 2147483647;
  END IF;
  v_entreprise := compte.entreprise_payeuse(p_user, p_entreprise);
  IF v_entreprise IS NULL THEN
    -- Repli : solde personnel d'avant ; absent = 20 000 jetons offerts, jamais débités.
    SELECT COALESCE((raw_app_meta_data->>'tokens_balance')::INTEGER, 20000) INTO v_solde FROM auth.users WHERE id = p_user;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Utilisateur introuvable : %', p_user;
    END IF;
    RETURN v_solde;
  END IF;
  SELECT solde INTO v_solde FROM compte.portefeuilles WHERE entreprise_id = v_entreprise;
  RETURN COALESCE(v_solde, 0);
END;
$$;

-- 4. Le débit : la consommation est toujours notée ; le portefeuille ne baisse que pour les comptes limités.
CREATE OR REPLACE FUNCTION compte.debiter(
  p_user UUID, p_montant INTEGER, p_entreprise UUID DEFAULT NULL, p_motif TEXT DEFAULT 'conversation', p_reference TEXT DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, org, exploitation, compte
AS $$
DECLARE
  v_entreprise UUID;
  v_illimite BOOLEAN := compte.est_illimite(p_user);
BEGIN
  IF p_montant IS NULL OR p_montant < 0 THEN
    RAISE EXCEPTION 'Montant de débit invalide : %', p_montant;
  END IF;
  v_entreprise := compte.entreprise_payeuse(p_user, p_entreprise);
  IF p_montant > 0 THEN
    INSERT INTO compte.usages_ia (user_id, entreprise_id, jetons, motif, illimite)
    VALUES (p_user, v_entreprise, p_montant, p_motif, v_illimite);
  END IF;
  IF v_illimite THEN
    RETURN 2147483647;
  END IF;
  IF v_entreprise IS NULL THEN
    RETURN compte.debiter_personnel(p_user, p_montant);
  END IF;
  RETURN compte.appliquer(v_entreprise, -p_montant, p_motif, p_reference, p_user);
END;
$$;

-- 5. Ce que l'application affiche à la personne connectée : a-t-elle l'accès sans limite, et combien a-t-elle consommé ce mois ?
CREATE FUNCTION compte.mon_acces_ia() RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'illimite', compte.est_illimite(auth.uid()),
    'jetons_ce_mois', COALESCE((SELECT sum(u.jetons) FROM compte.usages_ia u
      WHERE u.user_id = auth.uid() AND u.cree_le >= date_trunc('month', now())), 0),
    'reponses_ce_mois', (SELECT count(*) FROM compte.usages_ia u
      WHERE u.user_id = auth.uid() AND u.cree_le >= date_trunc('month', now())));
$$;
REVOKE ALL ON FUNCTION compte.mon_acces_ia() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION compte.mon_acces_ia() TO authenticated, service_role;
