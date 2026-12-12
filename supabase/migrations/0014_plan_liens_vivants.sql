-- Cultiso, schéma socle v1 : 0014, une référence figée garde son contenu, pas ses liens avec le réel.
-- Défaut trouvé en raccordant le budget des cycles : une activité simulée figée pointe vers l'activité réelle
-- (`plan.activites.activite_reelle_id`) et vers un site (`site_id`), avec `ON DELETE SET NULL`. Supprimer l'activité
-- ou le site (ou toute l'entreprise, ou le compte) mettait donc à jour une ligne figée, et `refuser_si_figee` refusait
-- (VERSION_FIGEE) : une entreprise avec un cycle suivi ne pouvait plus être effacée.
-- Correction : sur `plan.activites`, détacher ces deux liens (passer à NULL) reste permis sur une version figée ;
-- tout autre changement reste refusé.
-- Second défaut, vu avec un site lié : en supprimant une entreprise, le lien vers l'activité réelle ET le lien vers
-- le site passent à NULL sur la même ligne, deux mises à jour dans la même commande ; la seconde revérifie la clé
-- de la version, déjà supprimée par la cascade du projet, et échoue. Le contrôle de la clé de version est donc
-- différé à la fin de la transaction, où la ligne a elle-même disparu (la cascade l'a supprimée) : rien à vérifier.

CREATE OR REPLACE FUNCTION plan.refuser_si_figee()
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
  -- Les liens vers le réel se détachent (activité ou site supprimé) : ce n'est pas le contenu de la référence.
  IF TG_TABLE_NAME = 'activites' AND TG_OP = 'UPDATE'
     AND (to_jsonb(NEW) - 'activite_reelle_id' - 'site_id') = (to_jsonb(OLD) - 'activite_reelle_id' - 'site_id')
     AND ((to_jsonb(NEW) ->> 'activite_reelle_id') IS NULL OR (to_jsonb(NEW) ->> 'activite_reelle_id') IS NOT DISTINCT FROM (to_jsonb(OLD) ->> 'activite_reelle_id'))
     AND ((to_jsonb(NEW) ->> 'site_id') IS NULL OR (to_jsonb(NEW) ->> 'site_id') IS NOT DISTINCT FROM (to_jsonb(OLD) ->> 'site_id')) THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM plan.versions WHERE id = v AND figee) THEN
    RAISE EXCEPTION 'VERSION_FIGEE: cette version est une référence, crée une nouvelle version pour la modifier.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

ALTER TABLE plan.activites ALTER CONSTRAINT activites_entreprise_id_version_id_fkey DEFERRABLE INITIALLY DEFERRED;
