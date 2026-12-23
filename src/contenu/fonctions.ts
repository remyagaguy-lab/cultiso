/** Tout ce que fait Cultiso, espace par espace. « bientot » : annoncé, pas encore ouvert. */
export interface Fonction { nom: string; texte: string; bientot?: boolean }
export interface GroupeFonctions { cle: string; nom: string; href: string; items: Fonction[] }

export const FONCTIONS: GroupeFonctions[] = [
  { cle: "projets", nom: "Projets", href: "/produits/projets", items: [
    { nom: "Simulation d'un projet", texte: "Choisis une activité et une taille : tu obtiens l'argent à réunir, les dépenses et ce qui reste." },
    { nom: "Trois années possibles", texte: "Mauvaise année, année réaliste, bonne année, côte à côte." },
    { nom: "Comparaison d'activités", texte: "Deux activités face à face, à la même taille." },
    { nom: "Plan d'affaires", texte: "Marché, production, argent en caisse et financement, avec les chiffres de ta simulation." },
    { nom: "Export en PDF", texte: "Un dossier propre, à imprimer ou à envoyer." },
    { nom: "L'origine des chiffres", texte: "Référence, estimation ou saisie : c'est écrit à côté du montant." },
  ] },
  { cle: "gestion", nom: "Gestion", href: "/produits/gestion", items: [
    { nom: "Campagnes et cycles", texte: "Chaque activité avance avec ses étapes et ses dates." },
    { nom: "Dépenses et ventes", texte: "Notées une fois, rangées dans la bonne activité." },
    { nom: "Prévu et réel", texte: "Ton plan reste affiché à côté de ce que tu dépenses." },
    { nom: "Stocks", texte: "Les entrées, les sorties, ce qui reste et quand racheter." },
    { nom: "Caisse", texte: "Ce qu'il y a en caisse et ce qui doit sortir." },
    { nom: "Équipe et accès", texte: "Un poste par personne, et seulement ce qui la concerne." },
    { nom: "Suivi des bandes et des étangs", texte: "Effectif, aliment, soins et résultat du lot." },
    { nom: "Sol et variétés par canton", texte: "Au Togo : caractéristiques du sol et variétés adaptées." },
    { nom: "Météo de la parcelle", texte: "Les conditions du lieu où tu produis." },
    { nom: "Commerce en ligne", texte: "Commandes et livraisons reliées à ton stock.", bientot: true },
  ] },
  { cle: "accueil", nom: "Accueil", href: "/produits/accueil", items: [
    { nom: "Tâches du jour", texte: "Les retards remontent en premier." },
    { nom: "Décisions à prendre", texte: "Une dépense de l'équipe attend ton accord avant de compter." },
    { nom: "Alertes", texte: "Un stock bas, une échéance, un retard : tu le sais à temps." },
  ] },
  { cle: "cultisia", nom: "Cultisia", href: "/intelligence", items: [
    { nom: "Questions agricoles", texte: "Culture, élevage, sol, maladies, gestion : onze domaines." },
    { nom: "Sources affichées", texte: "Les documents utilisés sont indiqués sous la réponse." },
    { nom: "Lecture de tes chiffres", texte: "Budget, tâches et prix, selon les accès de ton poste." },
    { nom: "Saisie à la voix", texte: "Tu dictes une dépense, elle la prépare, tu confirmes." },
  ] },
  { cle: "marche", nom: "Marché", href: "/produits/marche", items: [
    { nom: "Cours des prix", texte: "Les relevés par produit, par ville et par date. Sans compte." },
    { nom: "Prix minimum", texte: "Le prix en dessous duquel ta campagne perd de l'argent." },
    { nom: "Vendre sa récolte", texte: "Publier une offre et recevoir des demandes.", bientot: true },
    { nom: "Acheter ses semences, son engrais, son aliment", texte: "Comparer des vendeurs et commander.", bientot: true },
    { nom: "Livraison par des partenaires", texte: "Un transporteur proposé au moment de la vente.", bientot: true },
  ] },
  { cle: "experts", nom: "Experts", href: "/produits/experts", items: [
    { nom: "Dossier préparé", texte: "Cultisia résume ta situation, tu relis avant l'envoi." },
    { nom: "Relecture d'un plan", texte: "Un expert vérifie rendement, prix, dépenses et calendrier." },
  ] },
  { cle: "partout", nom: "Partout", href: "/application-mobile", items: [
    { nom: "Sur téléphone", texte: "Dans le navigateur, sans installation." },
    { nom: "Clair ou sombre", texte: "L'affichage suit ton réglage." },
    { nom: "Partage maîtrisé", texte: "Tu ouvres un accès à un partenaire, tu le retires quand tu veux." },
    { nom: "Application Android", texte: "En préparation.", bientot: true },
  ] },
];
