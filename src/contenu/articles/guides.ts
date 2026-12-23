import { livrer } from "./livrer";

/** Les guides de fond : un travail à faire, un cas suivi du début à la fin, un exercice corrigé, une fiche à recopier. */
export const GUIDES = [
  livrer({
    slug: "conserver-sa-recolte-sans-perte",
    type: "guide", categorie: "cultures",
    titre: "Garder ta récolte trois mois sans la perdre",
    resume: "Stocker peut rapporter, ou tout te faire perdre. Sécher, tester avec du sel, choisir le sac, passer chaque semaine : la méthode complète. Et le calcul qui dit si attendre vaut le coup.",
    image_url: "/images/site/legumineuses-sacs-1200.webp", image_alt: "Des sacs ouverts de haricots et de graines sèches",
    publie_le: "2026-12-23T07:00:00Z",
    points_cles: ["Un grain humide se perd dans n'importe quel sac. Sèche d'abord.", "Le test du sel te dit en quinze minutes si ton grain est prêt.", "Attendre n'est utile que si la hausse paie la perte, le sac et l'argent immobilisé."],
    appel_titre: "Suis ton stock et le prix au même endroit.", appel_label: "Voir l'espace Gestion", appel_lien: "/produits/gestion",
    seo_titre: "Conserver maïs, niébé, soja : le guide pas à pas",
    seo_description: "Séchage, test du sel, choix du sac, contrôle de la semaine et calcul : garder sa récolte plusieurs mois sans perte.",
    contenu: `
Trois ennemis attendent ton sac : l'humidité, les insectes et les souris. Le premier appelle les deux autres. Ce guide les prend dans l'ordre. À la fin, tu sauras aussi si garder vaut mieux que vendre.

## Étape 1 : comprendre pourquoi un grain se gâte

Un grain sec dort. Un grain humide respire : il chauffe, il transpire, et la vapeur mouille ses voisins. En quelques jours, le centre du sac est chaud et les moisissures s'installent.

:::attention
Certaines moisissures produisent un poison qui reste après la cuisson. Le maïs et l'arachide sont les plus touchés. Un lot moisi ne se mange pas, ne se vend pas, et ne se donne pas aux poules.
:::

## Étape 2 : sécher sans abîmer

Commence le jour de la récolte. Étale le grain sur une bâche propre, en couche fine comme deux doigts. Remue toutes les heures. Couvre avant la rosée du soir.

| Produit | Où sécher | Ce qu'il ne faut pas faire |
|---|---|---|
| Maïs | En épis d'abord, puis en grains, au soleil | Le poser à même la terre |
| Riz paddy | Couche fine, à l'ombre aux heures chaudes | Le laisser brûler sur le goudron |
| Haricot, niébé | En gousses, puis en grains | Attendre des semaines avant de protéger |
| Soja | Au soleil doux du matin | Le battre trop fort, il se fend |

## Étape 3 : faire le test du sel

Il te faut un bocal en verre bien sec, avec son couvercle, et du sel sec.

1. Remplis le bocal de grains jusqu'au quart.
2. Ajoute deux cuillères de sel sec.
3. Ferme et secoue pendant une minute.
4. Pose le bocal quinze minutes, puis regarde les parois.

Si du sel colle au verre, le grain est encore humide : remets-le au soleil. S'il retombe tout entier, tu peux stocker. Refais le test avec du grain pris au milieu du tas, pas sur le dessus.

:::retenir
Un appareil de mesure donne un chiffre plus précis. Pour garder du maïs, vise 12 % d'humidité ou moins.
:::

## Étape 4 : choisir le bon contenant

| Contenant | Bon pour | Limite |
|---|---|---|
| Sac tissé ordinaire | Quelques semaines, grain très sec | Laisse entrer les insectes |
| Sac à triple paroi, étanche | Plusieurs mois, sans produit | Un seul trou et il ne sert plus |
| Fût ou bidon bien fermé | La semence, les petites quantités | Doit être rempli jusqu'en haut |
| Grenier traditionnel | Les épis et les gousses | Demande une visite régulière |

Le sac étanche marche parce que les insectes y manquent d'air. Il faut donc chasser l'air avant de fermer : tasse, presse, tords le haut et attache chaque paroi l'une après l'autre. Puis n'ouvre plus pendant plusieurs semaines.

## Étape 5 : préparer la pièce

- Bouche les trous, balaie, sors les vieux grains.
- Pose les sacs sur des palettes ou des planches, jamais au sol.
- Laisse la place de passer entre le mur et les sacs.
- Écris sur chaque sac : produit, poids, date.

## Étape 6 : la visite de la semaine

Passe le même jour, avec une lampe. Touche les sacs : l'un d'eux est-il chaud ? Sens : y a-t-il une odeur ? Regarde le sol : y a-t-il de la farine ou des crottes ? Un sac douteux sort de la pièce le jour même.

## Étape 7 : calculer si l'attente vaut le coup

:::exemple
Afi a 10 sacs de maïs de 100 kg, dans les Plateaux. En octobre 2026, le kilo y valait 147 FCFA au détail.

**Vendre maintenant :** 1 000 kg × 147 = 147 000 FCFA.

**Attendre juin :** depuis 2001, la hausse médiane d'octobre à juin est de 29 % dans cette région. Le kilo vaudrait environ 190 FCFA. Si elle perd un demi-sac, il lui reste 950 kg, soit environ 180 000 FCFA.

**L'écart :** environ 33 000 FCFA pour huit mois. Afi en retire le prix de ses sacs et de sa protection. Si elle a une dette, elle retire aussi ce que cette dette lui coûte. Le reste est son gain, si le prix monte vraiment.
:::

## À toi de jouer

Dans la Maritime, le maïs valait 272 FCFA le kilo en octobre 2025, et 192 FCFA en juin 2026. Koffi avait 1 000 kg et il a attendu. Combien a-t-il perdu ? Et si 100 kg se sont gâtés ?

:::deplier Voir la réponse
En octobre : 1 000 × 272 = 272 000 FCFA. En juin : 1 000 × 192 = 192 000 FCFA. Il perd 80 000 FCFA, sans compter ses sacs.

Avec 100 kg gâtés : 900 × 192 = 172 800 FCFA. La perte monte à 99 200 FCFA.

Attendre a payé 21 années sur 25 dans cette région. Cette année-là, non. Vendre en plusieurs fois réduit ce risque.
:::

## Ta fiche de stock à recopier

1. Produit, nombre de sacs, poids
2. Date de récolte et date de mise en sac
3. Résultat du test du sel
4. Prix du jour, et prix que j'attends
5. Date à laquelle je vends, quoi qu'il arrive
6. Visites : date, ce que j'ai vu, ce que j'ai fait

La cinquième ligne est la plus dure à tenir. Fixe-la maintenant, à froid. Elle t'évitera d'attendre un mois de trop.

## Pour continuer

Regarde [quand vendre ton maïs](/blog/quand-vendre-son-mais-togo) et compare les villes dans les [cours des prix](/cours-des-prix).

## Sources

- [IFDC, stockage et conservation du maïs](https://ifdc.org/wp-content/uploads/2019/07/FICHES-TECHNIQUE-2-STOCKAGE-ET-CONSERVATION-DU-MAI%CC%88S-STORAGE-AND-CONSERVATION-OF-MAIZE.pdf)
- [FAO, techniques après récolte en Afrique](https://www.fao.org/4/W1100F/W1100F00.htm)

- Prix du maïs : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO
`,
  }),
  livrer({
    slug: "conduire-une-bande-de-poulets-jour-par-jour",
    type: "guide", categorie: "elevage",
    titre: "Conduire une bande de poulets de chair, du premier au dernier jour",
    resume: "Quarante-cinq jours, une seule chance. Quoi préparer, quoi regarder chaque matin, quand s'inquiéter et comment savoir si la bande a vraiment gagné de l'argent.",
    image_url: "/images/site/poules-batiment-1200.webp", image_alt: "Des volailles autour des mangeoires, dans un bâtiment",
    publie_le: "2026-12-22T07:00:00Z",
    points_cles: ["La première semaine décide du poids final.", "Regarde les poulets avant de regarder le thermomètre.", "Pèse, compte et note chaque semaine : sans cela, tu découvres la perte à la vente."],
    appel_titre: "Suis ta bande et reçois les rappels.", appel_label: "Voir la solution Élevage", appel_lien: "/solutions/elevage",
    seo_titre: "Poulets de chair : conduire une bande jour par jour",
    seo_description: "Préparer le bâtiment, chauffer, nourrir, vacciner, peser et vendre : le guide jour par jour d'une bande de poulets de chair.",
    contenu: `
Une bande de poulets ne pardonne pas l'à-peu-près. Un froid le deuxième jour se voit encore sur la balance le quarante-cinquième. Garde ce guide près du bâtiment et avance avec lui.

## Avant : deux semaines de vide

1. Sors la vieille litière et éloigne-la.
2. Lave au savon, rince, laisse sécher, puis désinfecte.
3. Laisse le bâtiment vide deux semaines.
4. Étale une litière neuve et sèche, de l'épaisseur d'une main.
5. Répare les trous : un rat peut tuer des dizaines de poussins en une nuit.

Pendant ce temps, commande les poussins, réserve l'aliment et appelle ton vétérinaire pour fixer le programme de vaccins.

## Jour 0 : l'arrivée

Allume la chaleur plusieurs heures avant. La litière doit être tiède quand tu y poses la main. Mets l'eau d'abord, l'aliment ensuite.

Ouvre les cartons sans attendre. Compte. Plonge doucement le bec d'un poussin sur dix dans l'eau : les autres imitent.

:::retenir
Le soir, prends vingt poussins et touche leur jabot, la petite poche sous le cou. Plein et souple : il a mangé et bu. Dur : il manque d'eau. Vide : il n'a pas trouvé l'aliment.
:::

## Jours 1 à 7 : lire les poussins

| Ce que tu vois | Ce que ça veut dire | Ce que tu fais |
|---|---|---|
| Serrés sous la chaleur, ils crient | Ils ont froid | Baisse la source, bouche les courants d'air |
| Loin de la chaleur, bec ouvert | Ils ont trop chaud | Remonte la source, ouvre un peu |
| Tous du même côté | Un courant d'air | Cherche la fente avec la main mouillée |
| Répartis partout, calmes | Tout va bien | Ne change rien |

Sous la source, vise 32 à 34 °C les premiers jours, puis baisse peu à peu. Lave les abreuvoirs deux fois par jour.

Au septième jour, pèse trente sujets. Ils doivent faire au moins quatre fois leur poids d'arrivée.

## Jours 8 à 21 : agrandir et protéger

Agrandis l'espace tous les deux ou trois jours. Monte les mangeoires à la hauteur du dos : ils gaspillent moins.

Les vaccins tombent dans cette période. Suis le calendrier de ton vétérinaire, surtout contre Newcastle et Gumboro. Quand le vaccin va dans l'eau, prends une eau propre et fraîche, sans javel. Assoiffe-les une à deux heures avant pour que tout soit bu vite.

:::attention
Un vaccin qui a chauffé dans un sac ne protège plus. Transporte-le dans une glacière. Note la date, le nom et le numéro du lot.
:::

## Jours 22 à 45 : donner de l'air

Les poulets font maintenant leur propre chaleur. Ouvre du côté du vent. Remue la litière chaque jour et remplace les coins mouillés.

Baisse-toi à leur hauteur et respire. Si tes yeux piquent, l'air est mauvais pour eux depuis longtemps.

Aux heures chaudes, retire l'aliment et change l'eau. Fais-les manger tôt le matin et le soir.

## Chaque matin : la tournée de dix minutes

1. Reste une minute à la porte. Écoute.
2. Compte les morts, retire-les, écris le nombre.
3. Regarde les fientes : sang, vert vif, mousse ?
4. Vérifie l'eau avant l'aliment.
5. Note l'aliment donné.

**Quand appeler le vétérinaire ?** Le jour même si les morts doublent d'un jour à l'autre, si tu vois du sang ou des cous tordus, ou si la bande arrête de manger.

## Chaque semaine : deux chiffres

:::exemple
Yao a reçu 300 poussins. Au jour 42, il en reste 285. Trente sujets pèsent ensemble 60 kg, donc 2 kg chacun. Il a distribué 1 083 kg d'aliment.

Pertes : 15 morts sur 300, soit 5 sur 100.

Poids total : 285 × 2 = 570 kg.

Aliment par kilo de poulet : 1 083 ÷ 570 = 1,9 kg.
:::

Le second chiffre s'appelle l'indice de consommation. Plus il est bas, mieux c'est. S'il monte d'une semaine à l'autre, cherche : gaspillage, maladie, chaleur, ou aliment de mauvaise qualité.

## À toi de jouer

Afi a commencé avec 200 poussins. Il en reste 180. Ils pèsent 1,8 kg en moyenne. Elle a donné 810 kg d'aliment. Quels sont ses deux chiffres, et que doit-elle regarder ?

:::deplier Voir la réponse
Pertes : 20 sur 200, soit 10 sur 100. C'est beaucoup.

Poids total : 180 × 1,8 = 324 kg. Aliment par kilo : 810 ÷ 324 = 2,5 kg.

Les deux chiffres sont mauvais ensemble. Une partie de l'aliment a été mangée par des poulets morts ensuite. Elle doit relire son cahier : si les morts sont tombées la première semaine, c'est le démarrage. Si elles sont tombées après le jour 25, c'est l'air, la chaleur ou une maladie.
:::

## Le dernier jour, et le bilan

Réserve les acheteurs dès la troisième semaine. Retire l'aliment quelques heures avant le départ, jamais l'eau. Attrape la nuit, sans courir.

Puis compte : ventes, moins poussins, aliment, soins, litière, chauffage, journées de travail, et une part du bâtiment. Le [calcul complet pour 500 sujets](/blog/poulets-de-chair-500-sujets-calcul) te montre chaque ligne.

## Ta feuille de bande à recopier

| Jour | Morts | Aliment (kg) | Poids moyen | Soin ou vaccin | Remarque |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |

## Sources

- [Hubbard, manuel d'élevage du poulet de chair](https://www.hubbardbreeders.com/media/20180827__convent_broiler_manual__fr__file__042935500_1235_27082018.pdf)
- [Réussir Volailles, le démarrage des poussins](https://www.reussir.fr/volailles/bichonner-le-demarrage-des-poussins-0)

Le programme de vaccins se décide avec un vétérinaire. Relecture par un expert en cours. Les poids et les nombres des deux exercices servent à s'entraîner au calcul : ce ne sont pas des objectifs.
`,
  }),
  livrer({
    slug: "lire-un-sac-d-engrais",
    type: "guide", categorie: "cultures",
    titre: "Lire un sac d'engrais et savoir ce que tu paies",
    resume: "Trois nombres sur le sac disent tout. Apprends à les lire, à comparer deux sacs au vrai prix, à peser la bonne quantité pour ta parcelle et à ne pas nourrir les herbes.",
    image_url: "/images/site/grains-main-1200.webp", image_alt: "Des grains versés dans une main",
    publie_le: "2026-12-21T07:00:00Z",
    points_cles: ["Les trois nombres sont des kilos d'azote, de phosphore et de potassium pour 100 kg.", "Compare le prix du kilo d'aliment pour la plante, pas le prix du sac.", "Un engrais posé avant le sarclage nourrit les herbes."],
    appel_titre: "Demande à Cultisia ce que ton sac contient.", appel_label: "Découvrir Cultisia", appel_lien: "/intelligence",
    seo_titre: "Lire un sac d'engrais NPK : le guide simple",
    seo_description: "Comprendre les trois nombres d'un sac d'engrais, comparer les prix, calculer la quantité pour sa parcelle et bien l'apporter.",
    contenu: `
Deux sacs sont posés devant toi. Même poids, même prix : 18 000 FCFA. Pourtant, ils ne nourrissent pas ta plante de la même façon. La réponse est dans les trois nombres.

## Étape 1 : les trois nombres

Sur un sac, tu lis par exemple **15-15-15**. Dans l'ordre :

| Lettre | Ce que c'est | Ce que la plante en fait | Le signe quand il manque |
|---|---|---|---|
| N | Azote | Des feuilles et des tiges | Les vieilles feuilles jaunissent depuis la pointe |
| P | Phosphore | Des racines et des fleurs | Plante petite, feuilles qui tirent sur le violet |
| K | Potassium | Des fruits et des grains bien remplis | Le bord des vieilles feuilles brûle |

Le nombre donne les kilos pour 100 kg d'engrais. Un sac de 50 kg de 15-15-15 contient donc 7,5 kg de chacun. L'urée porte **46-0-0** : 46 kg d'azote pour 100 kg, et rien d'autre.

:::attention
Ces signes se ressemblent, et une maladie peut les imiter. Une analyse de sol aide à trancher. Demande où la faire près de chez toi.
:::

## Étape 2 : comparer le vrai prix

Additionne les kilos utiles du sac, puis divise le prix.

:::exemple
En 2026, le sac de 50 kg est fixé à 18 000 FCFA partout au Togo, pour le NPK 15-15-15 comme pour l'urée.

**NPK 15-15-15 :** 7,5 + 7,5 + 7,5 = 22,5 kg utiles. 18 000 ÷ 22,5 = 800 FCFA le kilo utile.

**Urée 46-0-0 :** 23 kg utiles, seulement de l'azote. 18 000 ÷ 23, soit environ 783 FCFA le kilo.

Si ta culture manque seulement d'azote, le NPK te donne 7,5 kg d'azote et l'urée 23 kg, pour le même argent. Si elle manque de phosphore, l'urée ne sert à rien.
:::

Fais ce calcul pour chaque sac qu'on te propose, puis regarde ce dont ta culture a besoin. Si on te demande plus de 18 000 FCFA pour ces deux engrais, demande pourquoi.

## Étape 3 : de la recommandation à ta parcelle

Un conseil s'écrit souvent par hectare. Ta parcelle est rarement un hectare. Mesure-la d'abord : longueur × largeur, en mètres.

> Quantité pour moi = quantité par hectare × ma surface ÷ 10 000

:::exemple
Imagine qu'un technicien te conseille 100 kg par hectare. Ta parcelle fait 40 m sur 30 m, soit 1 200 m².

100 × 1 200 ÷ 10 000 = 12 kg.
:::

Pour savoir combien mettre par trou, divise par le nombre de trous. Si tu as 4 800 trous : 12 000 g ÷ 4 800 = 2,5 g. Pèse 100 doses sur une balance de cuisine, puis cherche le bouchon de bouteille qui contient la bonne dose. Garde-le toujours.

## Étape 4 : le bon moment

1. **L'engrais de fond**, riche en phosphore, va près des racines au semis ou juste après la levée.
2. **L'azote** se donne en deux fois, quand la plante pousse vite. Tout d'un coup, la pluie en emporte une grande partie.
3. **Toujours après le sarclage.** Sinon, l'herbe mange la première.
4. **Toujours sur un sol humide**, jamais avant un gros orage.

## Étape 5 : le bon geste

Fais un petit trou à une largeur de main de la plante. Verse, puis referme. L'engrais collé à la tige la brûle. L'urée laissée en surface part en partie dans l'air.

## Étape 6 : l'engrais ne remplace pas la terre

Une terre sans fumier ni débris de plantes retient mal l'eau et l'engrais. Le fumier bien décomposé, le compost et les cultures de haricots gardent l'engrais là où tu l'as mis. Les deux ensemble donnent plus que chacun seul.

## À toi de jouer

Kodjo a une parcelle de 50 m sur 50 m. Imagine qu'on lui conseille 150 kg par hectare d'un engrais vendu 18 000 FCFA le sac de 50 kg. Combien de kilos lui faut-il, et pour quel prix ?

:::deplier Voir la réponse
Surface : 50 × 50 = 2 500 m².

Quantité : 150 × 2 500 ÷ 10 000 = 37,5 kg.

Prix du kilo : 18 000 ÷ 50 = 360 FCFA. Coût : 37,5 × 360 = 13 500 FCFA.

Un sac entier suffit et il reste 12,5 kg, à garder au sec, fermé, loin des aliments et des enfants.
:::

## Avant de payer le sac

- Il est fermé, cousu d'origine, sans déchirure.
- Le nom, les trois nombres, le poids et le fabricant sont lisibles.
- Les grains ne sont pas pris en bloc.
- Le vendeur te donne un reçu.

## Sources

Prix des engrais au Togo en 2026 : [IFDC, relevé 2026 des engrais au Togo](https://ifdc.org/wp-content/uploads/2026/05/EN_2026-SIHAM-FSRP-TOGO-AGRIMARKET-INSIGHTS.pdf). Méthode de calcul : équipe Cultiso. Les quantités par hectare des exercices servent à s'entraîner au calcul et ne sont pas des conseils de dose. Pour la quantité à apporter chez toi, demande l'[avis d'un expert](/produits/experts). Relecture par un expert en cours.
`,
  }),
  livrer({
    slug: "calculer-son-cout-de-revient",
    type: "guide", categorie: "gestion",
    titre: "Combien te coûte vraiment un kilo, un œuf ou un sac ?",
    resume: "Le prix de vente se négocie, le coût de revient se calcule. Quatre familles de dépenses, une division avec tes propres chiffres, et tu sais enfin sur quoi tu gagnes.",
    image_url: "/images/site/oeufs-plateau-1200.webp", image_alt: "Un plateau d'œufs posé dehors",
    publie_le: "2026-12-20T07:00:00Z",
    points_cles: ["Compte aussi ce que tu ne paies pas en billets : ton travail, ta semence, l'usure.", "Divise par ce que tu vends vraiment, pas par ce que tu as produit.", "Compare tes activités par journée de travail, pas seulement par gain total."],
    appel_titre: "Cultiso fait la division à chaque vente.", appel_label: "Voir l'espace Gestion", appel_lien: "/produits/gestion",
    seo_titre: "Coût de revient agricole : le calcul pas à pas",
    seo_description: "Kilo de maïs, plateau d'œufs ou sac de gari : calculer son coût de revient avec les dépenses cachées, une feuille à recopier et un exercice corrigé.",
    contenu: `
« Je vends tous mes œufs, donc je gagne. » Peut-être. Tant que tu ne sais pas ce que le plateau t'a coûté, tu ne sais pas si tu travailles pour toi ou pour ton client.

## Étape 1 : choisir la période et l'unité

Une saison pour un champ, une bande pour des poulets, un mois pour des pondeuses, une fournée pour du gari. L'unité est celle que tu vends : le kilo, le plateau, le sac.

## Étape 2 : ranger les dépenses en quatre familles

| Famille | Exemples | Le piège |
|---|---|---|
| Ce que tu achètes à chaque fois | Semence, aliment, engrais, bois, sacs | Oublier la semence gardée de l'an dernier |
| Les bras | Journées payées, et les tiennes | Se compter à zéro |
| Ce qui s'use | Bâtiment, pompe, outils | Tout mettre sur la première année, ou rien |
| Ce qui entoure | Transport, téléphone, crédit, loyer si tu loues | Dire que « ce n'est rien » |

**Pour ton travail**, prends le prix d'une journée dans ton village. Si tu ne le faisais pas, tu paierais quelqu'un.

**Pour ce qui s'use**, divise le prix par le nombre d'années où l'objet tiendra.

**Pour le terrain**, mets le loyer si tu loues. S'il est à toi, ne mets rien.

## Étape 3 : compter ce que tu vends vraiment

Enlève la casse, les pertes, les invendus et ce qui est donné. Ce que la maison mange a de la valeur : compte-le comme vendu au prix du marché.

## Étape 4 : diviser

> Coût de revient = toutes les dépenses ÷ quantité vendue

Prends des pondeuses, sur un mois. Voici ce que tu poses sur la feuille.

| Ligne | Comment trouver le chiffre |
|---|---|
| Aliment | Kilos distribués dans le mois × prix du kilo |
| Soins et eau | Ce que tu as payé |
| Ton travail | Tes journées × le prix d'une journée au village |
| Bâtiment et matériel | Prix d'achat ÷ années ÷ 12 |
| Remplacement des poules | Prix d'une poule ÷ mois de ponte × nombre de poules |
| Quantité vendue | Œufs ramassés, moins la casse, ÷ 30 pour avoir des plateaux |

Le remplacement des poules est la ligne la plus oubliée. Une poule ne pond pas toujours : chaque mois en use une partie.

## Étape 5 : chercher le bon levier

Ne coupe pas partout. Regarde la plus grosse ligne et demande-toi ce qui la fait bouger.

- Si c'est l'aliment, regarde d'abord ce qui tombe au sol.
- Si c'est le travail, cherche l'étape qui prend le plus de temps.
- Si toutes les lignes sont justes, essaie de vendre mieux : un produit trié, un client régulier.

:::retenir
Il y a trois façons de gagner plus : dépenser moins, produire plus avec la même dépense, vendre mieux. Cherche toujours les trois.
:::

## Étape 6 : comparer deux activités

Divise ce qu'il te reste par le nombre de journées que tu y as passées. Tu obtiens ce que chaque journée te rapporte. L'activité qui laisse le plus d'argent à la fin n'est pas toujours celle qui paie le mieux ta journée.

## À toi de jouer

Afi, dans la Maritime, sort 125 kg de gari de sa fournée. Elle en garde 5 pour la maison. En octobre 2026, le kilo y valait 396 FCFA au détail. Quel est le total de dépenses à ne pas dépasser ? Par combien de kilos divise-t-elle ses dépenses ?

:::deplier Voir la réponse
Les 5 kg de la maison ont de la valeur, donc on compte bien 125 kg.

125 × 396 = 49 500 FCFA. Si toutes ses dépenses, son travail compris, dépassent ce montant, elle perd.

Son coût de revient est le total de ses dépenses divisé par 125. Elle le compare à 396.
:::

## Les trois erreurs qui faussent tout

1. **Mélanger les activités.** Le carburant de la moto sert au champ et aux poules : partage-le.
2. **Compter la récolte au lieu de la vente.** Un sac qui moisit a coûté autant que les autres.
3. **Calculer une seule fois.** Le prix de l'aliment change. Refais la division à chaque bande ou à chaque saison.

## Ta feuille à recopier

1. Activité et période
2. Achats
3. Journées payées, et mes journées × prix du village
4. Part de ce qui s'use
5. Transport, crédit, téléphone, et le loyer si je loue
6. Total
7. Quantité vendue, plus la part de la maison
8. Coût de revient : ligne 6 ÷ ligne 7

Ensuite, passe au [prix minimum](/blog/calculer-son-prix-minimum) et compare avec les [cours des prix](/cours-des-prix).

## Sources

Prix du gari en octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Méthode : équipe Cultiso.
`,
  }),
];
