/**
 * Fiches par activité : des repères pour décider, pas des promesses. Aucun bénéfice annoncé : il dépend du prix, du
 * rendement et du lieu, c'est le rôle de la simulation.
 */
import type { ClePhoto } from "./photos";

export interface FicheFiliere {
  slug: string; nom: string; famille: "Cultures" | "Élevage et poisson" | "Transformation"; photo: ClePhoto; position?: string;
  accroche: string; texte: string; cycle: string; premiereDepense: string; momentCle: string; vente: string;
  risques: { titre: string; texte: string }[]; questions: string[]; solution: string; articles: string[];
}

export const FILIERES: FicheFiliere[] = [
  { slug: "tomate", nom: "Tomate", famille: "Cultures", photo: "tomates",
    accroche: "Elle paie vite. Elle pourrit vite aussi.",
    texte: "La tomate attire parce que la récolte arrive en quelques mois. Mais le même bol peut valoir le double ou la moitié selon la semaine, et une tomate ne s'attend pas.",
    cycle: "3 à 4 mois, pépinière comprise", premiereDepense: "L'eau, la main-d'œuvre et la protection des plants", momentCle: "La mise en pépinière : elle fixe la date de récolte, donc le prix", vente: "En quelques jours, sans stockage possible au village",
    risques: [{ titre: "Le prix s'effondre", texte: "Quand tout le monde récolte en même temps, le marché déborde. Vise une date de récolte, pas seulement une date de semis." }, { titre: "Une maladie passe", texte: "Certaines restent dans le sol. Demande ce qui a été cultivé sur la parcelle avant toi." }, { titre: "L'eau manque", texte: "Quelques jours sans arrosage au moment des fleurs, et une partie de la récolte est perdue." }],
    questions: ["As-tu l'eau jusqu'à la dernière cueillette ?", "Qui achète, et à quel prix la même semaine l'an dernier ?", "Peux-tu cueillir et transporter en deux jours ?"], solution: "cultures", articles: ["calculer-son-prix-minimum"] },
  { slug: "mais", nom: "Maïs", famille: "Cultures", photo: "epis-mais",
    accroche: "Tout le monde en fait. Peu de gens le comptent.",
    texte: "Le maïs se vend partout et se garde plusieurs mois. Son résultat dépend surtout de deux choses : le rendement que tu obtiens vraiment et le mois où tu vends.",
    cycle: "3 à 4 mois selon la variété", premiereDepense: "Le labour, l'engrais et le sarclage", momentCle: "L'installation des pluies : semer trop tôt oblige souvent à ressemer", vente: "À la récolte, ou plus tard si le grain est sec et protégé",
    risques: [{ titre: "Une moyenne trompeuse", texte: "Le rendement d'un champ bien suivi n'est pas celui de la région. Pars d'un chiffre bas." }, { titre: "Le grain mal séché", texte: "Il moisit ou s'abîme en magasin. Attendre un meilleur prix ne sert à rien si le grain se perd." }, { titre: "Vendre trop tôt", texte: "La caisse vide pousse à vendre à la récolte, quand le prix est souvent au plus bas." }],
    questions: ["Quel rendement as-tu obtenu les trois dernières années ?", "Où garder les sacs, et combien de temps ?", "De quel argent vivras-tu si tu attends pour vendre ?"], solution: "cultures", articles: ["rendement-mais-togo-chiffres-reels", "quand-vendre-son-mais-togo"] },
  { slug: "soja", nom: "Soja", famille: "Cultures", photo: "soja-sac",
    accroche: "Moins d'engrais, mais un acheteur à trouver d'abord.",
    texte: "Le soja demande peu d'engrais et laisse un sol en meilleur état. En face, le marché passe par des acheteurs et des usines : renseigne-toi avant de semer.",
    cycle: "3 à 4 mois", premiereDepense: "La semence, le labour et le sarclage", momentCle: "La récolte : trop tard, les gousses s'ouvrent au champ", vente: "À un acheteur, une coopérative ou une usine",
    risques: [{ titre: "Une semence qui lève mal", texte: "Le soja perd vite sa force de germination. Fais un essai de levée avant d'acheter tout ton besoin." }, { titre: "Un seul acheteur", texte: "S'il se retire, tu n'as plus de prix. Cherche-en deux." }, { titre: "Un sarclage en retard", texte: "Les premières semaines décident. Le soja supporte mal les herbes." }],
    questions: ["Qui achète dans ta zone, et avec quel poids minimum ?", "As-tu testé la levée de ta semence ?", "Qui sera là pour récolter à la bonne date ?"], solution: "cultures", articles: ["soja-ou-mais-comment-choisir"] },
  { slug: "riz", nom: "Riz", famille: "Cultures", photo: "champ-riz",
    accroche: "La valeur est dans le décorticage autant que dans le champ.",
    texte: "Le riz demande de l'eau maîtrisée et du travail bien placé. Vendu en paddy ou en riz blanc, ce n'est ni le même prix ni le même métier.",
    cycle: "4 à 5 mois selon la variété", premiereDepense: "La préparation du sol, le repiquage et l'eau", momentCle: "La récolte et le séchage : ils décident des brisures", vente: "En paddy à la récolte, ou décortiqué si tu as accès à une machine",
    risques: [{ titre: "L'eau mal tenue", texte: "Trop ou pas assez, au mauvais moment, et le rendement chute." }, { titre: "Des grains cassés", texte: "Un paddy séché trop vite se brise au décorticage et se vend moins cher." }, { titre: "Les oiseaux", texte: "En fin de cycle, il faut quelqu'un au champ." }],
    questions: ["L'eau est-elle maîtrisée, ou dépends-tu de la pluie ?", "Combien coûte le décorticage près de chez toi ?", "Combien de riz blanc obtiens-tu pour 100 kg de paddy ?"], solution: "cultures", articles: ["pluie-ville-par-ville-quand-semer"] },
  { slug: "manioc", nom: "Manioc", famille: "Cultures", photo: "champ-manioc", position: "48% 40%",
    accroche: "Il attend dans le sol. Pas dans le sac.",
    texte: "Le manioc supporte un sol pauvre et te laisse choisir ta date de récolte. Une fois arraché, il s'abîme en deux ou trois jours : la vente ou la râpe doit être prête.",
    cycle: "10 à 18 mois", premiereDepense: "Les boutures, le buttage et les sarclages", momentCle: "Le choix de boutures saines : une maladie se plante avec elles", vente: "Frais dans les trois jours, ou transformé en gari, en cossettes ou en amidon",
    risques: [{ titre: "L'argent immobilisé", texte: "Un an sans recette, c'est long. Prévois une culture courte à côté." }, { titre: "Des boutures malades", texte: "Prends-les sur des plants vigoureux que tu as vus." }, { titre: "Un arrachage sans acheteur", texte: "N'arrache que ce qui part." }],
    questions: ["Qui achète les racines, et qui paie le transport ?", "Y a-t-il une râpe à moins d'une heure ?", "De quoi vivras-tu pendant l'attente ?"], solution: "cultures", articles: ["gari-cout-de-revient-au-kilo"] },
  { slug: "igname", nom: "Igname", famille: "Cultures", photo: "ignames-brouette", position: "50% 60%",
    accroche: "Une bonne récolte commence par un gros achat de semenceaux.",
    texte: "L'igname se vend bien et se garde quelques mois. Mais les semenceaux et le buttage demandent beaucoup d'argent et de bras dès le départ.",
    cycle: "7 à 10 mois", premiereDepense: "Les semenceaux et le buttage", momentCle: "La plantation : un semenceau faible ne rattrape rien", vente: "Au tubercule ou au tas, au fil des semaines",
    risques: [{ titre: "Le prix des semenceaux", texte: "C'est souvent la première dépense. Garde une partie de ta récolte pour la saison suivante." }, { titre: "Des tubercules blessés", texte: "Un coup de houe, et l'igname ne se garde plus." }, { titre: "La main-d'œuvre", texte: "Le buttage arrive quand tout le monde cherche des bras." }],
    questions: ["Achètes-tu tes semenceaux ou en gardes-tu ?", "Qui fait les buttes, et à quel prix ?", "Où garder les tubercules à l'ombre et au sec ?"], solution: "cultures", articles: ["calculer-son-prix-minimum"] },
  { slug: "oignon", nom: "Oignon", famille: "Cultures", photo: "champ-rangs",
    accroche: "Celui qui sait le garder choisit son prix.",
    texte: "L'oignon demande de l'eau, de la patience et un vrai séchage. Bien conservé, il se vend hors saison. Mal séché, il pourrit en tas.",
    cycle: "4 à 5 mois, pépinière comprise", premiereDepense: "La semence, l'eau et le repiquage", momentCle: "L'arrêt de l'arrosage avant la récolte, pour que le bulbe se garde", vente: "À la récolte ou après quelques mois de conservation",
    risques: [{ titre: "Une semence chère ou vieille", texte: "Achète un sachet daté, chez un vendeur que tu peux retrouver." }, { titre: "La pourriture", texte: "Un bulbe récolté mouillé contamine les autres." }, { titre: "Un rendement trop optimiste", texte: "Une première saison donne rarement ce que promet le sachet." }],
    questions: ["As-tu un abri aéré pour sécher ?", "Combien de bulbes acceptes-tu de perdre en magasin ?", "Quel est le prix deux mois après la récolte ?"], solution: "cultures", articles: ["vendre-ici-ou-ailleurs-comparer-les-marches"] },
  { slug: "poulets-de-chair", nom: "Poulets de chair", famille: "Élevage et poisson", photo: "poules-batiment",
    accroche: "Six à sept semaines, et chaque jour de retard coûte de l'aliment.",
    texte: "La bande est courte, l'argent tourne vite. Mais l'aliment pèse près de la moitié du coût, et un poulet qui attend son acheteur continue de manger.",
    cycle: "6 à 7 semaines, puis deux semaines de vide", premiereDepense: "Les poussins et l'aliment, à payer avant la première vente", momentCle: "Les dix premiers jours : chaleur, eau propre, surveillance", vente: "En quelques jours, idéalement réservée avant l'arrivée des poussins",
    risques: [{ titre: "La mortalité", texte: "Quelques points de plus suffisent à effacer une bonne part du gain." }, { titre: "Le retard de vente", texte: "Passé le bon poids, l'aliment coûte plus que ce que le poulet prend." }, { titre: "La chaleur", texte: "Aux heures chaudes, l'air et l'eau fraîche comptent plus que l'aliment." }],
    questions: ["Qui a déjà réservé tes poulets ?", "Peux-tu payer tout l'aliment avant de vendre ?", "Quel vétérinaire peux-tu appeler le jour même ?"], solution: "elevage", articles: ["poulets-de-chair-500-sujets-calcul"] },
  { slug: "tilapia", nom: "Tilapia", famille: "Élevage et poisson", photo: "pecheur", position: "60% 12%",
    accroche: "Calcule l'aliment avant de creuser l'étang.",
    texte: "Le poisson se vend bien. Pourtant, avec un aliment acheté cher, un étang peut perdre de l'argent sans qu'aucun poisson meure.",
    cycle: "5 à 7 mois, de l'alevin à la pêche", premiereDepense: "L'étang, puis l'aliment tout au long du cycle", momentCle: "Le choix de l'aliment et la quantité donnée chaque jour", vente: "Frais, le jour de la pêche, ou fumé",
    risques: [{ titre: "L'aliment trop cher", texte: "C'est lui qui décide du résultat. Compte les kilos d'aliment nécessaires pour un kilo de poisson." }, { titre: "L'eau", texte: "Un étang qui fuit ou une eau sans oxygène, et le cycle est compromis." }, { titre: "Des alevins mélangés", texte: "S'ils se reproduisent dans l'étang, tu nourris des petits au lieu d'engraisser." }],
    questions: ["À combien te revient un kilo d'aliment livré ?", "L'eau reste-t-elle toute l'année ?", "Qui achète 200 kg de poisson le même jour ?"], solution: "pisciculture", articles: ["tilapia-calculer-avant-de-creuser"] },
  { slug: "gari", nom: "Gari", famille: "Transformation", photo: "champ-manioc",
    accroche: "Le manioc coûte peu. Le travail, beaucoup.",
    texte: "Transformer évite de perdre des racines et ouvre des mois de vente. Le vrai coût se cache dans la main-d'œuvre, le bois et le rendement de chaque fournée.",
    cycle: "3 à 5 jours par fournée", premiereDepense: "Les racines et la main-d'œuvre", momentCle: "Le pressage et la cuisson : ils décident du goût et de la conservation", vente: "Au bol ou au sac, pendant plusieurs mois",
    risques: [{ titre: "Un rendement qui baisse", texte: "En saison des pluies, les racines sont plus pleines d'eau. Pèse à l'entrée et à la sortie." }, { titre: "Un travail oublié", texte: "Si tu ne comptes pas tes journées, tu crois gagner alors que tu te paies à peine." }, { titre: "Un gari humide", texte: "Il moisit dans le sac et te fait perdre un client." }],
    questions: ["Combien de kilos de gari pour 100 kg de racines ?", "Combien de journées de travail par fournée ?", "Quel est ton coût pour un kilo, emballage compris ?"], solution: "transformation", articles: ["gari-cout-de-revient-au-kilo"] },
];
