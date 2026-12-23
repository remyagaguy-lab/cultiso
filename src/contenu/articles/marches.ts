import { livrer } from "./livrer";

export const MARCHES = [
  livrer({
    slug: "quand-vendre-son-mais-togo",
    anciens_slugs: [],
    a_la_une: true,
    categorie: "marches",
    titre: "Quand vendre son maïs ? Ce que disent 25 ans de prix au Togo",
    resume: "Garder son maïs d'octobre à juin a payé huit fois sur dix depuis 2001. Mais l'an dernier, ceux qui ont attendu ont perdu. Voici comment décider sans jouer à la loterie.",
    image_url: "/images/site/epis-mais-1200.webp", image_alt: "Des épis de maïs séchés",
    publie_le: "2026-12-22T07:00:00Z",
    points_cles: ["D'octobre à juin, le prix du maïs a monté dans 91 cas sur 111 depuis 2001.", "La hausse médiane est de 23 %, avant les frais et les pertes.", "En 2025-2026, garder a fait perdre : dans la Maritime, le prix est passé de 272 à 192 FCFA le kilo.", "Vends en plusieurs fois, et connais ton prix minimum avant de stocker."],
    appel_titre: "Regarde les prix de ton marché avant de vendre.", appel_label: "Voir les prix", appel_lien: "/cours-des-prix",
    seo_titre: "Quand vendre son maïs au Togo ? 25 ans de prix",
    seo_description: "D'octobre à juin, le prix du maïs a monté 8 fois sur 10 au Togo depuis 2001. Quand stocker, quand vendre, et combien ça coûte.",
    contenu: `
À la récolte, tout le monde vend en même temps. Le prix baisse, l'argent manque, et on brade. Tu l'as sans doute vécu. La vraie question vient après : si tu gardes ton maïs, est-ce que tu gagnes vraiment ?

Nous avons repris les prix relevés chaque mois sur les marchés du Togo par le Programme alimentaire mondial, de 2001 à octobre 2026. Voici ce qu'ils racontent.

## Le prix suit un calendrier

Prenons les années complètes depuis 2010, région par région, et donnons la valeur 100 au prix moyen de l'année. Un mois à 107 est un mois où le maïs vaut 7 % de plus que la moyenne.

:::graphique Le prix du maïs blanc au fil de l'année | Prix moyen de l'année = 100
Janvier ; 97
Février ; 98
Mars ; 99
Avril ; 102
Mai ; 105
Juin ; 107
Juillet ; 107
Août ; 107
Septembre ; 97
Octobre ; 91
Novembre ; 94
Décembre ; 98
:::

Le point bas tombe en octobre, juste après la grande récolte. Le point haut dure de juin à août, quand les greniers se vident. Entre le mois le moins cher et le mois le plus cher d'une même année, l'écart médian est de 42 %.

## Garder d'octobre à juin : huit fois sur dix

Nous avons ensuite refait le calcul de celui qui stocke. On compare le prix d'octobre à celui du mois de juin suivant, dans chaque région, chaque année.

- Le prix a monté dans **91 cas sur 111**.
- La hausse médiane est de **23 %**.
- Dans 75 cas, elle a dépassé 15 %.

| Région | Hausse médiane d'octobre à juin | Années où le prix a monté |
|---|---|---|
| Plateaux | 29 % | 23 sur 25 |
| Kara | 23 % | 19 sur 25 |
| Maritime | 22 % | 21 sur 25 |
| Centrale | 22 % | 8 sur 11 |
| Savanes | 20 % | 20 sur 25 |

Attendre septembre ne sert à rien : la nouvelle récolte arrive et le gain disparaît presque partout.

## Et pourtant, l'an dernier, garder a fait perdre

:::attention
Dans la région Maritime, le kilo valait 272 FCFA en octobre 2025. En juin 2026, il était à 192 FCFA. Celui qui a stocké a perdu 80 FCFA par kilo, sans compter ses frais.
:::

Pourquoi ? Les prix étaient très hauts depuis 2023. Ils sont redescendus d'un coup, et la hausse de fin de saison n'a pas suffi à rattraper la chute. Une règle qui marche huit fois sur dix échoue deux fois sur dix. Ces deux années-là peuvent te coûter la campagne suivante.

## Stocker a un coût

23 % de hausse, ce n'est pas 23 % de gain. Avant de garder un sac, compte :

- les sacs, le produit de conservation et la place au magasin ;
- les pertes : humidité, charançons, rats ;
- le transport, s'il faut déplacer le maïs deux fois ;
- l'argent immobilisé, surtout si tu dois emprunter pour vivre en attendant.

:::exemple
Tu as 1 000 kg à 150 FCFA en octobre, soit 150 000 FCFA. Le prix monte de 23 % : 184,5 FCFA en juin. Tu as perdu 5 % du grain, il reste 950 kg, donc 175 275 FCFA. Les sacs et la protection t'ont coûté 12 000 FCFA. Ton vrai gain est de 13 275 FCFA, soit 9 %. C'est utile. Ce n'est pas la fortune.
:::

## Ce que nous te conseillons

1. **Calcule ton prix minimum.** C'est le prix qui couvre tes frais. En dessous, tu perds. [Voici comment le trouver](/blog/calculer-son-prix-minimum).
2. **Vends en plusieurs fois.** Un tiers à la récolte pour payer les dettes, un tiers vers mars, un tiers entre mai et juillet. Tu ne feras jamais le meilleur prix sur tout, mais tu ne feras jamais le pire non plus.
3. **Regarde le niveau de départ.** Si le prix d'octobre est déjà bien au-dessus des autres années, le risque de baisse est plus fort.
4. **Ne stocke que du grain sec.** Un maïs mal séché se perd, et peut devenir dangereux à manger.

## Sources

Prix de détail mensuels du maïs blanc sur les marchés du Togo, de janvier 2001 à octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Calculs : Cultiso, sur la médiane des marchés de chaque région. Un prix de détail est plus élevé que le prix payé au champ.
`,
  }),
  livrer({
    slug: "vendre-ici-ou-ailleurs-comparer-les-marches",
    anciens_slugs: ["analyse-prix-soja-afrique-ouest"],
    categorie: "marches",
    titre: "Vendre ici ou plus loin ? Comment comparer deux marchés",
    resume: "Le même mois, le même produit peut valoir 30 % de plus dans une autre région. Encore faut-il que le voyage ne mange pas la différence. La méthode en trois calculs.",
    image_url: "/images/site/commercant-legumes-1200.webp", image_alt: "Un commerçant range une caisse de légumes",
    publie_le: "2026-12-18T07:00:00Z",
    points_cles: ["Depuis 2024, l'écart médian entre la région la plus chère et la moins chère est de 30 % pour le maïs et de 44 % pour le gari.", "Ce qui compte n'est pas le prix, c'est ce qui te reste par kilo une fois rentré.", "Plus la charge est petite, plus le transport pèse."],
    appel_titre: "Compare les villes avant de charger.", appel_label: "Voir les prix", appel_lien: "/cours-des-prix",
    contenu: `
On t'a dit que le gari se vend mieux dans le Nord. C'est vrai. Est-ce que ça vaut le voyage ? Ça, personne ne te le dit, parce que la réponse dépend de ta charge, de ta route et de ton camion.

## Les écarts sont réels

Voici les prix de détail relevés en octobre 2026, en FCFA par kilo.

| Région | Maïs blanc | Soja | Gari |
|---|---|---|---|
| Maritime | 181 | 369 | 396 |
| Plateaux | 147 | 299 | 315 |
| Centrale | 146 | 362 | 298 |
| Kara | 160 | 296 | 370 |
| Savanes | 142 | 346 | 435 |

Le gari vaut 435 FCFA dans les Savanes et 298 dans la Centrale. Pour le maïs, c'est la Maritime qui paie le mieux : la région produit moins qu'elle ne mange. En 2018, il lui manquait 232 000 tonnes de maïs, pendant que les Plateaux avaient 221 000 tonnes de trop.

Ces écarts ne sont pas un accident d'un mois. Nous avons comparé la région la plus chère et la moins chère, chaque mois depuis janvier 2024. L'écart le plus courant est de 30 % pour le maïs, 33 % pour le soja et 44 % pour le gari.

## Les trois calculs à faire

**1. Le prix que tu toucheras vraiment.** Les prix affichés sont des prix de détail. Un grossiste paiera moins. Appelle quelqu'un sur place et demande le prix d'achat du jour, pour ta qualité, dans l'unité locale. Un bol n'a pas le même poids partout : ramène tout au kilo.

**2. Le coût du déplacement par kilo.** Additionne transport, chargement, déchargement, taxes, place de marché, repas et nuit sur place. Divise par le nombre de kilos.

**3. Ce qui se perd en route.** Pour du grain sec, presque rien. Pour de la tomate, beaucoup. Compte les kilos vendables à l'arrivée, pas ceux du départ.

:::exemple
Tu as 1 500 kg de gari dans la Centrale. Sur place, on t'en donne 280 FCFA. Dans les Savanes, un grossiste t'annonce 400 FCFA. Le voyage complet coûte 105 000 FCFA, soit 70 FCFA par kilo. Il te reste 330 FCFA. Tu gagnes 50 FCFA de plus par kilo, donc 75 000 FCFA. Le voyage vaut le coup.

Avec 400 kg et 70 000 FCFA de frais, le transport monte à 175 FCFA par kilo. Il te reste 225 FCFA : tu perds à te déplacer.
:::

## Partir à plusieurs change tout

Le deuxième exemple perd de l'argent pour une seule raison : la charge est trop petite. Trois voisins qui remplissent le même camion divisent le transport par trois. C'est souvent le premier vrai gain d'un groupement, avant même de négocier les prix.

## Avant de charger

1. Confirme le prix le matin du départ, pas une semaine avant.
2. Aie un deuxième acheteur en tête, au cas où le premier se dédit.
3. Fixe le prix en dessous duquel tu repars avec ta marchandise. Pour un produit qui se gâte, ce prix est bas : sois honnête avec toi-même.
4. Note tout au retour. Le prochain voyage se décidera sur tes chiffres, pas sur ta mémoire.

:::retenir
Le bon marché n'est pas celui où le prix est le plus haut. C'est celui où il te reste le plus, une fois rentré.
:::

## Sources

Prix de détail d'octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO, médiane des marchés par région. Excédents et manques de maïs en 2018 : [données ouvertes du Togo](https://opendata.gouv.tg/datasets), bilan vivrier par région. Les montants des exemples sont inventés pour montrer le calcul.
`,
  }),
  livrer({
    slug: "calculer-son-prix-minimum",
    anciens_slugs: ["calculer-son-prix-plancher"],
    categorie: "marches",
    titre: "Ton prix minimum : le chiffre à connaître avant toute vente",
    resume: "Si tu ne connais pas le prix en dessous duquel tu perds, c'est l'acheteur qui le fixe pour toi. Un calcul de cinq minutes, avec un exemple sur un hectare de maïs.",
    image_url: "/images/site/sacs-mais-1200.webp", image_alt: "Des sacs de jute remplis de maïs",
    publie_le: "2026-12-11T07:00:00Z",
    points_cles: ["Prix minimum = toutes tes dépenses, divisées par ce que tu peux vraiment vendre.", "Compte ton propre travail, même si tu ne te paies pas.", "Divise par les kilos vendables, pas par les kilos récoltés."],
    appel_titre: "Laisse Cultiso faire le calcul à ta place.", appel_label: "Simuler un projet", appel_lien: "/produits/projets",
    contenu: `
« C'est combien ton dernier prix ? » Si tu réponds au hasard, tu vends au hasard. Le prix minimum est le montant qui rembourse exactement ce que tu as dépensé. Au-dessus, tu gagnes. En dessous, tu paies pour que quelqu'un d'autre mange ton maïs.

## Le calcul

:::retenir
Prix minimum = total des dépenses ÷ quantité que tu peux vraiment vendre
:::

Deux erreurs reviennent toujours. On oublie des dépenses, et on divise par une récolte trop belle.

## Première partie : toutes les dépenses

Reprends la campagne depuis le premier jour. Semences, engrais, produits, location du terrain, labour, sarclage, récolte, battage, sacs, transport. Ajoute trois lignes que presque tout le monde oublie.

- **Ton propre travail.** Si tu avais travaillé chez le voisin, on t'aurait payé. Compte ces journées.
- **L'usure de ton matériel.** Une pompe achetée 120 000 FCFA qui tient quatre ans te coûte 30 000 FCFA par an.
- **Les intérêts,** si tu as emprunté.

## Deuxième partie : ce que tu peux vendre

Tu récoltes 1 200 kg. Tu gardes 200 kg pour la maison et 50 kg de semences. Tu perds 50 kg au séchage et au stockage. Il reste 900 kg à vendre. C'est par 900 qu'il faut diviser, pas par 1 200.

La part que tu manges a de la valeur. Tu peux aussi la compter comme une vente, au prix du marché. L'important est de toujours faire le calcul de la même manière d'une année à l'autre.

:::exemple
**Un hectare de maïs**

| Poste | Montant |
|---|---|
| Semences, engrais, protection | 95 000 FCFA |
| Labour, semis, sarclages, récolte | 85 000 FCFA |
| Ton travail, 20 jours | 40 000 FCFA |
| Sacs, battage, transport | 23 000 FCFA |
| **Total** | **243 000 FCFA** |

Avec 1 000 kg vendables, le minimum est de 243 FCFA par kilo. Avec 1 800 kg, il descend à 135 FCFA.
:::

Regarde bien ces deux chiffres. En octobre 2026, le maïs se vendait entre 142 et 181 FCFA le kilo selon la région, au détail. À 1 000 kg par hectare, ce champ perd de l'argent partout. À 1 800 kg, il en gagne. Le prix minimum ne sert donc pas qu'à négocier : il te dit si la culture vaut la peine d'être refaite de la même façon.

## Comment t'en servir

**Avant de semer.** Calcule ton prix minimum avec une récolte prudente. S'il est au-dessus du prix habituel du marché, change quelque chose maintenant : la culture, la variété, la surface ou les dépenses.

**Au moment de vendre.** Garde le chiffre pour toi. Ouvre la discussion plus haut, et sache quand dire non.

**Quand le marché paie moins que ton minimum.** Vendre à perte peut rester le bon choix si le produit se gâte ou si une dette coûte plus cher que l'attente. Mais tu le décides en sachant combien ça te coûte.

## Une habitude, pas un exploit

Ce calcul n'est difficile que si tu dois retrouver six mois de dépenses de mémoire. Note chaque dépense le jour même, dans un cahier ou dans Cultiso, et ton prix minimum se calcule tout seul.

## Sources

Prix du maïs en octobre 2026 : [Programme alimentaire mondial](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Les dépenses de l'exemple sont inventées : remplace-les par les tiennes.
`,
  }),
  livrer({
    slug: "lire-un-prix-de-marche",
    type: "guide",
    categorie: "marches",
    titre: "Lire un prix de marché sans se tromper",
    resume: "Un prix sans unité, sans date et sans marché ne vaut rien. Ce guide t'apprend à lire un relevé, à comparer deux villes et à repérer un chiffre douteux.",
    image_url: "/images/site/vendeuse-ignames-1200.webp", image_alt: "Une vendeuse choisit une igname sur son étal",
    publie_le: "2026-12-04T07:00:00Z",
    points_cles: ["Vérifie toujours cinq choses : produit, unité, marché, date, détail ou gros.", "Ramène tout au kilo avant de comparer.", "Un seul relevé est une information. Trois relevés sont une tendance."],
    appel_titre: "Entraîne-toi sur les prix du jour.", appel_label: "Ouvrir les cours des prix", appel_lien: "/cours-des-prix",
    contenu: `
« La tomate est à 5 000. » Le cageot ou le panier ? À Lomé ou à Dapaong ? Ce matin ou la semaine dernière ? Tant que tu n'as pas ces réponses, tu n'as pas un prix, tu as une rumeur.

## Étape 1 : vérifier les cinq informations

| Question | Pourquoi elle compte |
|---|---|
| Quel produit exactement ? | Le maïs blanc et le maïs jaune n'ont pas le même prix. Le riz local et le riz importé non plus. |
| Quelle unité ? | Un bol, un sac ou un cageot ne pèse pas la même chose partout. |
| Quel marché ? | D'une région à l'autre, l'écart dépasse souvent 30 %. |
| Quelle date ? | Un prix de tomate vieillit en trois jours, un prix de maïs en trois semaines. |
| Détail ou gros ? | Le prix payé par la ménagère n'est pas celui que tu toucheras. |

S'il manque une réponse, demande-la. Si personne ne l'a, n'utilise pas le chiffre pour décider.

## Étape 2 : tout ramener au kilo

Pèse une fois ton bol, ton sac et ton cageot, remplis comme sur le marché. Écris les poids et garde-les.

:::exemple
Un vendeur annonce 450 FCFA le bol de 2,5 kg. Un autre propose 16 500 FCFA le sac de 100 kg. Le premier vend à 180 FCFA le kilo, le second à 165. Sans la balance, tu aurais comparé 450 et 16 500.
:::

## Étape 3 : comparer ce qui est comparable

Compare le même produit, dans la même unité, au même moment. Pour savoir si un prix est haut, regarde le même mois des années passées, pas le mois dernier. Le maïs monte presque toujours de janvier à juin : une hausse en mars n'annonce rien de spécial.

## Étape 4 : regarder la tendance

Un relevé seul peut venir d'un jour de pluie, d'un camion en retard ou d'une fête. Note le prix du même marché, le même jour, trois semaines de suite. S'il monte trois fois, il se passe quelque chose.

## Étape 5 : repérer un chiffre douteux

Méfie-toi quand :

- le prix est deux fois plus haut ou plus bas que partout ailleurs ;
- il est rond et ne bouge jamais, mois après mois ;
- celui qui te le donne veut acheter ou vendre ;
- personne ne sait d'où il vient.

:::attention
Un prix trouvé dans un groupe WhatsApp est souvent une offre : ce que le vendeur espère. Le prix du marché, c'est ce que l'acheteur a payé.
:::

## Étape 6 : décider

Tu as maintenant un prix au kilo, daté, sur un marché connu. Il te reste à le comparer à [ton prix minimum](/blog/calculer-son-prix-minimum), puis aux frais de route si le marché est loin. Le guide pour [comparer deux marchés](/blog/vendre-ici-ou-ailleurs-comparer-les-marches) te montre comment.

## Ta fiche à recopier

1. Produit et qualité
2. Marché et date
3. Prix annoncé et unité
4. Poids réel de l'unité
5. Prix au kilo
6. Détail ou gros
7. Qui me l'a dit

Sept lignes, une minute. Au bout de trois mois, tu auras l'historique de prix que personne d'autre n'a dans ton village.

## Un cas suivi jusqu'au bout

:::exemple
Yao, près de Sokodé, reçoit trois prix pour son soja le même jour.

- Un voisin : « 1 100 le bol. » Le bol de son marché pèse 2,4 kg, donc 458 FCFA le kilo. C'est un prix de détail.
- Un collecteur : « 38 000 le sac. » Yao pèse le sac : 104 kg. Cela fait 365 FCFA le kilo, payé tout de suite, au champ.
- Une usine : « 420 le kilo, rendu chez nous, payé à quinze jours. » Le transport coûte 30 FCFA le kilo. Il lui reste 390 FCFA.

Le plus gros chiffre, 458, est celui de la vente au bol. Pour toucher ce prix, il faut passer des journées au marché. Entre les deux autres, l'usine donne 25 FCFA de plus par kilo, mais il faut attendre quinze jours. Sur une tonne, c'est 25 000 FCFA. À Yao de voir s'il peut attendre.
:::

## À toi de jouer

On te propose 24 000 FCFA pour un sac de haricots de 50 kg, et une vendeuse t'offre 1 250 FCFA le bol de 2,5 kg. Qui paie le mieux ? Que dois-tu encore demander ?

:::deplier Voir la réponse
Le sac : 24 000 ÷ 50 = 480 FCFA le kilo. Le bol : 1 250 ÷ 2,5 = 500 FCFA le kilo.

La vendeuse paie 20 FCFA de plus par kilo. Mais demande-lui combien de bols elle prend, quand elle paie, et qui transporte. Si elle n'en prend que dix, elle achète 25 kg. Le reste sera à vendre ailleurs.
:::

## Sources

Écarts entre régions calculés sur les relevés du [Programme alimentaire mondial au Togo](https://data.humdata.org/dataset/wfp-food-prices-for-togo), de janvier 2024 à octobre 2026, licence CC BY-IGO. Les montants des exemples servent à montrer le calcul.
`,
  }),
];
