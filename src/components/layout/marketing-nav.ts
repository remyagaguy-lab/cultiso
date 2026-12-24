import type { ClePhoto } from "@/contenu/photos";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";

/** Une seule source pour la barre du haut, les méga-menus, le menu du téléphone et le pied de page du site public. */
export type IconeNav =
  | "accueil" | "gestion" | "projets" | "marche" | "experts" | "cultisia"
  | "culture" | "elevage" | "poisson" | "transformation"
  | "prix" | "guides" | "blog" | "aide" | "demo";

export interface LienNavigation {
  titre: string;
  description?: string;
  href: string;
  icone?: IconeNav;
  badge?: string;
  externe?: boolean;
}

export interface ColonneMenu {
  titre: string;
  liens: LienNavigation[];
}

export interface EntreeMenu {
  cle: "cultisia" | "produit" | "solutions" | "apprendre";
  label: string;
  /** Page d'ensemble de la rubrique. */
  href: string;
  lienEnsemble: string;
  colonnes: ColonneMenu[];
  vedette: { titre: string; texte: string; href: string; lien: string; photo: ClePhoto; position?: string };
}

export const WHATSAPP_CONTACT_URL = COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation;

/** Le premier appel du site public : le même bouton partout. */
export const APPEL = {
  label: "Commencer gratuitement",
  court: "Commencer",
  href: "/register",
  note: "Compte gratuit, première simulation offerte.",
} as const;

/** Le second bouton, partout à côté du premier : poser une question à Cultisia. */
export const DISCUTER = { label: "Discuter avec Cultisia", href: "/discuter" } as const;

export const MENUS: EntreeMenu[] = [
  {
    cle: "cultisia",
    label: "Cultisia IA",
    href: "/intelligence",
    lienEnsemble: "Découvrir Cultisia",
    colonnes: [
      {
        titre: "Ce qu'elle fait",
        liens: [
          { titre: "Répondre à tes questions", description: "Culture, élevage, sol, maladies, gestion", href: "/intelligence#repondre" },
          { titre: "Faire le point", description: "Budget, tâches et prix de ton entreprise", href: "/intelligence#lire" },
          { titre: "Préparer tes saisies", description: "Tu dictes, elle remplit, tu confirmes", href: "/intelligence#preparer" },
        ],
      },
      {
        titre: "Ce qu'elle garantit",
        liens: [
          { titre: "Des sources affichées", href: "/intelligence#garanties" },
          { titre: "Des calculs vérifiables", href: "/intelligence#garanties" },
          { titre: "Un expert quand il le faut", href: "/produits/experts" },
        ],
      },
    ],
    vedette: { titre: "L'IA propose, le logiciel calcule, l'expert valide.", texte: "La règle qui tient Cultisia, à chaque réponse.", href: "/intelligence", lien: "Découvrir Cultisia", photo: "laboratoire-tomate", position: "60% 40%" },
  },
  {
    cle: "produit",
    label: "Produit",
    href: "/produits",
    lienEnsemble: "Voir tout le produit",
    colonnes: [
      {
        titre: "Décider",
        liens: [
          { titre: "Projets", description: "Simuler, comparer, monter le dossier", href: "/produits/projets", icone: "projets" },
          { titre: "Experts", description: "Faire vérifier par un humain", href: "/produits/experts", icone: "experts" },
        ],
      },
      {
        titre: "Produire",
        liens: [
          { titre: "Accueil", description: "Ta journée en un coup d'œil", href: "/produits/accueil", icone: "accueil" },
          { titre: "Gestion", description: "Campagnes, dépenses, stocks, équipe", href: "/produits/gestion", icone: "gestion" },
        ],
      },
      {
        titre: "Vendre",
        liens: [
          { titre: "Marché", description: "Les prix, puis l'achat et la vente", href: "/produits/marche", icone: "marche" },
          { titre: "Travailler en équipe", description: "Un accès par poste, plusieurs sites", href: "/travailler-en-equipe", icone: "accueil" },
        ],
      },
      {
        titre: "Découvrir",
        liens: [
          { titre: "Visite guidée", description: "Cinq minutes, sans compte", href: "/visite-guidee" },
          { titre: "Fonctionnalités", href: "/fonctionnalites" },
          { titre: "Sur ton téléphone", href: "/application-mobile" },
          { titre: "Cahier, tableur ou Cultiso", href: "/comparer" },
          { titre: "Sécurité et données", href: "/securite" },
        ],
      },
    ],
    vedette: { titre: "Une idée ? Vérifie-la d'abord.", texte: "La première simulation est offerte. Trois années possibles, dont la mauvaise.", href: "/produits/projets", lien: "Voir Projets", photo: "carnet-champ", position: "70% 50%" },
  },
  {
    cle: "solutions",
    label: "Solutions",
    href: "/solutions",
    lienEnsemble: "Voir toutes les solutions",
    colonnes: [
      {
        titre: "Par activité",
        liens: [
          { titre: "Cultures et maraîchage", href: "/solutions/cultures", icone: "culture" },
          { titre: "Élevage", href: "/solutions/elevage", icone: "elevage" },
          { titre: "Pisciculture", href: "/solutions/pisciculture", icone: "poisson" },
          { titre: "Transformation", href: "/solutions/transformation", icone: "transformation" },
        ],
      },
      {
        titre: "Selon ta situation",
        liens: [
          { titre: "Je prépare un projet", description: "Savoir s'il tient avant d'investir", href: "/solutions/porteurs-de-projet" },
          { titre: "Je dirige une exploitation", description: "Tenir la campagne et la caisse", href: "/solutions/exploitants" },
          { titre: "Nous sommes une coopérative", description: "Voir clair, ensemble", href: "/solutions/cooperatives" },
          { titre: "Nous finançons l'agriculture", description: "Lire et suivre un dossier", href: "/solutions/financeurs" },
        ],
      },
    ],
    vedette: { titre: "Tu hésites entre deux activités ?", texte: "Dix fiches : la durée, les risques, les questions à poser avant.", href: "/filieres", lien: "Lire les fiches", photo: "poules-batiment", position: "50% 50%" },
  },
  {
    cle: "apprendre",
    label: "Apprendre",
    href: "/apprendre",
    lienEnsemble: "Tout pour apprendre",
    colonnes: [
      {
        titre: "Comprendre",
        liens: [
          { titre: "Guides", description: "Les méthodes, pas à pas", href: "/guides", icone: "guides" },
          { titre: "Blog", description: "Analyses et retours de terrain", href: "/blog", icone: "blog" },
        ],
      },
      {
        titre: "S'appuyer sur",
        liens: [
          { titre: "Cours des prix", description: "Les relevés des marchés, en accès libre", href: "/cours-des-prix", icone: "prix" },
          { titre: "Fiches par activité", description: "Dix activités, sans promesse", href: "/filieres", icone: "culture" },
          { titre: "Centre d'aide", description: "Les réponses aux questions courantes", href: "/centre-daide", icone: "aide" },
          { titre: "Demander une démo", description: "On te présente Cultiso en réunion", href: "/demander-une-demo", icone: "demo" },
        ],
      },
    ],
    vedette: { titre: "Quel rendement obtient-on vraiment ?", texte: "Le maïs au Togo, mesuré sur 4 770 parcelles.", href: "/blog/rendement-mais-togo-chiffres-reels", lien: "Lire l'article", photo: "agricultrice-labour", position: "70% 40%" },
  },
];

export const LIENS_DIRECTS = [
  { label: "Marché", href: "/catalogue" },
  { label: "Tarifs", href: "/tarifs" },
] as const;

export const COLONNES_PIED: ColonneMenu[] = [
  {
    titre: "Produit",
    liens: [
      { titre: "Cultisia IA", href: "/intelligence" },
      { titre: "Accueil", href: "/produits/accueil" },
      { titre: "Gestion", href: "/produits/gestion" },
      { titre: "Projets", href: "/produits/projets" },
      { titre: "Marché", href: "/produits/marche" },
      { titre: "Experts", href: "/produits/experts" },
      { titre: "Travailler en équipe", href: "/travailler-en-equipe" },
      { titre: "Fonctionnalités", href: "/fonctionnalites" },
      { titre: "Visite guidée", href: "/visite-guidee" },
      { titre: "Sur ton téléphone", href: "/application-mobile" },
      { titre: "Tarifs", href: "/tarifs" },
    ],
  },
  {
    titre: "Solutions",
    liens: [
      { titre: "Cultures et maraîchage", href: "/solutions/cultures" },
      { titre: "Élevage", href: "/solutions/elevage" },
      { titre: "Pisciculture", href: "/solutions/pisciculture" },
      { titre: "Transformation", href: "/solutions/transformation" },
      { titre: "Porteurs de projet", href: "/solutions/porteurs-de-projet" },
      { titre: "Coopératives", href: "/solutions/cooperatives" },
      { titre: "Financeurs", href: "/solutions/financeurs" },
      { titre: "Fiches par activité", href: "/filieres" },
    ],
  },
  {
    titre: "Apprendre",
    liens: [
      { titre: "Guides", href: "/guides" },
      { titre: "Blog", href: "/blog" },
      { titre: "Le marché", href: "/catalogue" },
      { titre: "Cours des prix", href: "/cours-des-prix" },
      { titre: "Comparer", href: "/comparer" },
      { titre: "Centre d'aide", href: "/centre-daide" },
    ],
  },
  {
    titre: "Cultiso",
    liens: [
      { titre: "À propos", href: "/a-propos" },
      { titre: "Partenaires", href: "/partenaires" },
      { titre: "Nous rejoindre", href: "/carrieres" },
      { titre: "Contact", href: "/contact" },
      { titre: "Demander une démo", href: "/demander-une-demo" },
      { titre: "Chaîne WhatsApp", href: WHATSAPP_CONTACT_URL, externe: true },
    ],
  },
];

export const LIENS_LEGAUX = [
  { label: "Mentions légales", href: "/mentions-legales" },
  { label: "Confidentialité", href: "/confidentialite" },
  { label: "Conditions", href: "/cgv" },
  { label: "Sécurité", href: "/securite" },
  { label: "Crédits photos", href: "/credits-photos" },
] as const;
