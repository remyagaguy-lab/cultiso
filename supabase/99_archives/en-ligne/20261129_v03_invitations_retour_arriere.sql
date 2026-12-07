-- Retour arrière des invitations et postes actifs (20261129100000).
-- DONNÉES PERDUES : les invitations, l'historique des postes actifs, les délégations et le statut de travail des membres,
-- le réglage « le gérant invite des opérateurs ». Les membres créés par une acceptation restent membres (avec leur rôle d'accès).
-- Sauvegarder avant tout usage en ligne. Rejouable. À lancer en ligne UNIQUEMENT avec le feu vert de Remyaga.

BEGIN;

DO $$
BEGIN
  IF to_regclass('core.membres') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS membres_fermer_postes ON core.membres;
  END IF;
  IF to_regclass('core.entreprises') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS entreprises_reglage_invitation ON core.entreprises;
  END IF;
END $$;

DROP TABLE IF EXISTS core.postes_actifs;
DROP TABLE IF EXISTS core.invitations;

DROP FUNCTION IF EXISTS core.desactiver_poste(UUID, UUID);
DROP FUNCTION IF EXISTS core.accepter_invitation(TEXT);
DROP FUNCTION IF EXISTS core.refuser_invitation(TEXT);
DROP FUNCTION IF EXISTS core.voir_invitation(TEXT);
DROP FUNCTION IF EXISTS core.annuler_invitation(UUID);
DROP FUNCTION IF EXISTS core.renvoyer_invitation(UUID);
DROP FUNCTION IF EXISTS core.inviter(UUID, TEXT, TEXT, TEXT, UUID[], TEXT[], TEXT);
DROP FUNCTION IF EXISTS core.est_destinataire(UUID, UUID);
DROP FUNCTION IF EXISTS core.nouveau_jeton();
DROP FUNCTION IF EXISTS core.hacher_jeton(TEXT);
DROP FUNCTION IF EXISTS core.peut_inviter(UUID, TEXT);
DROP FUNCTION IF EXISTS core.fermer_postes_du_membre();
DROP FUNCTION IF EXISTS core.garder_reglage_invitation();
DROP FUNCTION IF EXISTS core.rang_role(TEXT);
DROP FUNCTION IF EXISTS core.delegations_du_poste(TEXT);
DROP FUNCTION IF EXISTS core.role_du_poste(TEXT);

DO $$
BEGIN
  IF to_regclass('core.membres') IS NOT NULL THEN
    ALTER TABLE core.membres DROP COLUMN IF EXISTS delegations, DROP COLUMN IF EXISTS statut_travail;
  END IF;
  IF to_regclass('core.entreprises') IS NOT NULL THEN
    ALTER TABLE core.entreprises DROP COLUMN IF EXISTS gerant_invite_operateurs;
  END IF;
END $$;

COMMIT;
