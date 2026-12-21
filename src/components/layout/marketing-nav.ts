import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";

export interface LienNavigation {
  id: string;
  titre: string;
  description: string;
  href: string;
  badge?: string;
  externe?: boolean;
}

export interface ColonneMegaMenu {
  titre: string;
  liens: LienNavigation[];
}

export interface CarteVedetteMegaMenu {
  etiquette: string;
  titre: string;
  sousTitre: string;
  accroche: string;
  description: string;
  href: string;
}

export interface SectionMegaMenu {
  cle: "produits" | "solutions" | "ressources";
  label: string;
  colonnes: ColonneMegaMenu[];
  vedette: CarteVedetteMegaMenu;
}

export const WHATSAPP_CONTACT_URL = COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation;
export const WHATSAPP_MARCHE_URL = COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation;

export const SECTIONS_MEGA_MENU: Record<"produits" | "solutions" | "ressources", SectionMegaMenu> = {
  produits: {
    cle: "produits",
    label: "Produits",
    colonnes: [
      {
        titre: "Concevoir & Piloter",
        liens: [
          {
            id: "projets",
            titre: "Projets",
            description: "Business plan, 3 scénarios & financement FCFA",
            href: "/projets/nouveau",
            badge: "Compte gratuit",
          },
          {
            id: "gestion",
            titre: "Gestion",
            description: "Suivi quotidien, cycles, finances & terrain",
            href: "/accueil",
          },
          {
            id: "cultisia",
            titre: "Cultisia IA",
            description: "Copilote agronome & analyste 24h/24",
            href: "/cultisia",
          },
          {
            id: "experts",
            titre: "Experts",
            description: "Vérification de plans & appui agronomique",
            href: "/cultisia/experts",
          },
        ],
      },
      {
        titre: "Marché & Logistique",
        liens: [
          {
            id: "place-du-marche",
            titre: "Place du Marché",
            description: "Offres directes producteurs, intrants & B2B",
            href: "/place-du-marche",
            badge: "En direct",
          },
          {
            id: "cours-des-prix",
            titre: "Cours des prix",
            description: "Relevés et tendances des marchés agricoles",
            href: "/cours-des-prix",
            badge: "En direct",
          },
          {
            id: "suivi-marche",
            titre: "Suivi de livraison",
            description: "Traçabilité des commandes par référence",
            href: "/marche/suivi",
          },
          {
            id: "stockage",
            titre: "Stockage",
            description: "Gestion des stocks & conservation post-récolte",
            href: "/stockage",
          },
        ],
      },
    ],
    vedette: {
      etiquette: "ACCÈS LIBRE",
      titre: "Simulateur Projets",
      sousTitre: "Moteur financier SYSCOHADA & FCFA",
      accroche: "Modélisez la rentabilité avant d'investir",
      description:
        "Structurez vos coûts, votre trésorerie et vos scénarios.",
      href: "/projets/nouveau",
    },
  },
  solutions: {
    cle: "solutions",
    label: "Solutions",
    colonnes: [
      {
        titre: "Acteurs de terrain",
        liens: [
          {
            id: "producteurs",
            titre: "Producteurs & Maraîchers",
            description: "Modèles de campagnes, itinéraires et marges",
            href: "/projets/explorer",
          },
          {
            id: "eleveurs",
            titre: "Éleveurs",
            description: "Suivi des bandes, mortalité et provendes",
            href: "/projets/explorer",
          },
          {
            id: "transformateurs",
            titre: "Transformateurs & Coopératives",
            description: "Fournées, stocks et pilotage multi-sites",
            href: "/accueil",
          },
        ],
      },
      {
        titre: "Porteurs & Acheteurs",
        liens: [
          {
            id: "porteurs",
            titre: "Porteurs de projets",
            description: "Dossier bancable et point de faisabilité",
            href: "/projets/nouveau",
          },
          {
            id: "acheteurs",
            titre: "Acheteurs & HORECA",
            description: "Approvisionnement direct et devis B2B",
            href: "/place-du-marche",
          },
          {
            id: "mercuriales",
            titre: "Négociants & Analystes",
            description: "Suivre les prix par marché et spéculation",
            href: "/cours-des-prix",
          },
        ],
      },
    ],
    vedette: {
      etiquette: "DÉJÀ DISPONIBLE",
      titre: "Marché & Prix",
      sousTitre: "Afrique de l'Ouest (UEMOA + Guinée)",
      accroche: "Achetez, vendez et suivez les cours réels",
      description:
        "Consultez les mercuriales terrain et parcourez les lots vérifiés sur la Place du Marché.",
      href: "/place-du-marche",
    },
  },
  ressources: {
    cle: "ressources",
    label: "Ressources",
    colonnes: [
      {
        titre: "S'informer",
        liens: [
          {
            id: "blog",
            titre: "Le Blog",
            description: "Analyses de marché et dossiers techniques",
            href: "/blog",
          },
          {
            id: "guides",
            titre: "Guides Agrobusiness",
            description: "Méthodes, canevas financiers et fiches pratiques",
            href: "/guides",
          },
        ],
      },
      {
        titre: "Découvrir",
        liens: [
          {
            id: "demander-une-demo",
            titre: "Demander une démo",
            description: "Une présentation de Cultiso avec notre équipe",
            href: "/demander-une-demo",
          },
          {
            id: "centre-aide",
            titre: "Centre d'aide & FAQ",
            description: "Prise en main, compte et questions fréquentes",
            href: "/centre-daide",
          },
          {
            id: "contact-whatsapp",
            titre: "Chaîne WhatsApp",
            description: "Alertes prix et annonces officielles Cultiso",
            href: WHATSAPP_CONTACT_URL,
            externe: true,
          },
        ],
      },
    ],
    vedette: {
      etiquette: "RESSOURCE CLÉ",
      titre: "Guides Agrobusiness",
      sousTitre: "Référentiel Afrique de l'Ouest",
      accroche: "Structurer un projet agricole finançable",
      description:
        "Méthodologie complète pour bâtir vos hypothèses de rendement, BFR et trésorerie en FCFA.",
      href: "/guides",
    },
  },
};

export const LIENS_DIRECTS_NAV = [
  { id: "cours-des-prix", label: "Cours des prix", href: "/cours-des-prix" },
  { id: "place-du-marche", label: "Place du Marché", href: "/place-du-marche" },
] as const;

export const COLONNES_FOOTER = {
  produits: [
    { label: "Simulateur Projets", href: "/projets/nouveau" },
    { label: "Gestion", href: "/gestion" },
    { label: "Place du Marché", href: "/place-du-marche" },
    { label: "Cours des prix", href: "/cours-des-prix" },
    { label: "Cultisia IA", href: "/cultisia" },
    { label: "Experts", href: "/cultisia/experts" },
  ],
  ressources: [
    { label: "Le Blog", href: "/blog" },
    { label: "Guides Agrobusiness", href: "/guides" },
    { label: "Demander une démo", href: "/demander-une-demo" },
    { label: "Centre d'aide", href: "/centre-daide" },
  ],
  societe: [
    { label: "À propos", href: "/a-propos" },
    { label: "Carrières", href: "/carrieres" },
    { label: "Partenaires", href: "/partenaires" },
    { label: "Créer un compte", href: "/register" },
    { label: "Contact (WhatsApp)", href: WHATSAPP_CONTACT_URL, externe: true },
  ],
  legal: [
    { label: "Mentions légales", href: "/mentions-legales" },
    { label: "Politique de confidentialité", href: "/confidentialite" },
    { label: "CGV", href: "/cgv" },
  ],
} as const;
