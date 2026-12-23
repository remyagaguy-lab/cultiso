import { livrer } from "./livrer";

export const CULTURES = [
  livrer({
    slug: "rendement-mais-togo-chiffres-reels",
    anciens_slugs: ["optimiser-rendement-mais-saison-seche", "featured-1"],
    categorie: "cultures",
    titre: "Combien donne vraiment un hectare de maïs au Togo ?",
    resume: "On te promet trois tonnes à l'hectare. Les parcelles mesurées au GPS racontent autre chose : la moitié donne moins de 850 kg. Pourquoi ce chiffre doit être dans ton plan.",
    image_url: "/images/site/champ-mais-1200.webp", image_alt: "Un champ de maïs avant la floraison",
    publie_le: "2026-12-20T07:00:00Z",
    points_cles: ["Sur 4 770 parcelles mesurées, la moitié donne moins de 0,84 tonne par hectare.", "Une parcelle sur dix dépasse 2,4 tonnes : c'est possible, ce n'est pas la règle.", "Bâtis ton plan sur ta propre récolte, puis teste-le avec un tiers en moins."],
    appel_titre: "Teste ton hectare avec une bonne et une mauvaise année.", appel_label: "Simuler un projet", appel_lien: "/produits/projets",
    contenu: `
Demande autour de toi combien donne un hectare de maïs. On te répondra deux, trois, parfois cinq tonnes. Ces récoltes existent. Mais si tu bâtis ton projet dessus, tu risques une mauvaise surprise.

## Ce que disent les parcelles mesurées

En 2017 et en 2021, des enquêteurs ont mesuré des champs au GPS dans des milliers de ménages togolais. La base internationale GROW-Africa rassemble ces relevés. Pour le maïs, elle compte 4 770 parcelles au Togo. La surface vient du GPS pour neuf parcelles sur dix. Pour les autres, c'est le ménage qui l'a donnée. Les kilos récoltés sont ceux que le ménage a déclarés.

:::graphique Rendement du maïs sur 4 770 parcelles | Tonnes par hectare
Un quart des parcelles fait moins de ; 0,49
La moitié fait moins de ; 0,84
Un quart fait plus de ; 1,44
Une sur dix fait plus de ; 2,4
:::

Seules 14 % des parcelles atteignent deux tonnes. Les statistiques nationales, elles, donnent 1,23 tonne en moyenne. La différence s'explique en partie. Quelques très bons champs tirent une moyenne vers le haut. Et les petits ménages mesurés par l'enquête ne représentent pas toutes les exploitations.

## D'une région à l'autre

| Région | Rendement moyen du maïs, 2017 à 2021 |
|---|---|
| Centrale | 1,56 t/ha |
| Plateaux | 1,41 t/ha |
| Savanes | 1,24 t/ha |
| Kara | 0,86 t/ha |
| Maritime | 0,86 t/ha |

Un hectare dans la Centrale produit presque deux fois ce que donne un hectare dans la Maritime. Mais souviens-toi que [le maïs se vend plus cher dans la Maritime](/blog/vendre-ici-ou-ailleurs-comparer-les-marches). Rendement et prix se regardent toujours ensemble.

## Les autres cultures, mesurées de la même façon

| Culture | Parcelles mesurées | La moitié fait moins de | Une sur dix dépasse |
|---|---|---|---|
| Soja | 1 456 | 0,60 t/ha | 1,48 t/ha |
| Sorgho | 1 296 | 0,51 t/ha | 1,50 t/ha |
| Niébé | 922 | 0,38 t/ha | 1,12 t/ha |
| Riz | 559 | 1,00 t/ha | 2,78 t/ha |
| Igname | 398 | 3,00 t/ha | 8,00 t/ha |
| Manioc | 334 | 2,67 t/ha | 8,00 t/ha |

## Ce que ça change pour ton projet

**Pars de ta récolte, pas de celle du catalogue.** Le rendement écrit sur le sac de semences est obtenu dans de très bonnes conditions. Ton champ a son sol, sa pluie et ses mauvaises herbes.

**Teste une mauvaise année.** Refais le calcul avec un tiers de récolte en moins. Si le projet s'écroule, réduis la surface ou les dépenses avant de semer.

**Cherche le prochain cran, pas le record.** Passer de 0,8 à 1,2 tonne, c'est moitié plus de maïs. Pour y arriver, l'ordre compte : semer à temps, garder la bonne densité, sarcler tôt, puis nourrir la plante selon le sol. Un engrais versé dans un champ envahi d'herbes nourrit surtout les herbes.

## Mesure ta parcelle

1. Fais le tour du champ avec un téléphone qui a le GPS. Un hectare estimé à l'œil est souvent faux.
2. Compte les sacs à la récolte, et pèse-en trois pour connaître le poids réel.
3. Divise les kilos par la surface mesurée.
4. Écris le résultat à côté de ce que tu as fait cette année-là.

:::retenir
Le rendement moyen du pays ne paiera pas tes dettes. Le tien, mesuré deux ans de suite, vaut plus que toutes les statistiques.
:::

## Sources

Parcelles mesurées : [GROW-Africa](https://zenodo.org/records/14961637), licence CC BY 4.0, enquêtes ménages de 2017 et 2021 au Togo, valeurs aberrantes écartées. Rendements par région : [données ouvertes du Togo](https://opendata.gouv.tg/datasets), moyennes 2017 à 2021. Calculs : Cultiso.
`,
  }),
  livrer({
    slug: "pluie-ville-par-ville-quand-semer",
    anciens_slugs: ["rotation-cultures-fertilite-sols"],
    categorie: "cultures",
    titre: "La pluie ville par ville : une ou deux saisons, et ce que ça change",
    resume: "Lomé reçoit 800 mm par an, Kouma-Konda le double. À Lomé, août est presque sec. À Kara, c'est le mois le plus arrosé. Dix villes comparées pour caler ton calendrier.",
    image_url: "/images/site/planches-choux-1200.webp", image_alt: "Des planches de choux dans un jardin maraîcher",
    publie_le: "2026-12-15T07:00:00Z",
    points_cles: ["Au nord de Sokodé, une seule saison des pluies, avec un pic en août.", "Près de la côte, deux saisons, coupées par un mois d'août très sec.", "Le nombre de jours de pluie compte autant que la hauteur d'eau."],
    appel_titre: "Suis la météo de ta parcelle dans Cultiso.", appel_label: "Voir Gestion", appel_lien: "/produits/gestion",
    contenu: `
« Il faut semer en avril. » À Lomé, peut-être. À Dapaong, tu perdrais tes semences. Le Togo est petit, mais entre la côte et le Nord, la pluie n'arrive ni au même moment ni de la même façon.

## Dix villes, du plus sec au plus arrosé

:::graphique Pluie moyenne par an, 2013 à 2019 | Millimètres
Lomé ; 803
Mango ; 1014
Tabligbo ; 1077
Dapaong ; 1114
Sokodé ; 1186
Kara ; 1192
Sotouboua ; 1213
Niamtougou ; 1283
Atakpamé ; 1401
Kouma-Konda ; 1618
:::

Kouma-Konda, sur les hauteurs de Kloto, reçoit deux fois plus d'eau que Lomé. Mais le total ne dit pas l'essentiel. Ce qui décide de ton semis, c'est la répartition dans l'année.

## Le Sud : deux saisons

| Mois | Lomé | Tabligbo |
|---|---|---|
| Mars | 91 mm | 117 mm |
| Avril | 88 mm | 112 mm |
| Mai | 150 mm | 130 mm |
| Juin | 159 mm | 156 mm |
| Juillet | 61 mm | 117 mm |
| Août | **24 mm** | **51 mm** |
| Septembre | 93 mm | 156 mm |
| Octobre | 68 mm | 144 mm |

La grande saison va de mars à juillet. Août s'arrête presque. Puis une petite saison repart en septembre et octobre. Cela permet deux cycles courts, à condition que le premier soit récolté avant le creux et que le deuxième soit semé dès le retour des pluies.

À Lomé, la petite saison ne donne qu'environ 160 mm en deux mois. C'est peu pour un maïs. Un niébé précoce, ou une planche de légumes arrosée, y sera plus à l'aise.

## Le Nord : une seule saison

| Mois | Kara | Dapaong | Mango |
|---|---|---|---|
| Avril | 80 mm | 63 mm | 70 mm |
| Mai | 93 mm | 116 mm | 129 mm |
| Juin | 168 mm | 146 mm | 100 mm |
| Juillet | 196 mm | 203 mm | 204 mm |
| Août | **254 mm** | **248 mm** | **227 mm** |
| Septembre | 233 mm | 226 mm | 169 mm |
| Octobre | 110 mm | 85 mm | 81 mm |

De novembre à février, il ne tombe presque rien. Tu n'as qu'une chance par an, et deux risques. Trop tôt, tu sèmes sur une fausse première pluie. Trop tard, tu risques de voir la plante manquer d'eau en octobre.

## Le nombre de jours compte aussi

En juillet, Mango reçoit autant d'eau que Dapaong, autour de 200 mm, en 12 ou 13 jours. À Niamtougou, 217 mm tombent en 17 jours : la pluie est mieux étalée, et la plante en profite davantage. Peu de jours et beaucoup d'eau, c'est du ruissellement et de la terre qui part. Dans ce cas, cultive en travers de la pente et garde les résidus de récolte au sol.

## Cale ton calendrier

1. **Pars de la fin.** Repère le dernier mois bien arrosé de ta zone, puis recule de la durée du cycle. Un maïs de 90 jours qui doit finir fin septembre se sème avant début juillet.
2. **N'obéis pas à la première pluie.** Attends que le sol soit humide en profondeur et qu'une deuxième pluie confirme.
3. **Évite de fleurir en août dans le Sud.** Le maïs supporte mal la sécheresse à la floraison, vers 50 à 60 jours.
4. **Prévois l'eau d'une culture de saison sèche** avant d'acheter les semences, pas après.

:::attention
Ce sont des moyennes sur sept ans. Une année peut s'en écarter beaucoup. Elles te donnent un cadre ; le ciel et ta parcelle donnent le jour.
:::

## Sources

Hauteur et nombre de jours de pluie par station, 2013 à 2019 : [données ouvertes du Togo](https://opendata.gouv.tg/datasets/donnees-ouvertes-sur-la-hauteur-et-nombre-de-jours-de-pluie-au-togo). Deux mois manifestement mal saisis ont été écartés. Moyennes : Cultiso.
`,
  }),
  livrer({
    slug: "soja-ou-mais-comment-choisir",
    categorie: "cultures",
    titre: "Soja ou maïs ? Compare avant de semer",
    resume: "Le soja se vend deux fois plus cher, mais il donne moins de kilos. Sur un hectare, qui gagne ? Le calcul avec les prix d'octobre 2026 et des rendements mesurés.",
    image_url: "/images/site/champ-soja-1200.webp", image_alt: "Un champ de soja sous un ciel nuageux",
    publie_le: "2026-12-08T07:00:00Z",
    points_cles: ["En octobre 2026, le kilo de soja valait entre 1,8 et 2,5 fois le kilo de maïs selon la région.", "Avec les rendements courants, un hectare de soja rapporte alors un peu plus qu'un hectare de maïs.", "Alterner les deux protège mieux que choisir l'un pour toujours."],
    appel_titre: "Mets deux cultures face à face.", appel_label: "Voir la comparaison", appel_lien: "/produits/projets",
    contenu: `
Le voisin est passé au soja et ne parle plus que de ça. Faut-il le suivre ? Un prix au kilo ne répond pas à la question. C'est l'hectare qu'il faut comparer.

## Le prix du kilo

| Région, octobre 2026 | Maïs blanc | Soja | Le soja vaut |
|---|---|---|---|
| Maritime | 181 FCFA | 369 FCFA | 2,0 fois plus |
| Plateaux | 147 FCFA | 299 FCFA | 2,0 fois plus |
| Centrale | 146 FCFA | 362 FCFA | 2,5 fois plus |
| Kara | 160 FCFA | 296 FCFA | 1,9 fois plus |
| Savanes | 142 FCFA | 346 FCFA | 2,4 fois plus |

## Le rendement

Sur les parcelles mesurées au Togo en 2017 et 2021, la moitié des champs de maïs donne moins de 0,84 tonne par hectare. Pour le soja, c'est 0,60 tonne. Dans les bons champs, un sur dix, on dépasse 2,4 tonnes de maïs et 1,48 tonne de soja.

## L'hectare

:::exemple
**Région Centrale, prix de détail d'octobre 2026**

| | Champ courant | Bon champ |
|---|---|---|
| Maïs | 840 kg × 146 = 122 640 FCFA | 2 400 kg × 146 = 350 400 FCFA |
| Soja | 600 kg × 362 = 217 200 FCFA | 1 480 kg × 362 = 535 760 FCFA |
:::

Dans la Centrale, avantage net au soja. À Kara, l'écart se resserre : 134 400 FCFA pour le maïs contre 177 600 pour le soja sur un champ courant.

Ce sont des ventes, pas des gains. Retire tes dépenses. Le soja demande en général moins d'azote, car la plante en fixe une partie elle-même. En revanche, il craint les herbes au départ, et la récolte ne doit pas traîner : les gousses mûres s'ouvrent et les grains tombent.

## Ce que le tableau ne dit pas

**Tu manges le maïs.** Celui que tu ne produis pas, tu l'achèteras, souvent en juin, au plus cher.

**Les deux prix bougent beaucoup.** Entre janvier et octobre, le soja valait en moyenne 477 FCFA en 2025 et 314 FCFA en 2026. Le maïs est passé de 312 à 160 FCFA. Un choix fait sur le prix de l'an dernier peut se retourner.

**Le soja a besoin d'un acheteur.** Le maïs se vend sur tous les marchés. Pour le soja, demande avant de semer qui achète, à quelle période et pour quelle qualité.

## Et si tu faisais les deux ?

Le maïs qui suit un soja profite souvent d'un sol en meilleur état, et tu casses le cycle de certaines maladies et herbes. Partager la surface évite aussi de tout perdre si un prix s'effondre.

Une façon simple de commencer :

1. Garde assez de maïs pour nourrir la maison.
2. Mets le soja sur une partie du reste, avec un acheteur identifié.
3. L'année suivante, échange les parcelles.
4. Compare tes propres chiffres, et ajuste.

:::retenir
La question n'est pas « soja ou maïs ? ». C'est « quelle part de chacun, cette année, sur mon terrain ? »
:::

## Sources

Prix de détail : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Rendements : [GROW-Africa](https://zenodo.org/records/14961637), licence CC BY 4.0. Calculs : Cultiso. Le prix payé au champ est plus bas que le prix de détail.
`,
  }),
];
