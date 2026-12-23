-- Nommer le super admin du site (/admin). Les autres accès se donnent depuis « Équipe du site ». À lancer à la main dans l'éditeur SQL de Supabase,
-- après avoir remplacé l'adresse et le nom. Le compte doit déjà exister sur Cultiso.
INSERT INTO site.equipe (user_id, role, nom)
SELECT id, 'super_admin', 'NOM À AFFICHER' FROM auth.users WHERE email = 'ADRESSE DU COMPTE'
ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, nom = EXCLUDED.nom
RETURNING user_id, role, nom;
