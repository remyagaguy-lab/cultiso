/**
 * Le fond des fiches par activité : comprendre, faire étape par étape, reconnaître un problème, compter.
 * Texte original de l'équipe. Aucune dose de produit : elles restent à valider par un expert. Les montants viennent du référentiel, marqués « Estimation ».
 */
export interface Etape { quand: string; titre: string; faire: string; pourquoi: string; signe: string }
export interface Ennemi { nom: string; signe: string; cause: string; geste: string }
export interface FicheProfonde {
  comprendre: string[]; etapes: Etape[]; ennemis: Ennemi[];
  erreurs: { avant: string; mieux: string }[];
  /** Code dans supabase/donnees/referentiel-depart.json. `echelle` multiplie une spéculation comptée à la tête. */
  calcul?: { code: string; base: string; echelle?: number; quantite: number; prix: number; unite: string; lecon: string };
  /** Sans estimation fiable : les devis à demander. */
  devis?: string[];
  verifier: string[]; sources: { titre: string; url?: string }[];
}

const IFDC_MAIS = { titre: "IFDC, fiche technique : stockage et conservation du maïs", url: "https://ifdc.org/wp-content/uploads/2019/07/FICHES-TECHNIQUE-2-STOCKAGE-ET-CONSERVATION-DU-MAI%CC%88S-STORAGE-AND-CONSERVATION-OF-MAIZE.pdf" };
const FAO_MANIOC = { titre: "FAO, Produire plus avec moins : le manioc", url: "https://www.fao.org/4/i3278f/i3278f.pdf" };

export const FICHES: Record<string, FicheProfonde> = {
  tomate: {
    comprendre: [
      "Une tomate, c'est surtout de l'eau. La plante boit peu au début, beaucoup quand elle fleurit et quand les fruits grossissent. Si l'eau vient par à-coups, les fruits se fendent ou noircissent par le bas.",
      "La chaleur compte autant. Quand les nuits restent très chaudes, beaucoup de fleurs tombent sans donner de fruit. C'est pour cela que la tomate est plus facile en saison fraîche, et plus chère en saison chaude et pluvieuse.",
      "Enfin, elle garde la mémoire du sol. Des maladies venues d'une ancienne tomate, d'un piment ou d'une aubergine peuvent y rester plusieurs années.",
    ],
    etapes: [
      { quand: "2 mois avant", titre: "Choisis la semaine de vente", faire: "Regarde les prix des années passées et parle à deux acheteurs. Compte ensuite à rebours pour trouver ta date de semis.", pourquoi: "Quinze jours de décalage changent parfois le prix plus que tout ton travail.", signe: "Tu peux dire : je récolte la troisième semaine de tel mois, pour telle personne." },
      { quand: "Semaines 1 à 3", titre: "Élève des plants courts et solides", faire: "Sème clair, sur une planche ou en godets, sous un voile fin. Arrose le matin. Les derniers jours, réduis l'ombre et l'eau.", pourquoi: "Un plant long et pâle casse au repiquage. Le voile écarte les mouches blanches, qui transportent des virus.", signe: "Tige épaisse comme un crayon fin, 15 à 20 cm, feuilles vert franc." },
      { quand: "Semaine 4", titre: "Repique le soir", faire: "Arrose le trou, enterre la tige jusqu'aux premières feuilles, tasse avec la main. Laisse assez de place pour que l'air passe entre les plants.", pourquoi: "La tige enterrée fait de nouvelles racines. L'air sèche les feuilles, et les champignons aiment les feuilles mouillées.", signe: "Le troisième matin, les plants se tiennent droits avant le lever du soleil." },
      { quand: "Semaines 5 à 7", titre: "Tuteure et paille", faire: "Attache chaque plant sans serrer. Couvre le sol de paille sèche. Enlève les feuilles qui touchent la terre.", pourquoi: "La pluie fait rebondir la terre, et les maladies avec. La paille arrête les éclaboussures et garde l'eau.", signe: "Aucune feuille ne touche le sol après une pluie." },
      { quand: "Semaines 7 à 10", titre: "Arrose sans trou pendant les fleurs", faire: "Donne l'eau au pied, régulièrement, tôt le matin. Passe deux fois par semaine regarder le dessous des feuilles.", pourquoi: "Un problème vu sur cinq plants se règle. Vu sur cinq cents, il se subit.", signe: "Les fruits grossissent sans fente ni tache noire au bout." },
      { quand: "Dès la semaine 10", titre: "Cueille souvent, à l'ombre", faire: "Passe tous les deux ou trois jours. Trie en trois tas : mûr, tournant, abîmé. Pas plus de trois couches par caisse.", pourquoi: "Un seul fruit écrasé coule sur les autres et fait pourrir le panier.", signe: "À l'arrivée, l'acheteur vide la caisse sans rien retirer." },
    ],
    ennemis: [
      { nom: "Le plant qui fane d'un coup", signe: "Il se couche en plein jour, feuilles encore vertes, et ne se relève plus.", cause: "Souvent une bactérie du sol.", geste: "Arrache avec la motte, sors-la du champ, n'arrose pas d'un plant à l'autre. Change de parcelle la saison suivante." },
      { nom: "Des galeries dans les feuilles", signe: "Taches claires et transparentes, petits trous dans les fruits.", cause: "La mineuse de la tomate, une chenille minuscule.", geste: "Retire et enferme les feuilles touchées. Demande conseil avant de traiter : elle s'habitue vite aux produits." },
      { nom: "Les feuilles en cuillère", signe: "Jeunes feuilles jaunes, enroulées, plant qui reste nain.", cause: "Un virus porté par la mouche blanche.", geste: "Aucun produit ne guérit un virus. Arrache les premiers plants atteints et protège mieux la pépinière." },
      { nom: "Le bout noir", signe: "Tache noire et sèche sous le fruit.", cause: "Pas un microbe : une eau irrégulière.", geste: "Reprends un arrosage régulier et paille le sol." },
    ],
    erreurs: [
      { avant: "Semer quand le prix est haut.", mieux: "Quand tu récolteras, ce prix aura changé. Vise le prix de la semaine de récolte." },
      { avant: "Traiter chaque semaine, par habitude.", mieux: "Regarde d'abord, nomme le problème, puis décide. Respecte toujours le délai avant récolte écrit sur l'étiquette." },
      { avant: "Planter toute la surface le même jour.", mieux: "Deux ou trois dates écartées de quinze jours partagent le risque de prix." },
    ],
    calcul: { code: "tomate", base: "1 hectare, un cycle", quantite: 8000, prix: 150, unite: "kg", lecon: "Baisse le prix à 80 : le gain disparaît presque. Sur la tomate, c'est la semaine de vente qui décide." },
    verifier: ["Ce qui a poussé sur la parcelle les trois dernières saisons", "Le débit du puits au mois le plus sec", "Le nom et le numéro de deux acheteurs", "Le moyen de transport du lendemain de la cueillette"],
    sources: [{ titre: "Cahier technique INRAE sur la mineuse de la tomate", url: "https://hal.inrae.fr/hal-02801329v1/file/Rey%20et%20al_2014_Cahier_technique_TutaPI_DEF_1.pdf" }, { titre: "Fiche technique de culture de la tomate, Direction de l'agriculture de Polynésie française", url: "https://www.service-public.pf/dag/wp-content/uploads/sites/28/2018/12/tomate-ft-culture_SDRdag_v2016.pdf" }],
  },
  mais: {
    comprendre: [
      "Le maïs décide de sa récolte très tôt. Pendant le premier mois, la plante fixe déjà la taille de son épi. Un champ envahi d'herbes à ce moment ne se rattrape plus, même si tu sarcles bien ensuite.",
      "Le second moment fragile est la floraison, vers deux mois. Dix jours sans pluie à cette date peuvent vider les épis.",
      "Il mange beaucoup d'azote. Sans fumier, sans engrais ou sans haricot l'année d'avant, le rendement baisse d'une saison à l'autre.",
    ],
    etapes: [
      { quand: "3 semaines avant", titre: "Essaie ta semence", faire: "Mets 100 grains dans un linge humide. Compte ceux qui germent après cinq jours.", pourquoi: "À 60 germés sur 100, il faut semer plus serré ou changer de semence. Mieux vaut le savoir avant.", signe: "Au moins 85 grains germés sur 100." },
      { quand: "Jour 0", titre: "Sème sur une vraie pluie", faire: "Attends que la terre soit humide sur la profondeur d'une main. Sème en lignes, deux grains par trou, à 4 ou 5 cm.", pourquoi: "La première averse trompe souvent. Les lignes te font gagner des jours au sarclage.", signe: "Une levée régulière entre le cinquième et le huitième jour." },
      { quand: "Jours 10 à 15", titre: "Remplace et démarie", faire: "Ressème les manques. Garde les plus beaux pieds là où ils sont trop serrés.", pourquoi: "Deux pieds collés se disputent la même eau et donnent deux petits épis.", signe: "Tu marches dans la ligne sans trou ni touffe." },
      { quand: "Jours 15 à 20", titre: "Premier sarclage", faire: "Nettoie tout le champ, puis apporte l'engrais de fond si ce n'est pas déjà fait. Enterre-le à côté du pied.", pourquoi: "Un engrais posé avant le sarclage nourrit d'abord les herbes.", signe: "Le sol est propre quand le maïs arrive au genou." },
      { quand: "Jours 35 à 45", titre: "Second sarclage et urée", faire: "Butte légèrement. Apporte l'urée sur sol humide et recouvre-la.", pourquoi: "Laissée au soleil, une partie de l'urée part dans l'air.", signe: "Les feuilles du bas restent vertes." },
      { quand: "Jours 90 à 120", titre: "Récolte sec, sèche encore", faire: "Récolte quand la base du grain porte un point noir. Étale les épis sur une bâche ou une claie, jamais sur la terre.", pourquoi: "Un grain humide moisit. Certaines moisissures sont toxiques et ne partent pas à la cuisson.", signe: "Le grain casse net sous la dent. La mesure d'un appareil donne 12 % d'humidité ou moins." },
    ],
    ennemis: [
      { nom: "La chenille au cœur du plant", signe: "Feuilles déchirées en fenêtres, crottes comme de la sciure dans le cornet.", cause: "La chenille légionnaire d'automne.", geste: "Passe le matin deux fois par semaine le premier mois. Écrase les pontes et les jeunes chenilles. Après, elle se cache trop profond." },
      { nom: "L'herbe aux fleurs roses", signe: "De petites fleurs roses ou mauves au pied d'un maïs chétif.", cause: "Le striga, qui boit la sève par les racines.", geste: "Arrache avant qu'il ne fasse ses graines. Alterne avec le soja ou le niébé." },
      { nom: "Les grains percés au magasin", signe: "Farine au fond du sac, sac qui chauffe.", cause: "Charançons et petits perceurs.", geste: "Un grain bien sec, dans un sac à triple paroi fermé, tue les insectes sans produit." },
    ],
    erreurs: [
      { avant: "Compter trois tonnes par hectare.", mieux: "Au Togo, la moyenne mesurée au champ est bien plus basse. Pars du chiffre de tes trois dernières années." },
      { avant: "Tout vendre à la récolte.", mieux: "Vends de quoi payer les dettes et garde le reste, si le grain est sec et le sac étanche." },
      { avant: "Traiter le grain que tu vas manger avec un produit de champ.", mieux: "N'emploie que ce qui est écrit pour les denrées stockées, ou des sacs étanches." },
    ],
    calcul: { code: "mais", base: "1 hectare, une saison", quantite: 1250, prix: 175, unite: "kg", lecon: "À 1 250 kg, tu perds de l'argent. Monte à 1 700 kg, ou vends plus tard à un meilleur prix, et le résultat change de signe." },
    verifier: ["Ton rendement des trois dernières années", "La place et les sacs pour stocker", "Le jour où le tracteur ou l'équipe est libre", "Le prix sur deux marchés, à la récolte et trois mois plus tard"],
    sources: [IFDC_MAIS, { titre: "FAO, techniques après récolte : le séchage du maïs", url: "https://www.fao.org/4/W1100F/W1100F03.HTM" }, { titre: "Helvetas, manuel de formation sur l'après-récolte du maïs au Bénin", url: "https://www.helvetas.org/Publications-PDFs/Switzerland/Projects/PostHarvest-Sub-Saharan-Africa/Training%20Material/Training%20Manual%20-%20PHM%20for%20Maize%20%28French%29.pdf" }],
  },
  soja: {
    comprendre: [
      "Le soja se nourrit en partie tout seul. Sur ses racines, de petites boules abritent des bactéries qui prennent l'azote de l'air. Coupe une boule en deux : rose à l'intérieur, elle travaille. Blanche ou verte, elle ne sert à rien.",
      "Sur une terre qui n'a jamais porté de soja, ces bactéries manquent souvent. On les apporte avec un inoculum, une poudre vivante qu'on mélange à la semence juste avant de semer.",
      "Deux points le rendent exigeant : sa semence vieillit vite, et ses gousses mûres s'ouvrent si tu tardes à récolter.",
    ],
    etapes: [
      { quand: "1 mois avant", titre: "Trouve l'acheteur, puis teste la semence", faire: "Demande le poids minimum, la qualité et le prix. Fais germer 100 grains dans un linge humide.", pourquoi: "Une semence de deux ans peut ne lever qu'à moitié.", signe: "80 grains germés sur 100, et un acheteur qui a donné son prix." },
      { quand: "Mi-juin à fin juillet", titre: "Sème sur sol humide", faire: "Sème en lignes après une bonne pluie, à 3 ou 4 cm de profondeur. Si tu emploies un inoculum, mélange à l'ombre et sème le jour même.", pourquoi: "Le soleil tue les bactéries en quelques heures. Trop profond, le grain ne sort pas.", signe: "Une levée en quatre à sept jours." },
      { quand: "Jours 15 à 20", titre: "Sarcle tôt", faire: "Nettoie entre les lignes. Un second passage vers le quarantième jour.", pourquoi: "Le soja est petit et lent au départ. Quand ses feuilles couvrent la terre, il se défend seul.", signe: "Les lignes se touchent vers sept semaines." },
      { quand: "Vers 6 semaines", titre: "Regarde les racines", faire: "Déterre cinq pieds avec précaution. Compte les boules et coupe-les.", pourquoi: "C'est le seul moyen de savoir si la plante se nourrit. Tu sauras aussi si l'inoculum sera utile l'an prochain.", signe: "Des boules nombreuses et roses." },
      { quand: "Quand les feuilles tombent", titre: "Récolte sans attendre", faire: "Coupe tôt le matin, quand les gousses sont brunes. Pose les tiges sur une bâche.", pourquoi: "À midi, les gousses sèches éclatent et les grains tombent. Une semaine de retard coûte une part de la récolte.", signe: "Les grains sonnent quand tu secoues la tige." },
      { quand: "La semaine d'après", titre: "Bats doucement, sèche, trie", faire: "Bats sur une bâche, sans écraser. Vanne, sèche à l'ombre claire, garde ta semence à part.", pourquoi: "Un grain fendu ne germe pas et se paie moins cher.", signe: "Peu de grains cassés, pas de terre dans le sac." },
    ],
    ennemis: [
      { nom: "Les punaises sur les gousses", signe: "Gousses plates, grains ridés et tachés.", cause: "Des punaises vertes ou brunes qui piquent le grain tendre.", geste: "Regarde tôt le matin, de la formation des gousses à la récolte. Demande un avis avant de traiter." },
      { nom: "Un champ jaune", signe: "Feuilles claires sur tout le champ, sans boules roses aux racines.", cause: "Les bactéries manquent, ou l'eau stagne.", geste: "Vérifie l'écoulement de l'eau. Prévois un inoculum la saison suivante." },
      { nom: "Des taches brunes et rousses", signe: "Poudre rousse sous les feuilles, chute précoce.", cause: "Un champignon favorisé par l'humidité.", geste: "Note la date d'arrivée, choisis une variété résistante et ne sème pas trop serré." },
    ],
    erreurs: [
      { avant: "Acheter la semence au marché, au bol.", mieux: "C'est du grain à manger, d'âge inconnu. Achète de la semence, et teste-la quand même." },
      { avant: "Mettre beaucoup d'azote.", mieux: "La plante arrête alors de faire ses boules. Elle a surtout besoin de phosphore : fais analyser ton sol ou demande conseil." },
      { avant: "Finir une autre récolte avant le soja.", mieux: "Le maïs attend sur pied. Le soja, non." },
    ],
    calcul: { code: "soja", base: "1 hectare, une saison", quantite: 850, prix: 400, unite: "kg", lecon: "Le soja supporte une baisse de prix, moins une levée ratée. À 575 kg, tu ne gagnes plus rien." },
    verifier: ["Le nom de deux acheteurs et leur poids minimum", "Le résultat de ton essai de levée", "Les bras disponibles la semaine de récolte", "L'histoire de la parcelle : du soja y a-t-il déjà poussé ?"],
    sources: [{ titre: "IFDC, fiche technique : conduite du soja", url: "https://ifdc.org/wp-content/uploads/2019/07/FICHE-TECHNIQUE-3-ITINERAIRE-TECHNIQUE-DU-SOJA-SOYABEAN-TECHNICAL-ITINERARY.pdf" }, { titre: "Ministère de l'Agriculture du Bénin, plaquette sur l'inoculation du soja", url: "https://maepwebdocu.gouv.bj/pdf/archives/prociva/PLAQUETTE_INOCULATION%20SOJA_UNPS_2020_VF.pdf" }],
  },
  riz: {
    comprendre: [
      "Le riz aime l'eau, mais il n'a pas besoin d'être noyé tout le temps. La couche d'eau sert surtout à empêcher les herbes de pousser. Une parcelle plate et bien bordée garde la même hauteur d'eau partout : c'est la moitié du travail.",
      "La plante se multiplie par le pied. Un jeune plant repiqué tôt, peu profond, donne beaucoup de tiges. Un vieux plant enfoncé trop bas en donne peu.",
      "Le reste se joue après la coupe. Entre un paddy bien séché et un paddy brûlé au soleil, la machine peut sortir du riz entier ou des brisures.",
    ],
    etapes: [
      { quand: "Avant les pluies", titre: "Aplanis et ferme les bordures", faire: "Répare les diguettes. Fais entrer un peu d'eau et regarde où elle reste.", pourquoi: "Une bosse se couvre d'herbes, un creux noie les jeunes plants.", signe: "L'eau a la même hauteur aux quatre coins." },
      { quand: "Jour 0", titre: "Trie la semence à l'eau salée", faire: "Verse les grains dans l'eau salée, retire ceux qui flottent, rince les autres et sème-les en pépinière.", pourquoi: "Un grain léger est un grain vide.", signe: "Une pépinière verte et régulière en une semaine." },
      { quand: "Semaines 2 à 4", titre: "Repique jeune et en ligne", faire: "Deux ou trois plants par touffe, à 2 ou 3 cm dans la boue. Garde une ligne droite avec une corde.", pourquoi: "En ligne, tu sarcles vite. Peu profond, le plant fait plus de tiges.", signe: "Des feuilles neuves dans la semaine." },
      { quand: "Semaines 5 à 8", titre: "Sarcle, puis nourris", faire: "Baisse l'eau, sarcle, apporte l'engrais, puis remets une lame d'eau deux jours après.", pourquoi: "Un engrais jeté dans une eau qui coule part chez le voisin.", signe: "Beaucoup de tiges par touffe, un vert régulier." },
      { quand: "À l'épiaison", titre: "Ne laisse pas manquer l'eau", faire: "Garde de l'eau jusqu'à ce que les grains soient pleins. Organise le gardiennage contre les oiseaux.", pourquoi: "Le grain se remplit en trois semaines. Ce qui manque alors ne revient pas.", signe: "L'épi penche sous son poids." },
      { quand: "Quand l'épi est doré", titre: "Coupe, bats, sèche lentement", faire: "Vide l'eau une dizaine de jours avant. Coupe quand la plupart des grains sont jaunes. Sèche en couche fine, en remuant souvent, à l'ombre aux heures chaudes.", pourquoi: "Un séchage brutal fend le grain à l'intérieur. La machine le casse ensuite.", signe: "Le grain craque sous la dent et reste entier au décorticage." },
    ],
    ennemis: [
      { nom: "Des losanges gris sur les feuilles", signe: "Taches pointues aux deux bouts, col de l'épi noirci.", cause: "La pyriculariose, un champignon.", geste: "Évite l'excès d'azote, choisis une variété tolérante, demande l'avis d'un technicien dès les premières taches." },
      { nom: "Le cœur mort", signe: "La feuille du centre jaunit et vient quand tu tires.", cause: "Une chenille dans la tige.", geste: "Retire les touffes atteintes. Après récolte, enfouis ou retire les chaumes." },
      { nom: "Les oiseaux", signe: "Épis vides à partir du bord du champ.", cause: "Des bandes de mange-mil.", geste: "Sème à la même date que tes voisins et partage la garde avec eux." },
    ],
    erreurs: [
      { avant: "Garder les plants six semaines en pépinière.", mieux: "Prépare la parcelle avant de semer la pépinière, pas l'inverse." },
      { avant: "Sécher sur le goudron.", mieux: "Le grain chauffe trop, se fend et ramasse des cailloux. Une bâche suffit." },
      { avant: "Comparer le prix du paddy et celui du riz blanc.", mieux: "Compte ce qui sort de la machine : pèse 100 kg de paddy et ce que tu récupères." },
    ],
    devis: ["Le labour et la mise à plat", "La semence et la pépinière", "Le repiquage, au forfait ou à la journée", "L'engrais, selon une analyse ou un conseil local", "Le gardiennage contre les oiseaux", "Le battage, le séchage et le décorticage au sac"],
    verifier: ["D'où vient l'eau, et qui décide de son partage", "Le prix du décorticage et le poids de riz obtenu", "Les bâches et la place pour sécher", "L'acheteur : veut-il du blanc, de l'étuvé, du paddy ?"],
    sources: [{ titre: "JIRCAS et AfricaRice, manuel pour l'accroissement de la production rizicole en Afrique", url: "https://www.jircas.go.jp/sites/default/files/publication/manual_guideline/manual_guideline-_-_10.pdf" }, { titre: "JICA, guide pratique de la culture du riz NERICA", url: "https://www.jica.go.jp/activities/issues/agricul/approach/ku57pq00002m21du-att/guide_for_nerica_fr.pdf" }],
  },
  manioc: {
    comprendre: [
      "Le manioc ne se sème pas, il se bouture. Chaque morceau de tige donne une plante identique à sa mère, avec ses qualités et ses maladies. Choisir ses boutures, c'est choisir sa récolte.",
      "Les racines commencent à grossir vers le troisième mois. Jusque-là, la plante construit ses feuilles : si les herbes la couvrent, elle n'aura rien à mettre en réserve.",
      "Dans la terre, la racine attend. Dehors, elle bleuit en deux ou trois jours. Et crue, elle contient une substance toxique que le râpage, la fermentation, le pressage et la cuisson font partir. N'en saute aucun.",
    ],
    etapes: [
      { quand: "Avant de couper", titre: "Choisis les pieds mères", faire: "Marque avec un ruban les plants vigoureux, aux feuilles vertes et sans déformation, quand ils ont encore leurs feuilles.", pourquoi: "Une fois la tige coupée, on ne voit plus la maladie.", signe: "Tu connais le champ d'où viennent tes boutures." },
      { quand: "Début des pluies", titre: "Coupe et plante", faire: "Prends le milieu de la tige, en morceaux de 20 à 25 cm avec plusieurs yeux. Plante dans les jours qui suivent, sur butte ou billon si la terre est lourde.", pourquoi: "Le bout est trop tendre, le bas trop dur. Et une tige stockée perd sa force.", signe: "Des pousses en deux semaines sur presque toutes les boutures." },
      { quand: "Mois 1", titre: "Remplace les manques", faire: "Garde quelques boutures en réserve et comble les trous avant six semaines.", pourquoi: "Un remplaçant planté trop tard reste à l'ombre et ne donne rien.", signe: "Pas de place vide dans les lignes." },
      { quand: "Mois 1 à 4", titre: "Sarcle deux ou trois fois", faire: "Passe à un mois, puis à deux ou trois mois. Ramène la terre au pied. Tu peux glisser un haricot ou une arachide entre les lignes.", pourquoi: "Tout se joue avant que les feuilles ne ferment le ciel. La culture courte paie les sarclages.", signe: "À quatre mois, le sol est à l'ombre." },
      { quand: "Mois 9 et après", titre: "Prends rendez-vous, puis arrache", faire: "Déterre deux pieds pour peser. Appelle la râpe ou l'acheteur. Arrache seulement ce qui part dans les deux jours.", pourquoi: "Trop vieille, la racine devient dure et fibreuse. Arrachée trop tôt, elle pèse peu.", signe: "Le camion est réservé avant le premier coup de houe." },
    ],
    ennemis: [
      { nom: "Les feuilles tordues et tachées", signe: "Mosaïque jaune et verte, feuilles plus petites d'un côté.", cause: "Un virus transmis par les boutures et par la mouche blanche.", geste: "Arrache les pieds atteints les premiers mois. Ne coupe jamais de bouture dessus." },
      { nom: "Un duvet blanc au sommet", signe: "Pousses serrées en bouquet, poudre blanche.", cause: "La cochenille farineuse.", geste: "Coupe et brûle les bouts atteints. Évite de traiter : de petits insectes utiles la mangent." },
      { nom: "La racine molle", signe: "Racine brune qui sent mauvais à l'arrachage.", cause: "Un sol où l'eau reste.", geste: "Plante sur butte, draine, et change de parcelle." },
    ],
    erreurs: [
      { avant: "Prendre les boutures laissées au bord du chemin.", mieux: "Elles sont souvent sèches ou malades. Va les choisir sur pied." },
      { avant: "Arracher tout le champ, puis chercher un acheteur.", mieux: "Fixe la vente d'abord. Le champ est ton magasin." },
      { avant: "Oublier l'année sans recette.", mieux: "Ajoute une culture de trois mois entre les lignes et compte-la dans ton plan." },
    ],
    devis: ["Le labour et le buttage", "Les boutures et leur transport", "Deux ou trois sarclages", "L'arrachage, au forfait", "Le camion jusqu'à la râpe ou au marché", "La location du terrain sur plus d'une saison"],
    verifier: ["L'état des pieds mères, vus en feuilles", "Le temps jusqu'à la râpe la plus proche", "L'accord écrit du propriétaire pour toute la durée", "De quoi vivre pendant un an"],
    sources: [FAO_MANIOC, { titre: "CGIAR, banque de gènes : multiplication du manioc", url: "https://cropgenebank.sgrp.cgiar.org//images/file/cassava/Cassava_FR.pdf" }],
  },
  igname: {
    comprendre: [
      "L'igname pousse deux fois. D'abord, elle vide le morceau planté pour faire sa liane et ses feuilles. Ensuite, elle remplit un nouveau tubercule. Plus le morceau de départ est sain et gros, plus la première poussée est forte.",
      "C'est pourquoi la semence pèse si lourd dans le budget : une part de chaque récolte retourne en terre.",
      "Le tubercule descend droit. Il lui faut une terre meuble, profonde, sans pierre ni eau qui stagne. La butte sert à cela.",
    ],
    etapes: [
      { quand: "Fin de saison des pluies", titre: "Monte les buttes", faire: "Rassemble la bonne terre du dessus, avec les feuilles et les herbes. Vise environ 50 cm de haut et 1 m de large.", pourquoi: "Une butte haute donne un tubercule long et facile à sortir.", signe: "Ta main s'enfonce sans forcer." },
      { quand: "À la plantation", titre: "Trie et coupe les semenceaux", faire: "Écarte tout morceau taché ou mou. Coupe avec un couteau propre et laisse la coupe sécher à l'ombre un ou deux jours, enrobée de cendre.", pourquoi: "Une plaie fraîche dans une terre humide pourrit avant de lever.", signe: "Une croûte sèche sur la coupe." },
      { quand: "Juste après", titre: "Couvre le sommet", faire: "Pose un chapeau de paille sur la butte, tenu par une motte.", pourquoi: "Sans lui, le soleil cuit le semenceau.", signe: "La terre dessous reste fraîche à midi." },
      { quand: "À la levée", titre: "Tuteure sans attendre", faire: "Plante un tuteur solide par butte, ou un pour deux, et guide la liane.", pourquoi: "Une liane qui rampe se fait de l'ombre à elle-même et prend les maladies du sol.", signe: "Les feuilles s'étalent à la lumière." },
      { quand: "Mois 2 à 5", titre: "Sarcle à la main près du pied", faire: "Deux ou trois passages, sans blesser les racines. Remonte la terre qui a coulé.", pourquoi: "Un tubercule découvert verdit et s'abîme.", signe: "La butte garde sa forme jusqu'à la fin." },
      { quand: "Quand les feuilles jaunissent", titre: "Sors-la comme un œuf", faire: "Creuse autour, soulève, ne tire pas. Laisse sécher les blessures à l'ombre. Range sur des claies, une par une.", pourquoi: "Chaque coup de houe est une porte pour la pourriture.", signe: "Au bout d'un mois, presque rien à jeter." },
    ],
    ennemis: [
      { nom: "Des galeries dans le tubercule", signe: "Trous ronds, chair brune autour.", cause: "Des coléoptères du sol.", geste: "Change de parcelle et n'achète pas de semenceaux percés." },
      { nom: "La peau craquelée et sèche", signe: "Couche brune et dure sous la peau.", cause: "De petits vers du sol, invisibles à l'œil.", geste: "Écarte ces tubercules de la semence. Alterne avec d'autres cultures plusieurs années." },
      { nom: "Les feuilles qui noircissent", signe: "Taches noires qui gagnent la tige après la pluie.", cause: "L'anthracnose, un champignon.", geste: "Tuteure tôt, espace les buttes, choisis une variété moins sensible." },
    ],
    erreurs: [
      { avant: "Vendre les plus belles et planter le reste.", mieux: "Mets de côté de beaux semenceaux d'abord. Tu récoltes ce que tu plantes." },
      { avant: "Entasser les ignames dans une chambre fermée.", mieux: "De l'air, de l'ombre, une seule couche. Passe chaque semaine enlever les pourries et casser les germes." },
      { avant: "Défricher une nouvelle forêt chaque année.", mieux: "Une rotation avec du pois d'Angole ou une autre légumineuse aide la terre à se refaire." },
    ],
    devis: ["Les semenceaux, le poste le plus lourd", "Le buttage, à la butte", "Les tuteurs", "Les sarclages", "Les claies et l'abri", "Le transport, avec la casse"],
    verifier: ["Le prix et la qualité des semenceaux, vus et touchés", "La profondeur de la terre, à la houe", "Le lieu de stockage, à l'ombre et aéré", "Le prix deux et quatre mois après la récolte"],
    sources: [{ titre: "Cahiers Agricultures (CIRAD) : production de semenceaux d'igname", url: "https://revues.cirad.fr/index.php/cahiers-agricultures/article/view/30198" }, { titre: "Réseau Pratiques : fiche de multiplication de l'igname", url: "https://reseau-pratiques.org/wp-content/uploads/2018/09/fichemultiplicationigname.pdf" }],
  },
  oignon: {
    comprendre: [
      "L'oignon fait d'abord des feuilles, puis un bulbe. Chaque feuille verte devient une peau du bulbe : dix belles feuilles donnent un gros oignon. Tout ce qui abîme les feuilles rapetisse la récolte.",
      "Ce sont les jours et la température qui lui disent quand grossir. Une variété semée au mauvais moment reste petite ou monte en fleur. Le choix de la variété et de la date va donc ensemble.",
      "Ses racines sont courtes. Il boit peu à la fois, mais souvent. Et il se garde seulement si l'eau s'arrête avant la récolte.",
    ],
    etapes: [
      { quand: "Avant de semer", titre: "Choisis la variété pour la saison et le stockage", faire: "Demande au vendeur : pour quelle période, et combien de temps le bulbe se garde. Exige un sachet fermé et daté.", pourquoi: "La graine d'oignon perd sa force en une année.", signe: "La date de l'emballage est de cette campagne." },
      { quand: "Semaines 1 à 7", titre: "Réussis la pépinière", faire: "Sème en lignes sur une planche fine, couvre de paille jusqu'à la levée, éclaircis.", pourquoi: "Un plant serré devient un fil. Il ne se relève pas du repiquage.", signe: "La grosseur d'un crayon, vers 45 à 50 jours." },
      { quand: "Semaine 7", titre: "Repique peu profond", faire: "Arrose avant et après. Mets le collet au ras de la terre, à 10 à 20 cm des autres.", pourquoi: "Enterré, le bulbe s'allonge. Trop serré, il reste petit.", signe: "Les plants reprennent en une dizaine de jours." },
      { quand: "Mois 2 à 4", titre: "Arrose régulier, sarcle à la main", faire: "De petites quantités, de plus en plus quand le bulbe grossit. Sarcle sans blesser.", pourquoi: "L'oignon ne fait presque pas d'ombre : les herbes gagnent toujours si tu les laisses.", signe: "La terre reste fraîche au doigt, jamais boueuse." },
      { quand: "2 semaines avant la fin", titre: "Coupe l'eau", faire: "Arrête l'arrosage 10 à 15 jours avant, quand les feuilles commencent à se coucher.", pourquoi: "Un bulbe gorgé d'eau est lourd le jour de la vente et pourri un mois après.", signe: "La moitié des feuilles sont tombées seules." },
      { quand: "90 à 105 jours après repiquage", titre: "Sèche le col avant de ranger", faire: "Laisse sécher à l'abri du soleil direct une à deux semaines. Coupe les feuilles en gardant quelques centimètres. Range en couches minces, à l'air.", pourquoi: "La pourriture entre par le col. Sec et fermé, il tient des mois.", signe: "Le col ne roule plus sous les doigts, les peaux craquent." },
    ],
    ennemis: [
      { nom: "Des feuilles argentées", signe: "Petites stries claires, pointe qui sèche.", cause: "Les thrips, insectes minuscules cachés à la base des feuilles.", geste: "Ouvre le cœur du plant pour les voir. Évite de planter à côté d'un vieux champ d'oignon." },
      { nom: "Des taches violettes", signe: "Taches allongées, mauves au centre, feuille qui casse.", cause: "Un champignon qui aime les feuilles mouillées la nuit.", geste: "Arrose le matin, espace, sors les débris du champ." },
      { nom: "La pourriture au magasin", signe: "Odeur forte, jus au fond du tas.", cause: "Col humide, bulbes blessés, tas trop épais.", geste: "Trie chaque semaine. Ne stocke jamais un bulbe à gros col." },
    ],
    erreurs: [
      { avant: "Mettre de l'azote jusqu'à la fin.", mieux: "Il fait des feuilles et un gros col qui pourrit. Arrête quand le bulbe commence à grossir." },
      { avant: "Compter sur le prix le plus haut de l'année.", mieux: "Beaucoup d'autres stockent aussi, et l'oignon importé arrive. Vends en plusieurs fois." },
      { avant: "Fermer les sacs dès la récolte.", mieux: "Sèche d'abord. Des sacs à mailles, jamais de sacs plastiques." },
    ],
    calcul: { code: "oignon", base: "1 hectare, un cycle", quantite: 8000, prix: 270, unite: "kg", lecon: "Nous partons du bas : 8 tonnes. Les gros rendements demandent une eau et une semence sans défaut. Refais le calcul avec un prix de 150." },
    verifier: ["L'eau, du semis jusqu'au troisième mois après repiquage", "La date sur le sachet de semence", "Un abri aéré pour sécher et stocker", "Le prix à la récolte et trois mois après"],
    sources: [{ titre: "Plan d'affaires d'une exploitation maraîchère, cabinet CIRC, Sénégal : repères de repiquage, d'eau et de récolte, à confirmer pour le Togo" }],
  },
  "poulets-de-chair": {
    comprendre: [
      "Un poussin d'un jour ne sait pas se chauffer. La première semaine, il a besoin d'environ 32 à 34 °C sous la source de chaleur. S'il a froid, il ne mange pas, et ce retard ne se rattrape pas.",
      "Ensuite, c'est l'inverse. Un poulet lourd souffre dès que l'air devient chaud et immobile. Le bâtiment doit donc garder le chaud au début et laisser passer le vent à la fin.",
      "L'aliment représente la plus grosse dépense de la bande. Un chiffre résume tout : combien de kilos d'aliment pour un kilo de poulet. Note-le à chaque bande.",
    ],
    etapes: [
      { quand: "2 semaines avant", titre: "Vide, lave, attends", faire: "Sors l'ancienne litière loin du bâtiment. Lave, désinfecte, laisse sec et vide deux semaines. Mets une litière neuve, sèche.", pourquoi: "Les microbes de la bande d'avant attendent la suivante.", signe: "Le sol est sec, sans odeur." },
      { quand: "Jour 0", titre: "Chauffe avant l'arrivée", faire: "Allume plusieurs heures avant. Prépare l'eau tiède et l'aliment à portée de bec. Compte les poussins, plonge le bec de quelques-uns dans l'eau.", pourquoi: "Un poussin qui boit dans l'heure démarre bien.", signe: "Le soir, le jabot est plein et souple au toucher." },
      { quand: "Semaine 1", titre: "Lis leur sommeil", faire: "Regarde-les sans bruit. Serrés sous la lampe, ils ont froid. Loin d'elle, bec ouvert, ils ont chaud. Répartis partout, c'est bon.", pourquoi: "Ils te donnent la température mieux qu'un thermomètre mal placé.", signe: "Au septième jour, ils pèsent au moins quatre fois leur poids d'arrivée." },
      { quand: "Semaines 2 et 3", titre: "Vaccine et agrandis", faire: "Suis le programme de ton vétérinaire, surtout contre Newcastle et Gumboro. Ouvre l'espace au fur et à mesure.", pourquoi: "Un vaccin donné avec de l'eau javellisée ou chaude ne protège pas.", signe: "Tu as noté la date, le lot du vaccin et le nom de la personne." },
      { quand: "Semaines 3 à 6", titre: "Garde l'air et la litière", faire: "Remue la litière, retire ce qui est mouillé, ouvre côté vent. Pèse vingt sujets par semaine.", pourquoi: "Si tes yeux piquent quand tu te baisses, leurs poumons brûlent déjà.", signe: "Une poignée de litière s'effrite dans ta main." },
      { quand: "Vers 45 jours", titre: "Vends vite, vends groupé", faire: "Réserve les acheteurs dès la troisième semaine. Retire l'aliment quelques heures avant, jamais l'eau. Attrape la nuit.", pourquoi: "Passé son poids, chaque jour mange du bénéfice.", signe: "Le bâtiment est vide en trois jours." },
    ],
    ennemis: [
      { nom: "Des morts en série", signe: "Cou tordu, crotte verte, plusieurs morts par jour.", cause: "Peut-être la maladie de Newcastle.", geste: "Ferme le bâtiment, n'en vends aucun, appelle un vétérinaire le jour même." },
      { nom: "Du sang dans les fientes", signe: "Oiseaux en boule, plumes ébouriffées.", cause: "Souvent la coccidiose, liée à une litière humide.", geste: "Appelle le vétérinaire, change la litière mouillée, surveille les abreuvoirs qui fuient." },
      { nom: "Des morts l'après-midi", signe: "Bec ouvert, ailes écartées, les plus gros tombent d'abord.", cause: "Le coup de chaleur.", geste: "Ouvre, mouille le toit, donne de l'eau fraîche. Ne nourris pas aux heures chaudes." },
    ],
    erreurs: [
      { avant: "Remplir le bâtiment pour gagner plus.", mieux: "Trop serrés, ils mangent mal, se blessent et meurent. Demande la bonne densité pour ton climat." },
      { avant: "Donner un antibiotique au premier éternuement.", mieux: "Tu caches le problème et tu laisses des traces dans la viande. Fais d'abord poser un diagnostic." },
      { avant: "Laisser entrer les visiteurs.", mieux: "Des bottes réservées au bâtiment et un pédiluve coûtent moins qu'une bande." },
    ],
    calcul: { code: "poulet_chair", base: "500 sujets, une bande", echelle: 500, quantite: 997, prix: 2050, unite: "kg vif", lecon: "Le bâtiment n'est pas dans ce calcul : divise son prix par le nombre de bandes qu'il servira. Puis refais le calcul avec 15 morts sur 100." },
    verifier: ["Le couvoir, la race et la date de livraison", "Le nom et le numéro du vétérinaire", "Le prix de l'aliment, livré, pour toute la bande", "Les commandes fermes avant la troisième semaine"],
    sources: [{ titre: "Hubbard, manuel d'élevage du poulet de chair", url: "https://www.hubbardbreeders.com/media/20180827__convent_broiler_manual__fr__file__042935500_1235_27082018.pdf" }, { titre: "Réussir Volailles : bien démarrer les poussins", url: "https://www.reussir.fr/volailles/bichonner-le-demarrage-des-poussins-0" }],
  },
  tilapia: {
    comprendre: [
      "Dans un étang, tu élèves d'abord de l'eau. Une eau verte, pleine de vie minuscule, nourrit les jeunes poissons gratuitement et leur donne de l'oxygène le jour.",
      "La nuit, tout s'inverse : cette même vie consomme l'oxygène. Le moment dangereux est donc l'aube. C'est à cette heure qu'il faut regarder ton étang, pas à midi.",
      "Le tilapia se reproduit très tôt. Un étang peut se remplir de milliers de petits qui mangent ton aliment sans jamais grossir. C'est pour cela qu'on préfère des alevins mâles.",
    ],
    etapes: [
      { quand: "Avant de creuser", titre: "Teste la terre et l'eau", faire: "Creuse un trou d'un mètre, remplis-le le soir, regarde le lendemain. Roule une boule de terre humide : elle doit tenir.", pourquoi: "Un étang qui fuit coûte de l'eau tous les jours.", signe: "Le trou a gardé l'essentiel de son eau." },
      { quand: "2 semaines avant", titre: "Prépare l'eau", faire: "Assèche, retire les poissons sauvages, chaule selon un conseil local, remplis en filtrant l'arrivée. Enrichis avec un fumier bien sec, en petite quantité.", pourquoi: "Un prédateur entré tout petit mange des centaines d'alevins.", signe: "Ta main plongée jusqu'au coude disparaît dans une eau verte." },
      { quand: "Jour 0", titre: "Mets les alevins sans choc", faire: "Pose le sac fermé sur l'eau vingt minutes. Mélange les deux eaux peu à peu. Tôt le matin ou le soir.", pourquoi: "Quelques degrés d'écart d'un coup suffisent à les tuer.", signe: "Ils nagent en groupe et plongent." },
      { quand: "Tous les jours", titre: "Nourris avec les yeux", faire: "Donne au même endroit, à la même heure. Arrête quand ils ralentissent. Rien si l'eau sent mauvais ou s'ils restent en surface.", pourquoi: "L'aliment qui coule est perdu deux fois : tu l'as payé, et il pourrit l'eau.", signe: "Tout est mangé en dix à quinze minutes." },
      { quand: "Chaque mois", titre: "Pèse un échantillon", faire: "Pêche une trentaine de poissons, pèse-les ensemble, divise. Ajuste la ration.", pourquoi: "Sans pesée, tu donnes trop aux petits et pas assez aux gros.", signe: "Une courbe qui monte sur ton cahier." },
      { quand: "5 à 6 mois", titre: "Vide et vends le même jour", faire: "Prévois la glace, les bacs et les acheteurs. Baisse l'eau la veille, pêche à l'aube.", pourquoi: "Un poisson mort se vend quelques heures, pas quelques jours.", signe: "Tout est vendu ou sur glace avant midi." },
    ],
    ennemis: [
      { nom: "Les poissons qui baillent à l'aube", signe: "Bouches à la surface, en grand nombre.", cause: "Plus assez d'oxygène.", geste: "Fais entrer de l'eau neuve tout de suite. Ne nourris pas et ne fertilise plus pendant quelques jours." },
      { nom: "Des petits partout", signe: "Des nuages d'alevins au bord.", cause: "Des femelles dans le lot.", geste: "Pêche-les au filet fin. Change de fournisseur d'alevins." },
      { nom: "Des poissons qui disparaissent", signe: "Moins de poissons à la pesée, traces sur la digue.", cause: "Oiseaux, serpents, voleurs.", geste: "Dégage les herbes autour, tends des fils, organise la garde." },
    ],
    erreurs: [
      { avant: "Mettre deux fois plus d'alevins.", mieux: "L'étang nourrit un poids de poissons, pas un nombre. Trop nombreux, ils restent petits." },
      { avant: "Creuser d'abord, chercher l'aliment ensuite.", mieux: "Demande le prix du sac livré avant le premier coup de pelle : c'est la grosse dépense." },
      { avant: "Oublier la vidange dans les plans.", mieux: "Un étang qu'on ne peut pas vider ne se nettoie pas et ne se pêche pas bien." },
    ],
    calcul: { code: "tilapia", base: "un étang de 5 000 alevins, un cycle", quantite: 1200, prix: 1650, unite: "kg", lecon: "Nous partons du bas : 1 200 kg. Le creusement de l'étang n'est pas compté. Ajoute-le, divisé par le nombre d'années où il servira." },
    verifier: ["L'eau, toute l'année, et le droit de la prendre", "La provenance et le sexe des alevins", "Le prix de l'aliment livré", "Les acheteurs et la glace pour le jour de pêche"],
    sources: [{ titre: "FAO, tables sur l'élevage du tilapia du Nil : fertilisation et densités", url: "https://www.fao.org/fileadmin/user_upload/affris/docs/NileTilapiaFrenchTables/NileTilapiaFrTab7.pdf" }, { titre: "FAO, collection formation : méthodes simples pour l'aquaculture", url: "https://www.fao.org/fishery/static/FAO_Training/FAO_Training/General/x6709f/x6709f01.htm" }],
  },
  gari: {
    comprendre: [
      "Le gari, c'est du manioc dont on a chassé l'eau et le poison. Le râpage libère la substance toxique, la fermentation et le pressage l'emportent avec le jus, la cuisson finit le travail. Aller trop vite, c'est risquer la santé des clients.",
      "L'autre secret est le poids. Il faut environ trois à quatre kilos de racines pour un kilo de gari. Une racine payée un peu trop cher, ou trop riche en eau, mange toute la marge.",
      "La main-d'œuvre est l'autre grande dépense, surtout l'épluchage. Le métier devient rentable quand la même équipe remplit bien sa journée.",
    ],
    etapes: [
      { quand: "La veille", titre: "Achète au poids, pas au tas", faire: "Pèse un sac. Casse une racine : blanche, ferme, sans veine bleue. Demande quand elle a été arrachée.", pourquoi: "Après deux ou trois jours, la racine bleuit et le gari devient gris.", signe: "Tu connais ton prix au kilo de racine." },
      { quand: "Jour 1, matin", titre: "Épluche et lave deux fois", faire: "Retire toute l'écorce, même la seconde peau. Change l'eau de lavage.", pourquoi: "Le sable reste jusqu'au client. L'écorce contient le plus de substance toxique.", signe: "L'eau du second lavage est claire." },
      { quand: "Jour 1, après-midi", titre: "Râpe fin", faire: "Passe tout le lot le même jour. Pèse la pâte.", pourquoi: "Des morceaux fermentent mal et font des grumeaux.", signe: "Une pâte régulière, sans morceaux entre les doigts." },
      { quand: "Jours 2 à 4", titre: "Laisse fermenter sous presse", faire: "Garde la pâte en sac, sous un poids, selon le goût de ta clientèle. Le jus doit couler loin du puits et des animaux.", pourquoi: "Le temps donne l'acidité et la sûreté. Le jus est toxique.", signe: "Un gâteau dur, qui s'émiette sans mouiller la main." },
      { quand: "Jour 4 ou 5", titre: "Tamise et cuis en remuant", faire: "Petites quantités, feu régulier, sans t'arrêter. Finis à feu doux.", pourquoi: "Trop chaud, il brûle dehors et reste humide dedans.", signe: "Le grain saute sur la tôle et sonne sec." },
      { quand: "Avant le sac", titre: "Refroidis, calibre, pèse", faire: "Étale jusqu'à froid complet. Tamise en deux calibres. Pèse chaque sac et écris la date.", pourquoi: "Un gari ensaché chaud transpire et moisit.", signe: "Un mois après, il croque encore." },
    ],
    ennemis: [
      { nom: "Un gari gris", signe: "Couleur terne, goût de vieux.", cause: "Racines trop vieilles ou tôle rouillée.", geste: "Râpe dans les deux jours. Nettoie la tôle avant chaque fournée." },
      { nom: "Des grumeaux humides", signe: "Le sac colle, points verts ou noirs.", cause: "Pressage ou cuisson trop courts.", geste: "Ne vends pas ce lot. Allonge le pressage et mets moins de pâte par cuisson." },
      { nom: "La fumée", signe: "Yeux rouges, toux, goût de fumée.", cause: "Un foyer ouvert dans un abri fermé.", geste: "Un foyer avec cheminée protège l'équipe et brûle moins de bois." },
    ],
    erreurs: [
      { avant: "Oublier de se payer.", mieux: "Compte tes journées et celles de la famille. Sinon, tu vends ton travail sans le savoir." },
      { avant: "Raccourcir la fermentation parce que le client attend.", mieux: "Garde un petit stock prêt. La sécurité ne se presse pas." },
      { avant: "Vendre au même prix que le voisin.", mieux: "Un gari fin, blanc, sec et pesé se vend à d'autres clients : écoles, boutiques, ville." },
    ],
    calcul: { code: "gari", base: "une fournée de 500 kg de manioc", quantite: 150, prix: 275, unite: "kg", lecon: "Avec ces chiffres, chaque kilo te coûte plus cher qu'il ne se vend. Deux leviers : faire plus de kilos dans la même journée de travail, et vendre un gari mieux trié." },
    verifier: ["Le prix de la racine, livrée, au kilo", "Le nombre de kilos de gari pour 100 kg de racines", "L'eau propre et l'écoulement du jus", "Un client régulier, avec son calibre et son goût"],
    sources: [FAO_MANIOC, { titre: "Quæ, Le manioc, entre culture alimentaire et filière agro-industrielle", url: "https://library.oapen.org/bitstream/20.500.12657/23965/1/1006170.pdf" }],
  },
};
