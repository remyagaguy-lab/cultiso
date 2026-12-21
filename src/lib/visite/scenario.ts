// Le scénario de la visite guidée : ce qu'on montre, dans quel ordre, et ce qu'on en dit. Données pures.
// Règle : une étape ne décrit que ce qui fonctionne aujourd'hui. `cible` est un repère `data-visite` posé sur l'écran
// (un test vérifie que chaque repère existe) ; sans cible, l'étape s'affiche au centre.

export type CleParcours = "projet" | "exploitation" | "tout";

export interface Etape {
  cle: string;
  route: string;
  cible?: string;
  /** Repère à éclairer sur téléphone quand celui du bureau n'y est pas affiché. */
  cibleMobile?: string;
  titre: string;
  utilite: string;
  gestes: string[];
  /** L'écran est montré rempli avec l'exemple temporaire. */
  exemple?: boolean;
}

export interface Chapitre {
  cle: string;
  nom: string;
  parcours: readonly CleParcours[];
  etapes: Etape[];
}

const TOUS: readonly CleParcours[] = ["projet", "exploitation", "tout"];
const PRODUIRE: readonly CleParcours[] = ["exploitation", "tout"];
const SIMULER: readonly CleParcours[] = ["projet", "tout"];

/** Cycle montré par la visite : la campagne de tomate de l'exemple. */
export const CYCLE_EXEMPLE = "/gestion/cycles/cy-visite-exemple-tomate-1";

export const CHAPITRES: Chapitre[] = [
  {
    cle: "reperes",
    nom: "Se repérer",
    parcours: TOUS,
    etapes: [
      {
        cle: "espaces",
        route: "/accueil",
        cible: "espaces",
        titre: "Cinq espaces, toujours au même endroit",
        utilite: "Accueil pour voir où tu en es, Projets pour préparer, Gestion pour suivre ce que tu produis, Marché pour les prix, Experts pour demander de l'aide.",
        gestes: ["Touche un espace pour l'ouvrir : il reste affiché à gauche sur ordinateur, en bas sur téléphone."],
        exemple: true,
      },
      {
        cle: "panneau",
        route: "/gestion",
        cible: "panneau",
        cibleMobile: "menu",
        titre: "Le menu de l'espace ouvert",
        utilite: "Il liste les écrans de l'espace. Dans Gestion, il montre aussi tes sites et tes cycles en cours.",
        gestes: ["Sur ordinateur, il est à côté des espaces.", "Sur téléphone, ouvre-le avec le bouton à trois barres."],
        exemple: true,
      },
      {
        cle: "entreprise",
        route: "/accueil",
        cible: "entreprise",
        cibleMobile: "menu",
        titre: "L'entreprise que tu regardes",
        utilite: "Tout ce que tu vois concerne cette entreprise. Tu peux en avoir plusieurs sans mélanger leurs chiffres.",
        gestes: ["Touche son nom pour en changer ou pour en créer une."],
        exemple: true,
      },
      {
        cle: "barre",
        route: "/accueil",
        cible: "recherche",
        titre: "Trouver un écran en quelques lettres",
        utilite: "La recherche ouvre un écran, un projet ou une action sans passer par les menus.",
        gestes: ["Clique la barre, ou tape Ctrl + K au clavier."],
        exemple: true,
      },
      {
        cle: "creer",
        route: "/accueil",
        cible: "creer",
        titre: "Le bouton Créer",
        utilite: "Le raccourci pour ce que tu fais souvent, depuis n'importe quel écran.",
        gestes: ["Nouveau projet, dépense ou recette, demande à un expert, question à Cultisia."],
        exemple: true,
      },
      {
        cle: "notifications",
        route: "/accueil",
        cible: "notifications",
        titre: "Ce qui demande ton attention",
        utilite: "Un chiffre rouge signale des alertes à traiter : tâche en retard, marge qui baisse, stock bas.",
        gestes: ["Touche la cloche pour les lire et aller droit au problème."],
        exemple: true,
      },
    ],
  },
  {
    cle: "accueil",
    nom: "Accueil",
    parcours: PRODUIRE,
    etapes: [
      {
        cle: "sante",
        route: "/accueil",
        cible: "accueil-sante",
        titre: "La santé de tes activités, d'un coup d'œil",
        utilite: "Chaque activité est au vert, à surveiller ou urgente. Tu sais laquelle regarder en premier.",
        gestes: ["Touche « Priorité » pour ouvrir l'activité la plus pressante."],
        exemple: true,
      },
      {
        cle: "chiffres",
        route: "/accueil",
        cible: "accueil-chiffres",
        titre: "Budget, rentabilité, tâches",
        utilite: "Ce que tu as déjà dépensé sur le budget prévu, ce que tu devrais gagner, et l'avancement du travail.",
        gestes: ["Touche une carte pour voir le détail."],
        exemple: true,
      },
      {
        cle: "aujourdhui",
        route: "/accueil/aujourdhui",
        cible: "aujourdhui",
        titre: "Ta liste du jour",
        utilite: "Les tâches à faire aujourd'hui et celles en retard, toutes activités confondues.",
        gestes: ["Ouvre cet écran le matin : commence par le haut de la liste."],
        exemple: true,
      },
      {
        cle: "alertes",
        route: "/accueil/alertes",
        cible: "alertes",
        titre: "Les alertes, les plus graves d'abord",
        utilite: "Chaque alerte dit ce qui ne va pas et mène au cycle concerné.",
        gestes: ["Filtre entre « À traiter » et « Pour info »."],
        exemple: true,
      },
      {
        cle: "point",
        route: "/accueil/point",
        cible: "point",
        titre: "Le point avec toi",
        utilite: "Un bilan de chaque activité, à relire de temps en temps pour décider quoi corriger.",
        gestes: ["Ouvre le cycle d'une activité depuis sa ligne, ou parles-en avec Cultisia."],
        exemple: true,
      },
    ],
  },
  {
    cle: "projets",
    nom: "Projets",
    parcours: SIMULER,
    etapes: [
      {
        cle: "explorer",
        route: "/explorer",
        cible: "explorer",
        titre: "Comparer des filières avant de choisir",
        utilite: "Tomate, maïs, poulet de chair, tilapia, gari… Des ordres de grandeur calculés, pour écarter les mauvaises idées tôt.",
        gestes: ["Coche jusqu'à trois filières et compare-les."],
      },
      {
        cle: "simulateur",
        route: "/cultiplan",
        cible: "simulateur",
        titre: "Simuler ton projet en discutant",
        utilite: "Tu décris ton idée, Cultisia pose les questions utiles, et le moteur de calcul fait les chiffres.",
        gestes: ["Réponds avec tes mots : lieu, surface, produit, argent disponible.", "Une simulation est gratuite par compte : prends le temps de la remplir."],
      },
      {
        cle: "resultats",
        route: "/projets",
        titre: "Ce que te donne une simulation",
        utilite: "Les chiffres à retenir et l'argent à trouver, la faisabilité, ce qui se passe si le prix baisse, les besoins de ta famille, le plan de financement et un bilan de santé du projet.",
        gestes: ["Lis d'abord les trois chiffres, puis « Et si ça tourne mal ? » avant de t'engager."],
      },
      {
        cle: "plans",
        route: "/projets",
        cible: "projets-plans",
        titre: "Tous tes plans au même endroit",
        utilite: "Chaque simulation est gardée avec ses chiffres, son financeur et ses points d'attention.",
        gestes: ["Rouvre un plan pour le corriger ou le faire varier."],
      },
    ],
  },
  {
    cle: "gestion",
    nom: "Gestion",
    parcours: PRODUIRE,
    etapes: [
      {
        cle: "vue",
        route: "/gestion",
        cible: "gestion-resume",
        titre: "Toute ta production sur un écran",
        utilite: "Cycles en cours, tâches qui restent, budget engagé, alertes et stocks.",
        gestes: ["Utilise « Outils du quotidien », juste dessous, pour ouvrir chaque rubrique."],
        exemple: true,
      },
      {
        cle: "cycle",
        route: CYCLE_EXEMPLE,
        cible: "cycle-actions",
        titre: "Un cycle : ta campagne, ta bande ou ta fournée",
        utilite: "C'est le cœur du suivi : où tu en es, ce que tu as dépensé, la prochaine chose à faire et ce que tu as vendu.",
        gestes: ["« Noter une opération » pour une dépense ou une vente.", "« Budget » pour ajuster ce qui était prévu."],
        exemple: true,
      },
      {
        cle: "cycle-vues",
        route: CYCLE_EXEMPLE,
        cible: "cycle-vues",
        titre: "La même campagne, cinq façons de la voir",
        utilite: "Par phases, en tableau Kanban, en calendrier, en tableur, ou le prévu contre le réel.",
        gestes: ["Touche une tâche pour la marquer faite ou l'ouvrir."],
        exemple: true,
      },
      {
        cle: "journal",
        route: "/gestion/journal",
        cible: "journal-saisie",
        titre: "Noter ce qui se passe, au fur et à mesure",
        utilite: "Dépense, recette ou observation. C'est ce qui rend tous les autres chiffres justes.",
        gestes: ["Choisis le type, le cycle et la ligne du budget, écris quelques mots et le montant, puis Enregistrer."],
        exemple: true,
      },
      {
        cle: "ressources",
        route: "/gestion/ressources",
        cible: "ressources",
        titre: "Stocks, matériel et animaux",
        utilite: "Ce que tu possèdes, et un signal quand un stock passe sous le seuil.",
        gestes: ["Regarde « À commander » avant d'aller acheter."],
        exemple: true,
      },
      {
        cle: "equipe",
        route: "/gestion/equipe",
        cible: "equipe",
        titre: "Ton équipe et ce que chacun voit",
        utilite: "Invite les personnes qui travaillent avec toi et choisis leur poste : chacun ne voit que ce qui le concerne.",
        gestes: ["« Inviter quelqu'un », puis partage le lien d'invitation."],
        exemple: true,
      },
      {
        cle: "finances",
        route: "/gestion/finances",
        cible: "finances",
        titre: "L'argent disponible",
        utilite: "Tes comptes, tes crédits à rembourser, et si tu as de quoi finir tes activités.",
        gestes: ["Commence par « Saisir le solde de départ » de ta caisse."],
        exemple: true,
      },
      {
        cle: "terrain",
        route: "/gestion/terrain",
        cible: "terrain",
        titre: "Terrain et météo",
        utilite: "La météo et les mesures de tes sites, et la carte de tes parcelles.",
        gestes: ["Ouvre « Carte et fiches des parcelles » pour dessiner un contour."],
        exemple: true,
      },
      {
        cle: "activites",
        route: "/gestion/activites",
        cible: "activites",
        titre: "Choisir combien Cultiso t'accompagne",
        utilite: "Pour chaque activité : Guidé (pas à pas), Assisté ou Autonome.",
        gestes: ["Change de niveau quand tu veux : tes données ne bougent pas."],
        exemple: true,
      },
      {
        cle: "parametres",
        route: "/gestion/parametres",
        cible: "parametres",
        titre: "Régler ton entreprise",
        utilite: "Sites, activités, équipe et alertes : tout ce qui décrit ton entreprise.",
        gestes: ["Passe d'un onglet à l'autre ; rien ne change tant que tu n'enregistres pas."],
        exemple: true,
      },
    ],
  },
  {
    cle: "marche",
    nom: "Marché",
    parcours: TOUS,
    etapes: [
      {
        cle: "prix",
        route: "/marche/prix",
        cible: "prix",
        titre: "Les prix relevés sur les marchés",
        utilite: "Regarde le prix avant de vendre ou de prévoir une recette. Chaque relevé indique sa date et son lieu.",
        gestes: ["Filtre par produit ou par marché."],
      },
      {
        cle: "proposer",
        route: "/marche/prix/proposer",
        cible: "proposer-prix",
        titre: "Partager un prix que tu as vu",
        utilite: "Tes relevés aident tout le monde. Ils sont relus avant d'être publiés.",
        gestes: ["Choisis le produit, écris le prix au kilo, puis « Proposer ce prix »."],
        exemple: true,
      },
    ],
  },
  {
    cle: "aide",
    nom: "Cultisia et experts",
    parcours: TOUS,
    etapes: [
      {
        cle: "cultisia",
        route: "/cultisia",
        cible: "cultisia",
        titre: "Cultisia, ton assistante",
        utilite: "Elle répond sur l'agronomie et t'aide à chiffrer un projet. Tu la retrouves sur tous les écrans.",
        gestes: ["Pose ta question simplement, ou pars d'un des exemples.", "Elle peut se tromper : vérifie ce qui engage de l'argent ou un traitement."],
      },
      {
        cle: "experts",
        route: "/experts",
        cible: "experts",
        titre: "Demander à un expert",
        utilite: "Pour un doute technique ou pour faire vérifier un dossier par une personne.",
        gestes: ["« Demander un expert », décris ta question ; ton dossier peut être joint."],
      },
    ],
  },
  {
    cle: "compte",
    nom: "Ton compte",
    parcours: TOUS,
    etapes: [
      {
        cle: "compte",
        route: "/compte",
        cible: "compte",
        titre: "Ton profil et tes réglages",
        utilite: "Nom, apparence claire ou sombre, notifications, abonnement et crédits.",
        gestes: ["Cette visite se rejoue d'ici, ou depuis le menu à tes initiales en haut à droite."],
      },
    ],
  },
];

export const PARCOURS: Record<CleParcours, { titre: string; texte: string }> = {
  projet: { titre: "J'ai une idée de projet", texte: "Comparer des filières, simuler, voir si ça tient et trouver le financement." },
  exploitation: { titre: "Je produis déjà", texte: "Suivre tes cycles, tes tâches, tes dépenses, tes stocks et ton équipe." },
  tout: { titre: "Tout découvrir", texte: "Tous les écrans, de la simulation à la gestion quotidienne." },
};

export interface EtapeDuParcours extends Etape {
  chapitre: string;
  chapitreCle: string;
}

export function etapesDuParcours(parcours: CleParcours): EtapeDuParcours[] {
  return CHAPITRES.filter((c) => c.parcours.includes(parcours)).flatMap((c) => c.etapes.map((e) => ({ ...e, chapitre: c.nom, chapitreCle: c.cle })));
}

/** Durée annoncée : une quinzaine de secondes par étape. */
export const dureeMinutes = (parcours: CleParcours): number => Math.max(1, Math.round((etapesDuParcours(parcours).length * 15) / 60));
