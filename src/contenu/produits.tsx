import type { ReactNode } from "react";
import { Morceau } from "@/components/site/Ecrans";
import type { Question, Rangee } from "@/components/site/Blocs";
import type { CleEcran } from "@/components/site/Ecrans";

export interface PageProduit {
  slug: string; nom: string; titre: string; texte: string; description: string;
  ecran?: CleEcran; visuel?: ReactNode; rangees: Rangee[]; plus?: string[]; questions: Question[]; fin: string;
}

export const PRODUITS: PageProduit[] = [
  {
    slug: "accueil", nom: "Accueil", ecran: "accueil",
    titre: "Ta journée commence déjà triée.",
    texte: "Ouvre Cultiso le matin : tu vois où en est l'exploitation, ce qui presse et ce qui attend ta décision.",
    description: "La vue d'ensemble de ton entreprise agricole : tâches du jour, alertes, décisions à prendre.",
    rangees: [
      { titre: "Les tâches du jour, pour chacun", texte: "Chaque personne voit ce qu'elle a à faire. Quand c'est fait, tu le sais sans appeler.", visuel: <Morceau cle="taches" />, points: ["Les retards remontent en premier", "Une tâche peut porter une note ou une photo"] },
      { titre: "Les décisions arrivent jusqu'à toi", texte: "Une dépense notée par l'équipe attend ton accord. Tu vérifies l'objet et le montant, tu confirmes.", visuel: <Morceau cle="accord" /> },
      { titre: "L'argent en clair", texte: "Tu vois ce qui est sorti et ce qui était prévu. Si une ligne dérape, tu le vois dès maintenant.", visuel: <Morceau cle="planreel" />, lien: { href: "/produits/gestion", label: "Voir Gestion" } },
    ],
    questions: [
      { q: "Que voit-on le premier jour ?", r: "Un espace vide et la première chose à faire : simuler un projet ou créer ton activité. Aucun chiffre inventé n'est affiché à ta place." },
      { q: "Mon équipe voit-elle mes finances ?", r: "Non, sauf si tu le décides. Chaque poste ouvre seulement ce dont la personne a besoin." },
    ],
    fin: "Demain matin, tu sauras par quoi commencer.",
  },
  {
    slug: "gestion", nom: "Gestion", ecran: "gestion",
    titre: "Tout ce qui se passe sur ta ferme, au même endroit.",
    texte: "Le travail de l'équipe, les bêtes, les parcelles, le magasin, les achats et les ventes. Tu notes une fois, tout se met à jour.",
    description: "Suivre ses campagnes, ses dépenses, ses stocks et son équipe, avec le prévu face au réel.",
    rangees: [
      { titre: "Une équipe où chacun a sa place", texte: "Tu invites tes responsables, ton équipe de terrain et ton comptable. Chacun voit ce qui le concerne.", visuel: <Morceau cle="equipe" /> },
      { titre: "Des stocks qui préviennent", texte: "Tu sais ce qui reste en magasin et quand il faudra racheter. Fini l'engrais qui manque le jour de l'épandage.", visuel: <Morceau cle="stocks" /> },
      { titre: "Le prévu face au réel, toute la saison", texte: "Ton plan reste affiché à côté de ce que tu dépenses vraiment. L'écart se voit en cours de campagne, pas à la fin.", visuel: <Morceau cle="planreel" />, points: ["Dépenses et ventes par activité", "Coût et résultat de chaque cycle"] },
      { titre: "Ton terrain, son sol, ses semences", texte: "Au Togo, tu choisis ton canton et tu retrouves les caractéristiques du sol, avec des variétés et l'engrais conseillé.", visuel: <Morceau cle="sol" /> },
    ],
    plus: ["Journal des opérations", "Calendrier de culture", "Météo de ta parcelle", "Suivi des bandes", "Achats et ventes", "Caisse", "Rôles et accès", "Alertes de retard", "Saisie par la voix"],
    questions: [
      { q: "Je note déjà tout dans un cahier. Pourquoi changer ?", r: "Le cahier garde les dépenses. Cultiso les additionne, les compare au prévu et te dit ce que la campagne te rapporte." },
      { q: "Puis-je suivre plusieurs activités ?", r: "Oui. Tomate, poulets et gari peuvent vivre dans la même entreprise, chacun avec ses étapes et son résultat." },
    ],
    fin: "Ta prochaine campagne mérite mieux qu'un cahier perdu.",
  },
  {
    slug: "projets", nom: "Projets", ecran: "projets",
    titre: "Une idée ? Vois si elle tient avant de te lancer.",
    texte: "Choisis une activité et une taille. Cultiso te montre ce qu'il faut réunir, combien de temps ça prend et ce qui peut mal tourner.",
    description: "Simuler un projet agricole, comparer les activités et préparer son plan d'affaires.",
    rangees: [
      { titre: "Trois années possibles, dont la mauvaise", texte: "Un bon projet doit résister à une mauvaise année. Tu vois les trois résultats côte à côte, avant de te lancer.", visuel: <Morceau cle="scenarios" /> },
      { titre: "Compare avant de choisir", texte: "Tomate ou piment ? Mets deux activités face à face, à la même taille, et regarde l'argent à réunir, le gain et le risque.", visuel: <Morceau cle="comparer" /> },
      { titre: "Un dossier que la banque peut lire", texte: "Ta simulation devient un plan d'affaires : marché, production, argent en caisse, financement. Tu le relis, puis tu l'exportes en PDF.", visuel: <Morceau cle="dossier" />, points: ["Les chiffres se suivent d'une page à l'autre", "Ce qui manque est signalé avant l'envoi"] },
      { titre: "Un expert relit ton plan", texte: "Tu peux demander à un expert de vérifier tes chiffres de départ avant de t'engager.", visuel: <Morceau cle="expert" />, lien: { href: "/produits/experts", label: "Voir les experts" } },
    ],
    questions: [
      { q: "D'où viennent les chiffres ?", r: "De références par activité, que tu ajustes avec tes propres prix. Chaque ligne indique si c'est une référence, une estimation ou ta saisie." },
      { q: "La simulation garantit-elle un résultat ?", r: "Non. Elle montre ce qui se passe si tes chiffres de départ sont justes, et ce que tu risques si elles ne le sont pas. La décision reste la tienne." },
      { q: "Est-ce que Cultiso obtient le crédit pour moi ?", r: "Non. Cultiso t'aide à présenter un dossier clair. L'accord dépend de la banque ou de l'institution." },
    ],
    fin: "Ta première simulation est offerte.",
  },
  {
    slug: "marche", nom: "Marché", ecran: "marche",
    titre: "Connais le prix avant de vendre.",
    texte: "Compare les prix relevés sur les marchés, ville par ville. L'achat et la vente en ligne ouvriront ensuite.",
    description: "Les prix agricoles relevés par produit et par ville, et bientôt l'achat et la vente.",
    rangees: [
      { titre: "Des prix relevés, datés, localisés", texte: "Un prix sans date ni lieu ne sert à rien. Ici, chaque relevé dit où, quand et dans quelle unité.", visuel: <Morceau cle="prix" />, lien: { href: "/cours-des-prix", label: "Voir les prix" } },
      { titre: "Ton prix minimum, calculé", texte: "Tu sais à partir de quel niveau de vente tes dépenses sont couvertes. En dessous, tu perds de l'argent.", visuel: <Morceau cle="seuil" /> },
    ],
    plus: ["Bientôt : vendre ta récolte", "Bientôt : acheter tes semences, ton engrais ou ton aliment", "Bientôt : se faire livrer par nos partenaires"],
    questions: [
      { q: "Faut-il un compte pour voir les prix ?", r: "Non. Les cours des prix sont en accès libre." },
      { q: "Quand pourrai-je vendre sur Cultiso ?", r: "L'ouverture est prévue en 2027. Les prix sont déjà disponibles." },
      { q: "Cultiso livre-t-il les produits ?", r: "Non. À l'ouverture, les livraisons seront assurées par des entreprises partenaires." },
    ],
    fin: "Arrive au marché avec ton prix en tête.",
  },
  {
    slug: "experts", nom: "Experts", visuel: <Morceau cle="expert" />,
    titre: "Certaines décisions demandent un œil humain.",
    texte: "Une maladie qui s'étend, une bête malade, un plan à relire, un doute sur une dose : pose la question à un expert, avec ton dossier déjà prêt.",
    description: "Demander l'avis d'un expert agricole avec un dossier préparé par Cultisia.",
    rangees: [
      { titre: "Tu n'expliques pas tout deux fois", texte: "Cultisia prépare le résumé avec ton activité, tes chiffres et tes observations. Tu relis et tu envoies.", visuel: <Morceau cle="question" /> },
      { titre: "Un plan vérifié par un expert Cultiso", texte: "Avant de t'engager, un expert regarde tes chiffres de départ : rendement, prix, dépenses, calendrier. Il te dit ce qui ne tient pas.", visuel: <Morceau cle="dossier" /> },
    ],
    questions: [
      { q: "Combien coûte l'avis d'un expert ?", r: "Il est facturé à part de l'abonnement, et le prix t'est donné avant l'envoi. Les tarifs ne sont pas encore publiés." },
      { q: "Qui voit mes informations ?", r: "Seulement l'expert à qui tu envoies ta demande, et seulement ce que tu as relu et accepté de joindre." },
    ],
    fin: "Pose la question avant de payer l'erreur.",
  },
];
