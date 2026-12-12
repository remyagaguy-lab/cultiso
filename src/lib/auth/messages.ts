const MESSAGES: Record<string, string> = {
  invalid_credentials: "Adresse ou mot de passe incorrect.",
  email_not_confirmed: "Ouvrez d'abord le lien de confirmation reçu par e-mail. Pas reçu ? Refaites « Créer un compte » avec la même adresse.",
  user_already_exists: "Un compte existe déjà avec cette adresse : connectez-vous.",
  weak_password: "Ce mot de passe est trop faible : choisissez-en un plus long.",
  same_password: "Choisissez un mot de passe différent de l'ancien.",
  captcha_failed: "La vérification anti-robot a échoué. Réessayez.",
  over_email_send_rate_limit: "Trop d'e-mails demandés. Réessayez dans quelques minutes.",
  over_request_rate_limit: "Trop d'essais. Réessayez dans quelques minutes.",
  signup_disabled: "Les inscriptions sont fermées pour le moment.",
};

/** Les erreurs de Supabase Auth arrivent en anglais : une phrase française, sans détail technique. */
export const messageAuth = (erreur: { code?: string }) => MESSAGES[erreur.code ?? ""] ?? "Une erreur est survenue. Réessayez plus tard.";
