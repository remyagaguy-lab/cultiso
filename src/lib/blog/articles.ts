export type CategorieBlog =
  | "AGRONOMIE"
  | "MARCHÉS"
  | "ÉLEVAGE"
  | "BUSINESS PLAN"
  | "TECHNOLOGIE"
  | "AGROALIMENTAIRE";

export interface SectionArticle {
  titre: string;
  paragraphes: string[];
  points?: string[];
}

export interface ArticleBlog {
  slug: string;
  legacyId?: string;
  vedette?: boolean;
  categorie: CategorieBlog;
  date: string;
  tempsLecture: string;
  auteur: string;
  roleAuteur: string;
  titre: string;
  resume: string;
  imageUrl: string;
  sections: SectionArticle[];
  aRetenir: string[];
  cta: {
    titre: string;
    description: string;
    label: string;
    href: string;
  };
}

export const CATEGORIES_BLOG: readonly ("TOUT" | CategorieBlog)[] = [
  "TOUT",
  "AGRONOMIE",
  "MARCHÉS",
  "ÉLEVAGE",
  "BUSINESS PLAN",
  "TECHNOLOGIE",
  "AGROALIMENTAIRE",
];

export const ARTICLES_BLOG: ArticleBlog[] = [
  {
    slug: "optimiser-rendement-mais-saison-seche",
    legacyId: "featured-1",
    vedette: true,
    categorie: "AGRONOMIE",
    date: "15 AOÛT 2026",
    tempsLecture: "6 min",
    auteur: "Équipe Agronomie Cultiso",
    roleAuteur: "Référentiel Afrique de l'Ouest",
    titre: "Optimiser le rendement du maïs et des cultures de contre-saison",
    resume:
      "Comment sécuriser vos cycles en saison sèche grâce au pilotage de l'irrigation, au paillage et au suivi rigoureux des postes de charges énergétiques.",
    imageUrl: "/images/marche/mais.jpg",
    sections: [
      {
        titre: "1. Pourquoi la contre-saison change l'équation économique",
        paragraphes: [
          "Produire en saison sèche permet souvent de vendre à un prix nettement supérieur au creux de la récolte pluviale. En contrepartie, les charges d'énergie (pompage) et d'entretien du matériel d'irrigation pèsent directement sur le besoin en fonds de roulement.",
          "Dans le référentiel Cultiso, le passage en contre-saison ajuste automatiquement les postes d'énergie et ajoute l'entretien d'irrigation afin d'éviter toute mauvaise surprise de trésorerie en cours de campagne.",
        ],
      },
      {
        titre: "2. Trois leviers techniques prioritaires sur le terrain",
        paragraphes: [
          "Sans maîtrise de l'évapotranspiration et du calendrier des apports, l'irrigation coûte cher sans garantir le tonnage visé.",
        ],
        points: [
          "Fractionner les apports d'eau selon les stades critiques (levée, floraison, remplissage du grain).",
          "Pailler les interlignes avec des résidus disponibles pour limiter les pertes par évaporation et freiner l'enherbement.",
          "Enregistrer chaque plein de carburant ou facture d'énergie dans le journal d'opérations pour comparer le prévu au réel.",
        ],
      },
      {
        titre: "3. Anticiper la trésorerie avant de semer",
        paragraphes: [
          "Un cycle rentable sur l'année peut malgré tout tomber à court de trésorerie au deuxième mois si l'apport initial ne couvre pas le pic de dépenses avant les premières récoltes.",
        ],
      },
    ],
    aRetenir: [
      "Intégrez systématiquement un surcoût énergie et entretien d'irrigation dans vos budgets de contre-saison.",
      "Vérifiez votre besoin en fonds de roulement mois par mois avant de lancer la campagne.",
      "Couplez suivi des cours des prix et calendrier de récolte pour viser les semaines les plus rémunératrices.",
    ],
    cta: {
      titre: "Simulez votre campagne avant d'investir",
      description:
        "Testez vos hypothèses de surface, d'irrigation et de prix de vente en FCFA avec le moteur Projets.",
      label: "Lancer une simulation",
      href: "/projets/nouveau",
    },
  },
  {
    slug: "analyse-prix-soja-afrique-ouest",
    legacyId: "1",
    categorie: "MARCHÉS",
    date: "3 AOÛT 2026",
    tempsLecture: "5 min",
    auteur: "Observatoire des Marchés Cultiso",
    roleAuteur: "Analyse prix UEMOA",
    titre: "Lire les variations de prix du soja et des céréales en Afrique de l'Ouest",
    resume:
      "Pourquoi les écarts entre bassins de production et marchés urbains créent des opportunités — et comment utiliser les relevés terrain pour fixer vos seuils de vente.",
    imageUrl: "/images/marche/engrais.jpg",
    sections: [
      {
        titre: "1. Des écarts géographiques et saisonniers marqués",
        paragraphes: [
          "Entre les zones de collecte rurales et les places urbaines comme Lomé, Cotonou ou Abidjan, les prix du soja, du maïs et du haricot varient selon la disponibilité du transport, le taux d'humidité des lots et la demande des unités de transformation.",
          "Vendre immédiatement au bord du champ sans comparer les marchés environnants réduit souvent la marge nette de 15 à 30 %.",
        ],
      },
      {
        titre: "2. Construire un prix plancher basé sur vos coûts réels",
        paragraphes: [
          "Un bon prix de marché n'a de sens que rapporté à votre coût de revient unitaire (charges d'intrants, main-d'œuvre, transport et pertes post-récolte comprises).",
        ],
        points: [
          "Relevez régulièrement les prix sur au moins deux marchés de référence.",
          "Calculez votre seuil de rentabilité par kilogramme avant de négocier avec un collecteur ou un grossiste.",
          "Utilisez des scénarios pessimiste / réaliste / optimiste (−20 % sur le prix) pour tester la solidité de votre marge.",
        ],
      },
    ],
    aRetenir: [
      "Ne fixez jamais un prévisionnel sur le prix le plus haut observé dans l'année.",
      "Suivez l'historique des relevés par ville et par unité de mesure (kg, bol, sac) dans Cours des prix.",
    ],
    cta: {
      titre: "Consultez les derniers relevés de marché",
      description:
        "Comparez les prix observés par produit et par localité avant de planifier vos ventes.",
      label: "Voir les cours des prix",
      href: "/cours-des-prix",
    },
  },
  {
    slug: "aviculture-reduire-mortalite-poussins",
    legacyId: "2",
    categorie: "ÉLEVAGE",
    date: "2 AOÛT 2026",
    tempsLecture: "6 min",
    auteur: "Pôle Zootechnie Cultiso",
    roleAuteur: "Accompagnement élevage",
    titre: "Aviculture : maîtriser les 14 premiers jours de votre bande",
    resume:
      "Température, hygiène, suivi quotidien et validation vétérinaire : comment structurer le démarrage d'une bande de poulets de chair sans improvisation.",
    imageUrl: "/images/marche/poulet.jpg",
    sections: [
      {
        titre: "1. Les 14 premiers jours décident du résultat final",
        paragraphes: [
          "En élevage de poulet de chair (bandes de 45 jours), un écart de mortalité ou de croissance durant les deux premières semaines pèse directement sur l'indice de consommation et le poids vif à la vente.",
          "Sur une exploitation d'exemple, la comparaison entre une bande clôturée (−29 % de marge à cause de la mortalité et d'une vente tardive) et la bande suivante montre comment chaque bilan doit nourrir les tâches de la bande suivante.",
        ],
      },
      {
        titre: "2. Discipline quotidienne et garde-fous sanitaires",
        paragraphes: [
          "Un accompagnement guidé impose des gestes simples et vérifiables chaque matin et chaque soir :",
        ],
        points: [
          "Contrôler la répartition des poussins sous les sources de chaleur avant l'arrivée de la fraîcheur nocturne.",
          "Noter chaque jour la mortalité, la consommation d'eau et d'aliment pour repérer immédiatement toute dérive.",
          "Faire valider le programme vaccinal et toute posologie vétérinaire par un professionnel habilité.",
        ],
      },
    ],
    aRetenir: [
      "Réservez vos acheteurs (HORECA, grossistes) avant même la fin de la bande pour éviter des jours d'aliment inutiles.",
      "Toute prescription sanitaire doit être validée par un vétérinaire ou un conseiller qualifié.",
    ],
    cta: {
      titre: "Découvrir le suivi guidé d'une bande",
      description:
        "Nous vous montrons le suivi d'une bande de poulets de chair, de l'arrivée des poussins à la vente.",
      label: "Demander une démo",
      href: "/demander-une-demo",
    },
  },
  {
    slug: "structurer-plan-financement-agricole",
    legacyId: "3",
    categorie: "BUSINESS PLAN",
    date: "27 JUIL 2026",
    tempsLecture: "7 min",
    auteur: "Pôle Agroéconomie Cultiso",
    roleAuteur: "Structuration financière",
    titre: "Comment structurer un plan de financement agricole crédible devant une banque",
    resume:
      "Distinguer hypothèses sourcées et estimations, justifier le besoin en fonds de roulement et présenter trois scénarios cohérents en FCFA.",
    imageUrl: "/images/cultiplan_iso.jpg",
    sections: [
      {
        titre: "1. Ce que les institutions financières vérifient en premier",
        paragraphes: [
          "La plupart des dossiers agricoles sont refusés non par manque de potentiel du marché, mais parce que les charges sont sous-estimées, le calendrier de décaissement flou et la provenance des chiffres impossible à vérifier.",
          "Un dossier bancable doit afficher clairement l'origine de chaque poste : donnée issue d'un référentiel validé, ajustement lié au terrain (eau, contre-saison, alimentation) ou saisie propre à l'entrepreneur.",
        ],
      },
      {
        titre: "2. Les trois pièces maîtresses d'un dossier solide",
        paragraphes: [
          "Au-delà du compte de résultat prévisionnel, un financeur attend une vision dynamique de la trésorerie.",
        ],
        points: [
          "Un plan de trésorerie mensuel montrant le point bas de caisse et le besoin exact en fonds de roulement.",
          "Une analyse de sensibilité (scénario pessimiste à −20 % sur le prix ou le rendement).",
          "Une adéquation prouvée entre la capacité physique des sites (ex. places en poulailler, surface irrigable) et le volume projeté.",
        ],
      },
    ],
    aRetenir: [
      "Ne présentez jamais uniquement un scénario optimiste.",
      "Reliez toujours le financement demandé aux flux réels du cycle et aux débouchés identifiés.",
    ],
    cta: {
      titre: "Construire votre dossier avec Projets",
      description:
        "Générez vos 3 scénarios, votre plan de financement et vos contrôles de faisabilité.",
      label: "Simuler mon projet",
      href: "/projets/nouveau",
    },
  },
  {
    slug: "rotation-cultures-fertilite-sols",
    legacyId: "4",
    categorie: "AGRONOMIE",
    date: "24 JUIL 2026",
    tempsLecture: "5 min",
    auteur: "Équipe Agronomie Cultiso",
    roleAuteur: "Gestion des parcelles",
    titre: "Rotation des cultures et transfert interne : valoriser chaque parcelle",
    resume:
      "Alterner maraîchage, légumineuses et valorisation des coproduits d'élevage pour préserver les sols et réduire la facture d'engrais.",
    imageUrl: "/images/marche/tomate.jpg",
    sections: [
      {
        titre: "1. Sortir de la monoculture répétitive sur la même parcelle",
        paragraphes: [
          "Enchaîner la même solanacée (tomate, piment) cycle après cycle sur une parcelle favorise l'accumulation de pathogènes du sol et fait chuter les rendements malgré l'augmentation des doses d'intrants.",
        ],
      },
      {
        titre: "2. Relier les activités sur un même site",
        paragraphes: [
          "Dans une exploitation intégrée (maraîchage + élevage), la litière compostée issue du poulailler réduit les achats de fumure organique tout en améliorant la structure du sol.",
        ],
        points: [
          "Suivez chaque parcelle comme un site distinct avec son historique de campagnes.",
          "Planifiez les rotations et apports organiques entre deux cycles.",
          "Tracez les transferts internes (fumier, résidus) dans le journal d'opérations pour connaître le vrai coût de chaque activité.",
        ],
      },
    ],
    aRetenir: [
      "Un suivi par parcelle et par cycle évite d'épuiser les sols et révèle les vraies synergies entre activités.",
    ],
    cta: {
      titre: "Explorer les filières végétales et animales",
      description:
        "Parcourez les modèles d'activités pré-paramétrés disponibles dans l'explorateur.",
      label: "Ouvrir l'explorateur",
      href: "/projets/explorer",
    },
  },
  {
    slug: "drones-agricoles-rentabilite",
    legacyId: "5",
    categorie: "TECHNOLOGIE",
    date: "23 JUIL 2026",
    tempsLecture: "5 min",
    auteur: "Pôle Terrain & Capteurs Cultiso",
    roleAuteur: "Mesures & Télédétection",
    titre: "Capteurs, satellite et drones sur le terrain : par où commencer sans surinvestir ?",
    resume:
      "Comment intégrer progressivement météo locale, suivi satellitaire et relevés terrain à l'échelle d'un site sans alourdir les coûts fixes.",
    imageUrl: "/images/cultisia_iso.jpg",
    sections: [
      {
        titre: "1. Commencer par les données utiles à la décision",
        paragraphes: [
          "Avant d'acheter du matériel coûteux, l'exploitant a d'abord besoin d'informations simples rattachées à ses sites : pluie prévue cette semaine, délimitation exacte des surfaces, et alertes sur les stades sensibles.",
        ],
      },
      {
        titre: "2. Rattacher chaque mesure au bon site dans Gestion",
        paragraphes: [
          "Dans l'espace Gestion de Cultiso, l'onglet Terrain centralise le contour des parcelles, la météo locale, les observations et, pour les exploitations équipées, les relevés capteurs ou prestations par drone.",
        ],
        points: [
          "Mesurez avec précision vos surfaces avant de commander semences et engrais.",
          "Recoupez les alertes météo avec les tâches d'irrigation et de traitement.",
          "Faites appel à un prestataire externe via l'écosystème avant d'immobiliser du capital.",
        ],
      },
    ],
    aRetenir: [
      "La technologie terrain n'a de valeur que reliée au calendrier de tâches et au budget du cycle.",
    ],
    cta: {
      titre: "Découvrir Cultisia et le suivi terrain",
      description:
        "Découvrez comment l'assistant relie météo, parcelles et tâches du jour.",
      label: "Découvrir Cultisia",
      href: "/cultisia",
    },
  },
  {
    slug: "transformation-manioc-racine-export",
    legacyId: "6",
    categorie: "AGROALIMENTAIRE",
    date: "14 JUIL 2026",
    tempsLecture: "6 min",
    auteur: "Pôle Transformation Cultiso",
    roleAuteur: "Unités de transformation",
    titre: "Transformation du manioc en gari : maîtriser le rendement par fournée",
    resume:
      "Pourquoi les coûts d'achat de racine fraîche, le bois/énergie et le conditionnement déterminent la rentabilité d'une unité de transformation.",
    imageUrl: "/images/marche/gari.jpg",
    sections: [
      {
        titre: "1. Piloter par fournée plutôt qu'à l'aveugle",
        paragraphes: [
          "En transformation agroalimentaire, une hausse de 10 FCFA/kg sur le manioc frais ou une baisse de rendement matière au pressage et à la cuisson peut effacer toute la marge d'une fournée.",
          "Le suivi par lot ou fournée permet de mesurer exactement combien de kilogrammes de gari fini sortent de 500 kg de racines brutes.",
        ],
      },
      {
        titre: "2. Sécuriser les débouchés en amont",
        paragraphes: [
          "Proposer plusieurs conditionnements (détail, sac de 25 kg, fourniture régulière HORECA ou cantines) stabilise les ventes et facilite le réapprovisionnement en matière première.",
        ],
      },
    ],
    aRetenir: [
      "Calculez la marge réelle de chaque fournée en intégrant matière première, main-d'œuvre, énergie et emballage.",
      "Diversifiez vos débouchés entre vente directe et commandes groupées B2B sur la Place du Marché.",
    ],
    cta: {
      titre: "Voir les offres de gari sur la Place du Marché",
      description:
        "Découvrez comment les transformateurs présentent leurs conditionnements et tarifs sur Cultiso.",
      label: "Explorer la Place du Marché",
      href: "/place-du-marche",
    },
  },
  {
    slug: "preparation-dossier-expert-agronome",
    categorie: "BUSINESS PLAN",
    date: "10 JUIL 2026",
    tempsLecture: "4 min",
    auteur: "Réseau Experts Cultiso",
    roleAuteur: "Conseil & Validation",
    titre: "Quand et comment solliciter un expert agronome pour valider son projet",
    resume:
      "Gagner du temps lors de la consultation d'un expert en transmettant un dossier déjà chiffré, sourcé et contextualisé.",
    imageUrl: "/images/cultiseil_iso.jpg",
    sections: [
      {
        titre: "1. Arriver avec un dossier complet plutôt qu'une idée floue",
        paragraphes: [
          "Un conseiller agricole est beaucoup plus efficace lorsqu'il reçoit déjà la localisation du site, les contraintes d'eau, les hypothèses de budget et les points bloquants détectés par le moteur.",
        ],
      },
      {
        titre: "2. Les points qui exigent toujours une validation humaine",
        paragraphes: [
          "Cultiso applique un principe strict : aucun programme phytosanitaire ou vétérinaire critique n'est improvisé automatiquement. Ces points restent marqués en attente de validation par un expert.",
        ],
      },
    ],
    aRetenir: [
      "L'espace Experts rassemble vos demandes de vérification et relie chaque question à votre contexte réel.",
    ],
    cta: {
      titre: "Accéder à l'espace Experts",
      description:
        "Découvrez comment préparer une demande d'accompagnement ou de vérification de plan.",
      label: "Voir l'espace Experts",
      href: "/cultisia/experts",
    },
  },
];

export function trouverArticleBlog(slugOuId: string): ArticleBlog | undefined {
  return ARTICLES_BLOG.find(
    (article) => article.slug === slugOuId || article.legacyId === slugOuId,
  );
}
