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
**1 000 kg de maïs dans la Maritime, avec les prix relevés**

En octobre 2026, le kilo valait 181 FCFA au détail : 1 000 kg font 181 000 FCFA.

Si le prix monte de 22 % d'ici juin, la hausse médiane de cette région, le kilo vaudra environ 221 FCFA. L'écart serait d'environ 40 000 FCFA.

De cet écart, retire tes sacs, ta protection et ton transport. Retire aussi les pertes : 50 kg abîmés, c'est environ 11 000 FCFA de moins. Ce qui reste est ton vrai gain.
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
**Du gari, de la Centrale aux Savanes**

En octobre 2026, le kilo valait 298 FCFA dans la Centrale et 435 FCFA dans les Savanes. L'écart est de 137 FCFA. Ton voyage doit donc coûter moins que cela par kilo.

| Ta charge | Le voyage complet doit coûter moins de |
|---|---|
| 400 kg | 54 800 FCFA |
| 1 500 kg | 205 500 FCFA |

Demande le prix du camion, aller et retour, puis compare. Ce sont des prix de détail : refais le calcul avec le prix que ton acheteur t'annonce.
:::

## Partir à plusieurs change tout

Le camion coûte presque autant à moitié vide. Avec une petite charge, chaque kilo porte une grosse part du voyage. Trois voisins qui remplissent le même camion divisent le transport par trois. C'est souvent le premier vrai gain d'un groupement, avant même de négocier les prix.

## Avant de charger

1. Confirme le prix le matin du départ, pas une semaine avant.
2. Aie un deuxième acheteur en tête, au cas où le premier se dédit.
3. Fixe le prix en dessous duquel tu repars avec ta marchandise. Pour un produit qui se gâte, ce prix est bas : sois honnête avec toi-même.
4. Note tout au retour. Le prochain voyage se décidera sur tes chiffres, pas sur ta mémoire.

:::retenir
Le bon marché n'est pas celui où le prix est le plus haut. C'est celui où il te reste le plus, une fois rentré.
:::

## Sources

Prix de détail d'octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO, médiane des marchés par région. Excédents et manques de maïs en 2018 : [données ouvertes du Togo](https://opendata.gouv.tg/datasets), bilan vivrier par région.
`,
  }),
  livrer({
    slug: "calculer-son-prix-minimum",
    anciens_slugs: ["calculer-son-prix-plancher"],
    categorie: "marches",
    titre: "Ton prix minimum : le chiffre à connaître avant toute vente",
    resume: "Si tu ne connais pas le prix en dessous duquel tu perds, c'est l'acheteur qui le fixe pour toi. Un calcul simple, et ce qu'il donne sur un hectare de maïs.",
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

Reprends la campagne depuis le premier jour. Semences, engrais, produits, labour, sarclage, récolte, battage, sacs, transport. Si tu loues ton terrain, ajoute le loyer. S'il est à toi, ne mets rien. Ajoute ensuite trois lignes que presque tout le monde oublie.

- **Ton propre travail.** Si tu avais travaillé chez le voisin, on t'aurait payé. Compte ces journées.
- **L'usure de ton matériel.** Divise le prix de ta pompe par le nombre d'années où elle tiendra : c'est sa part pour l'année.
- **Les intérêts,** si tu as emprunté.

## Deuxième partie : ce que tu peux vendre

Imagine que tu récoltes 1 200 kg. Tu gardes 200 kg pour la maison et 50 kg de semences. Tu perds 50 kg au séchage et au stockage. Il reste 900 kg à vendre. C'est par 900 qu'il faut diviser, pas par 1 200.

La part que tu manges a de la valeur. Tu peux aussi la compter comme une vente, au prix du marché. L'important est de toujours faire le calcul de la même manière d'une année à l'autre.

:::exemple
**Un hectare de maïs : combien peux-tu dépenser ?**

En octobre 2026, le maïs valait 181 FCFA le kilo dans la Maritime, au détail. Voici ce que rapporte un hectare selon la récolte mesurée au champ.

| Récolte | Ventes, donc dépenses à ne pas dépasser |
|---|---|
| 840 kg, la moitié des champs font moins | 152 040 FCFA |
| 1 440 kg, un champ sur quatre fait plus | 260 640 FCFA |
| 2 400 kg, un champ sur dix fait plus | 434 400 FCFA |
:::

Additionne tes propres dépenses et place-les dans ce tableau. Si elles dépassent la première ligne, un champ courant te fait perdre de l'argent. Le prix minimum ne sert donc pas qu'à négocier : il te dit si la culture vaut la peine d'être refaite de la même façon.

L'engrais a un prix fixe dans tout le pays : en 2026, 18 000 FCFA le sac de 50 kg de NPK 15-15-15 ou d'urée. Demande les autres prix chez toi.

## Comment t'en servir

**Avant de semer.** Calcule ton prix minimum avec une récolte prudente. S'il est au-dessus du prix habituel du marché, change quelque chose maintenant : la culture, la variété, la surface ou les dépenses.

**Au moment de vendre.** Garde le chiffre pour toi. Ouvre la discussion plus haut, et sache quand dire non.

**Quand le marché paie moins que ton minimum.** Vendre à perte peut rester le bon choix si le produit se gâte ou si une dette coûte plus cher que l'attente. Mais tu le décides en sachant combien ça te coûte.

## Une habitude, pas un exploit

Ce calcul n'est difficile que si tu dois retrouver six mois de dépenses de mémoire. Note chaque dépense le jour même, dans un cahier ou dans Cultiso, et ton prix minimum se calcule tout seul.

## Sources

Prix du maïs en octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Récoltes : [GROW-Africa](https://zenodo.org/records/14961637), licence CC BY 4.0, 4 770 parcelles mesurées en 2017 et 2021. Prix de l'engrais : [IFDC, relevé 2026 des engrais au Togo](https://ifdc.org/wp-content/uploads/2026/05/EN_2026-SIHAM-FSRP-TOGO-AGRIMARKET-INSIGHTS.pdf). Cultiso n'a pas encore de relevé fiable des autres dépenses au Togo. Nous les laissons donc vides : demande les prix chez toi.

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
« La tomate est chère en ce moment. » Combien ? Le cageot ou le panier ? À Lomé ou à Dapaong ? Ce matin ou la semaine dernière ? Tant que tu n'as pas ces réponses, tu n'as pas un prix, tu as une rumeur.

## Étape 1 : vérifier les cinq informations

| Question | Pourquoi elle compte |
|---|---|
| Quel produit exactement ? | Le maïs blanc et le maïs jaune n'ont pas le même prix. Le riz local et le riz importé non plus. |
| Quelle unité ? | Un bol, un sac ou un cageot ne pèse pas la même chose partout. |
| Quel marché ? | D'une région à l'autre, l'écart dépasse souvent 30 %. |
| Quelle date ? | Un prix de tomate vieillit bien plus vite qu'un prix de maïs. |
| Détail ou gros ? | Le prix payé par la ménagère n'est pas celui que tu toucheras. |

S'il manque une réponse, demande-la. Si personne ne l'a, n'utilise pas le chiffre pour décider.

## Étape 2 : tout ramener au kilo

Pèse une fois ton bol, ton sac et ton cageot, remplis comme sur le marché. Écris les poids et garde-les.

:::exemple
En octobre 2026, le maïs valait 181 FCFA le kilo dans la Maritime. Si ton bol pèse 2,5 kg, il vaut environ 450 FCFA. Un sac de 100 kg vaut 18 100 FCFA. C'est le même prix, dit de trois façons. Sans la balance, tu comparerais 450 et 18 100.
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
Yao, près de Sokodé, a du soja à vendre. Son repère : 362 FCFA le kilo, le prix de détail de la Centrale en octobre 2026. Trois personnes lui font une offre.

| L'offre | Ce que Yao calcule | Le piège |
|---|---|---|
| Un voisin, au bol | Prix du bol ÷ poids du bol | Il faut passer des journées au marché |
| Un collecteur, au sac | Prix du sac ÷ poids pesé, pas le poids annoncé | Un sac trop rempli te fait perdre |
| Une usine, au kilo | Prix au kilo, moins le transport par kilo | Le paiement peut attendre |

Une fois tout au kilo, il compare à 362. Un collecteur paie moins que le détail, c'est normal : il transporte et il revend. Si l'écart est très grand, Yao appelle quelqu'un d'autre.
:::

## À toi de jouer

À Kara, en octobre 2026, le kilo de soja valait 296 FCFA au détail. Ton sac pèse 104 kg et ton bol 2,4 kg. Combien valent le sac et le bol, à ce prix ?

:::deplier Voir la réponse
Le sac : 104 × 296 = 30 784 FCFA.

Le bol : 2,4 × 296, soit environ 710 FCFA.

Si on t'offre le prix d'un sac de 100 kg, tu donnes 4 kg de soja, donc 1 184 FCFA. Pèse avant de discuter.
:::

## Sources

Prix d'octobre 2026 et écarts entre régions calculés sur les relevés du [Programme alimentaire mondial au Togo](https://data.humdata.org/dataset/wfp-food-prices-for-togo), de janvier 2024 à octobre 2026, licence CC BY-IGO. Les poids du bol et du sac servent à montrer le calcul : pèse les tiens.
`,
  }),
];
