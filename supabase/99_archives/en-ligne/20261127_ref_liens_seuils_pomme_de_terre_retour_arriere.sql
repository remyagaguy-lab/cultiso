-- RETOUR ARRIÈRE : retire la fiche de la pomme de terre, la spéculation pomme_de_terre et les deux tables liens et seuils.
-- Les liens et les seuils saisis ou relus par un expert seraient PERDUS : les sauvegarder avant (voir la procédure, étape 2).
-- Les plans qui auraient choisi la pomme de terre perdent leur atelier (ON DELETE CASCADE côté référentiel seulement : vérifier d'abord qu'aucun
-- atelier de cultiso ne la référence).
BEGIN;
DROP TABLE IF EXISTS ref.seuils_controles;
DROP TABLE IF EXISTS ref.lien_modele_intrant;
DELETE FROM ref.fiche_technique WHERE speculation_code = 'pomme_de_terre';
DELETE FROM ref.speculations WHERE code = 'pomme_de_terre';
COMMIT;
