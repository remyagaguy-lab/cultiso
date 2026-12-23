import type { ReactNode } from "react";
import { Morceau } from "@/components/site/Ecrans";
import type { Rangee } from "@/components/site/Blocs";

export interface PageSolution {
  slug: string; nom: string; groupe: "filiere" | "situation"; resume: string;
  titre: string; texte: string; photo?: { src: string; alt: string }; visuel?: ReactNode;
  rangees: Rangee[]; questionsCultisia: string[]; fin: string;
}

export const SOLUTIONS: PageSolution[] = [
  {
    slug: "cultures", nom: "Cultures et maraîchage", groupe: "filiere", resume: "De la pépinière à la récolte, parcelle par parcelle.",
    titre: "Suis tes parcelles, de la semence à la vente.",
    texte: "Maïs, soja, tomate, piment, oignon : tu sais ce qui a été fait, ce qui reste à faire et ce qu'il te faut.",
    photo: { src: "/images/site/maraicher-640.webp", alt: "Travailleurs agricoles dans un champ de légumes" },
    rangees: [
      { titre: "Choisis la bonne culture", texte: "Compare deux cultures sur la même surface avant d'acheter la première semence.", visuel: <Morceau cle="comparer" /> },
      { titre: "Pars de ton sol", texte: "Au Togo, ton canton te donne les caractéristiques du sol et des variétés adaptées, avec l'engrais conseillé.", visuel: <Morceau cle="sol" /> },
      { titre: "Garde le budget en vue", texte: "Le désherbage coûte plus que prévu ? Tu le vois la semaine même.", visuel: <Morceau cle="planreel" /> },
    ],
    questionsCultisia: ["Quand installer ma pépinière de tomate ?", "Pourquoi les feuilles du bas jaunissent ?", "Quel engrais au deuxième sarclage du maïs ?"],
    fin: "Ta prochaine saison se prépare maintenant.",
  },
  {
    slug: "elevage", nom: "Élevage", groupe: "filiere", resume: "Chaque lot, son aliment, ses soins, ses ventes.",
    titre: "Des bêtes bien suivies, du premier jour à la vente.",
    texte: "Poulets de chair, pondeuses, petits ruminants : l'aliment, l'eau, les soins et les ventes de chaque lot sont suivis au même endroit.",
    photo: { src: "/images/site/oeufs-plateau-640.webp", alt: "Plateaux d'œufs prêts à la vente" },
    rangees: [
      { titre: "Chaque jour a sa tâche", texte: "Aliment, eau, vaccins, pesée : le calendrier de la bande devient la liste du matin.", visuel: <Morceau cle="tachesVolaille" /> },
      { titre: "L'aliment ne manque plus", texte: "C'est ta plus grosse dépense. Suis les sacs entrés, les sacs consommés et la date du prochain achat.", visuel: <Morceau cle="stocksVolaille" /> },
      { titre: "Un vétérinaire quand il le faut", texte: "Pour un traitement, Cultisia ne remplace pas un professionnel. Elle prépare ta demande et l'envoie avec ton accord.", visuel: <Morceau cle="expert" />, lien: { href: "/produits/experts", label: "Voir les experts" } },
    ],
    questionsCultisia: ["Combien d'aliment pour 500 poulets à trois semaines ?", "Mes poules pondent moins, que vérifier ?", "À quel âge vendre mes poulets ?"],
    fin: "La prochaine bande, tu la lances avec un plan.",
  },
  {
    slug: "pisciculture", nom: "Pisciculture", groupe: "filiere", resume: "Tes étangs, ton aliment, ta date de pêche.",
    titre: "Tes étangs, ton aliment, ta pêche : tout est suivi.",
    texte: "Du premier alevin au jour de la pêche, tu sais ce que tu as mis dans l'eau et ce que tu peux en attendre.",
    visuel: <Morceau cle="stocksEtang" />,
    rangees: [
      { titre: "Simule avant de creuser", texte: "Un étang coûte cher à construire. Calcule d'abord l'argent à réunir et le temps pour le récupérer.", visuel: <Morceau cle="projetEtang" /> },
      { titre: "Un cycle, étape par étape", texte: "Mise en charge, nourrissage, contrôle, pêche : chaque étape a sa date et son responsable.", visuel: <Morceau cle="tachesEtang" /> },
    ],
    questionsCultisia: ["Combien d'alevins de tilapia dans mon étang ?", "L'eau devient verte, que faire ?", "Quand prévoir la pêche ?"],
    fin: "Calcule d'abord. Creuse ensuite.",
  },
  {
    slug: "transformation", nom: "Transformation", groupe: "filiere", resume: "Chaque fournée, de la matière au produit fini.",
    titre: "De la matière au produit fini, garde la main.",
    texte: "Gari, huile, jus, farine : suis chaque fournée, ce qui entre, ce qui sort, et ce que ça te coûte vraiment.",
    photo: { src: "/images/site/champ-manioc-640.webp", alt: "Chips de manioc" },
    rangees: [
      { titre: "Ce qui entre, ce qui sort", texte: "Note la matière achetée et le produit obtenu. Tu vois si une fournée a moins bien rendu que les autres.", visuel: <Morceau cle="lotGari" /> },
      { titre: "Un prix de vente qui couvre tout", texte: "Tu connais le niveau de vente où tes dépenses sont payées. Ta négociation commence là.", visuel: <Morceau cle="seuil" /> },
      { titre: "Achète au bon moment", texte: "Suis le prix de ta matière première sur les marchés, ville par ville.", visuel: <Morceau cle="prix" />, lien: { href: "/cours-des-prix", label: "Voir les prix" } },
    ],
    questionsCultisia: ["Mon gari rend moins que d'habitude, pourquoi ?", "À quel prix vendre pour couvrir mes frais ?", "Comment mieux conserver mon jus ?"],
    fin: "Un bon prix se prépare avant la vente.",
  },
  {
    slug: "porteurs-de-projet", nom: "Porteurs de projet", groupe: "situation", resume: "Savoir si l'idée tient avant d'investir.",
    titre: "Ton idée est bonne. Voyons si elle tient.",
    texte: "Tu as un terrain, une envie, un peu d'épargne. Vérifie ton projet avant d'y mettre ton argent ou celui de ta famille.",
    visuel: <Morceau cle="scenarios" />,
    rangees: [
      { titre: "Trouve l'activité qui te va", texte: "Compare l'argent à réunir, la durée et le risque. L'activité dont tout le monde parle n'est pas toujours la tienne.", visuel: <Morceau cle="comparer" /> },
      { titre: "Présente un dossier solide", texte: "Tes calculs deviennent un plan d'affaires. Tu arrives devant la banque avec des réponses.", visuel: <Morceau cle="dossier" /> },
      { titre: "Fais-le relire", texte: "Un expert vérifie tes chiffres de départ et te dit ce qui ne tient pas.", visuel: <Morceau cle="expert" /> },
    ],
    questionsCultisia: ["Avec un hectare, par quoi commencer ?", "Combien faut-il pour 500 poulets ?", "Que va me demander la banque ?"],
    fin: "Commence par le calcul. Le terrain attendra une heure.",
  },
  {
    slug: "exploitants", nom: "Exploitants", groupe: "situation", resume: "Suivre le travail, l'équipe et les ventes.",
    titre: "Tu ne peux pas être partout. Cultiso t'aide à suivre.",
    texte: "Champs, bêtes, étangs, atelier : vois le travail fait, ce qui manque et ce que chaque activité te laisse.",
    visuel: <Morceau cle="equipe" />,
    rangees: [
      { titre: "Délègue sans perdre le fil", texte: "Ton équipe reçoit ses tâches et note ce qui est fait. Tu gardes la vue d'ensemble, même quand tu n'es pas sur place.", visuel: <Morceau cle="equipe" /> },
      { titre: "Demande où tu en es", texte: "« Est-ce que je tiens mon budget ? » Cultisia répond avec tes propres chiffres.", visuel: <Morceau cle="lecture" />, lien: { href: "/intelligence", label: "Découvrir Cultisia" } },
      { titre: "Vends en connaissant ton prix minimum", texte: "Tu sais à partir de quel prix tu gagnes de l'argent. L'acheteur, lui, ne le sait pas.", visuel: <Morceau cle="seuil" /> },
    ],
    questionsCultisia: ["Est-ce que je tiens mon budget ?", "Quelle activité m'a le plus rapporté ?", "Note 36 000 francs d'engrais."],
    fin: "Pars une journée. Ta ferme continue.",
  },
  {
    slug: "cooperatives", nom: "Coopératives", groupe: "situation", resume: "Les membres, le magasin et la caisse, ensemble.",
    titre: "Une coopérative où chacun sait où on en est.",
    texte: "Le bureau, le magasin et les équipes de terrain voient la même chose. En réunion, on discute de la suite, pas de qui a raison.",
    visuel: <Morceau cle="equipeCoop" />,
    rangees: [
      { titre: "Chacun son rôle, chacun son accès", texte: "Celui qui tient le magasin note les stocks. Celui qui tient la caisse note l'argent. Le bureau voit l'ensemble.", visuel: <Morceau cle="stocks" /> },
      { titre: "Un budget commun, suivi ensemble", texte: "Le plan de la campagne reste visible à côté des dépenses. Les écarts se discutent tôt.", visuel: <Morceau cle="planreel" /> },
      { titre: "Un dossier pour le partenaire", texte: "Banque ou projet : prépare un document clair, avec des chiffres qui se suivent.", visuel: <Morceau cle="dossier" /> },
    ],
    questionsCultisia: ["Que reste-t-il en magasin ?", "Où en est le budget de la campagne ?", "Prépare les tâches de la semaine."],
    fin: "Tout le monde voit clair. On avance ensemble.",
  },
  {
    slug: "financeurs", nom: "Financeurs", groupe: "situation", resume: "Lire un dossier et suivre l'avancement.",
    titre: "Lis un dossier agricole, puis suis ce qu'il devient.",
    texte: "Pour les banques, la microfinance, les bailleurs et les ONG : des dossiers lisibles, et un suivi que l'entrepreneur accepte de partager.",
    visuel: <Morceau cle="dossier" />,
    rangees: [
      { titre: "L'origine de chaque chiffre", texte: "Référence, estimation ou déclaration de l'entrepreneur : tu sais ce que tu lis et ce qu'il reste à vérifier.", visuel: <Morceau cle="provenance" /> },
      { titre: "Le plan face au réel", texte: "Après l'accord, l'entrepreneur peut ouvrir son suivi : avancement, échéances, dépenses.", visuel: <Morceau cle="planreel" />, points: ["L'entrepreneur choisit ce qu'il partage", "Il peut retirer l'accès à tout moment", "Chaque consultation est enregistrée"] },
    ],
    questionsCultisia: ["Quels chiffres pèsent le plus dans ce dossier ?", "Que se passe-t-il si le prix baisse ?", "Quelles pièces manquent au dossier ?"],
    fin: "Parlons des projets agricoles que tu accompagnes.",
  },
];
