import { livrer } from "./livrer";

/** Élevage, poisson, transformation, financement, gestion et Cultisia. */
export const METIERS = [
  livrer({
    slug: "poulets-de-chair-500-sujets-calcul",
    anciens_slugs: ["aviculture-reduire-mortalite-poussins"],
    categorie: "elevage",
    titre: "500 poulets de chair : fais le compte avant d'acheter les poussins",
    resume: "L'aliment prend plus de la moitié de l'argent. La mortalité et le retard de vente mangent le reste. Voici une bande de 500 sujets, ligne par ligne, avec ce qui la fait basculer.",
    image_url: "/images/site/poules-batiment-1200.webp", image_alt: "Des poules dans un bâtiment d'élevage",
    publie_le: "2026-12-21T07:00:00Z",
    points_cles: ["Dans notre exemple, l'aliment pèse 56 % des dépenses de la bande.", "Passer de 5 à 15 % de morts enlève 215 000 FCFA au résultat.", "Chaque jour de vente en retard coûte environ 22 000 FCFA d'aliment.", "Trouve tes acheteurs avant d'acheter tes poussins."],
    appel_titre: "Refais ce calcul avec tes propres prix.", appel_label: "Simuler un élevage", appel_lien: "/solutions/elevage",
    seo_titre: "500 poulets de chair au Togo : le calcul complet",
    seo_description: "Poussins, aliment, santé, main d'œuvre, mortalité et prix de vente : une bande de 500 poulets de chair calculée ligne par ligne.",
    contenu: `
Le poulet de chair attire parce qu'il va vite. En six semaines, l'argent rentre. Il peut aussi sortir à la même vitesse, si tu achètes les poussins avant d'avoir fait le compte.

Et tu n'es pas seul sur ce chemin. La volaille du Togo est passée de 19,3 millions de têtes en 2015 à 34,6 millions en 2022. Il y a de la demande, et de plus en plus de vendeurs en face.

## Une bande, ligne par ligne

Prenons 500 poussins élevés jusqu'à 2,1 kg. Les montants sont des estimations. Remplace-les par les prix de ton fournisseur.

| Dépense | Montant |
|---|---|
| 500 poussins d'un jour, à 650 FCFA | 325 000 FCFA |
| Aliment, 40 sacs de 50 kg | 660 000 FCFA |
| Vaccins, vitamines et soins | 87 500 FCFA |
| Litière, eau, chauffage | 50 000 FCFA |
| Main d'œuvre | 60 000 FCFA |
| **Total** | **1 182 500 FCFA** |

:::graphique Où va l'argent de la bande | En FCFA
Aliment ; 660000
Poussins ; 325000
Santé ; 87500
Main d'œuvre ; 60000
Litière et chauffage ; 50000
:::

L'aliment prend 56 % de l'argent. C'est là que tu gagnes ou que tu perds. Un sac mal fermé, une mangeoire trop pleine que les poulets renversent, et la marge part au sol.

## Ce qui reste à la vente

Si tu perds 5 % des sujets, il t'en reste 475. À 2,1 kg chacun et 2 050 FCFA le kilo vif, tu encaisses 2 044 875 FCFA. Une fois la bande payée, il reste **862 375 FCFA**.

Ce n'est pas encore ton bénéfice. Le bâtiment et le matériel ne sont pas comptés. Pour 500 sujets, prévois autour de 1 900 000 FCFA. Il faut donc un peu plus de deux bonnes bandes pour les rembourser.

## Trois choses font tout basculer

| Ce qui change | Reste après la bande |
|---|---|
| Tout se passe comme prévu | 862 375 FCFA |
| 15 % de morts au lieu de 5 % | 647 125 FCFA |
| Vente à 1 900 FCFA le kilo au lieu de 2 050 | 712 750 FCFA |

La troisième chose est le retard. À la fin, 475 poulets mangent environ un sac et demi par jour, soit près de 22 000 FCFA. Dix jours à attendre un acheteur coûtent 220 000 FCFA. Les poulets grossissent encore un peu, mais de moins en moins pour ce qu'ils mangent.

## Garder les poussins en vie

Les pertes se jouent surtout dans les dix premiers jours.

1. **Chauffe avant leur arrivée.** Le poussin ne sait pas encore garder sa chaleur. S'ils se serrent sous la source, ils ont froid. S'ils s'en écartent, ils ont trop chaud.
2. **Donne de l'eau propre tout de suite.** Avant même l'aliment.
3. **Garde la litière sèche.** Une litière mouillée abîme les pattes et les poumons.
4. **Suis un plan de vaccins écrit par un vétérinaire** ou par le technicien de ton couvoir. Ne copie pas celui du voisin.
5. **Compte les morts chaque matin,** et note-les. Deux par jour, puis cinq, puis neuf : appelle un vétérinaire au deuxième jour, pas au cinquième.

:::attention
N'ajoute jamais de nouveaux sujets dans une bande en cours. Entre deux bandes, vide tout, lave, désinfecte et laisse le bâtiment au repos.
:::

## Avant d'acheter les poussins

- Qui achète, combien, et à quelle date ? Un restaurant qui prend 50 poulets par semaine vaut mieux que dix promesses.
- As-tu l'argent des 40 sacs, ou seulement celui des premiers ? Un poulet qu'on nourrit mal à la quatrième semaine ne rattrape pas son retard.
- Que fais-tu si 200 poulets ne partent pas à la date prévue ?

Commence plus petit si une seule de ces réponses manque. Cent sujets bien vendus apprennent plus que cinq cents mal placés.

## Sources

Effectifs de volaille du Togo, 2015 et 2022 : [portail des données ouvertes du Togo](https://opendata.gouv.tg). Dépenses et prix de la bande : estimation de Cultiso, à remplacer par tes devis.
`,
  }),
  livrer({
    slug: "gari-cout-de-revient-au-kilo",
    anciens_slugs: ["transformation-manioc-racine-export"],
    categorie: "transformation",
    titre: "Combien te coûte vraiment un kilo de gari ?",
    resume: "500 kg de manioc ne donnent pas 500 kg de gari. Entre l'épluchage, le pressage et la cuisson, le vrai coût surprend. Voici comment le trouver, fournée par fournée.",
    image_url: "/images/site/champ-manioc-1200.webp", image_alt: "Un cultivateur au milieu de son champ de manioc",
    publie_le: "2026-12-19T07:00:00Z",
    points_cles: ["Pèse le gari sorti, pas le manioc entré : c'est lui qui fixe ton coût.", "Dans notre exemple, le kilo revient à 549 FCFA quand tout le travail est payé.", "Produire plus à la fois fait baisser le coût, si tu as l'acheteur."],
    appel_titre: "Suis chaque fournée, de la racine au sac.", appel_label: "Voir la transformation", appel_lien: "/solutions/transformation",
    seo_titre: "Coût de revient du gari au kilo : le calcul",
    seo_description: "Manioc, bois, main d'œuvre, sacs : comment calculer le vrai coût d'un kilo de gari, avec un exemple de 500 kg de racines.",
    contenu: `
Tu vends ton gari 400 FCFA le kilo et la cliente est contente. Toi, tu es fatiguée, et à la fin du mois la caisse est presque vide. Le problème n'est peut-être pas le prix. C'est que personne n'a jamais compté ce que coûte le kilo.

## Une fournée, tout compris

Voici une fournée de 500 kg de racines, dans un petit atelier qui paie ses aides.

| Dépense | Montant |
|---|---|
| 500 kg de manioc | 25 000 FCFA |
| Transport jusqu'à l'atelier | 7 500 FCFA |
| Râpage et pressage | 5 000 FCFA |
| Bois de cuisson | 5 000 FCFA |
| Épluchage, tamisage, cuisson | 35 000 FCFA |
| Sacs | 4 800 FCFA |
| **Total** | **82 300 FCFA** |

À la sortie, tu pèses 150 kg de gari. Le reste est parti en épluchures, en eau et en vapeur.

:::retenir
82 300 FCFA divisés par 150 kg : ton kilo te coûte **549 FCFA**.
:::

En octobre 2026, le kilo de gari se vendait entre 298 et 435 FCFA au détail, selon la région. Cet atelier perd donc de l'argent, même avec de bonnes clientes.

## Le travail qu'on oublie

Beaucoup de transformatrices répondent : « Moi, je ne perds pas, je fais tout avec mes sœurs. » Sans compter ce travail, le kilo revient à 315 FCFA. L'atelier semble gagner.

Mais ces journées ont une valeur. Vends à 400 FCFA, et il reste 85 FCFA par kilo pour vous payer toutes : 12 750 FCFA pour la fournée. À partager entre combien de personnes, pour combien de jours ? Pose la question une fois. La réponse aide à fixer le prix.

## Deux façons de faire baisser le coût

**Tirer plus de gari des mêmes racines.** Avec les mêmes dépenses, tout dépend du poids à la sortie.

:::graphique Le coût du kilo selon le gari obtenu | 500 kg de manioc, en FCFA par kilo
120 kg de gari ; 686
150 kg de gari ; 549
175 kg de gari ; 470
:::

Des racines fraîches, râpées dans les deux jours après la récolte, rendent mieux. Un épluchage trop épais jette du gari à la poubelle.

**Produire plus à la fois.** Avec 1 000 kg de racines travaillés en cinq jours, les dépenses montent à 129 600 FCFA pour 300 kg de gari. Le kilo descend à 432 FCFA, parce que l'équipe perd moins de temps entre deux étapes.

Même là, il faut un acheteur qui paie plus que le marché de détail. Un gari fin, bien sec, en sachet propre et au poids juste peut y arriver. Un gari ordinaire en bassine, non.

## Ta fiche de fournée

Note sept chiffres, toujours les mêmes, sur une feuille près du feu.

1. Le poids des racines à l'arrivée.
2. Ce que tu les as payées, transport compris.
3. Le bois ou le gaz.
4. Le râpage et le pressage.
5. Le nombre de personnes et de jours.
6. Le poids du gari sec.
7. Le prix de vente et la date.

Au bout de cinq fournées, tu sais avec quel fournisseur et à quelle période tu gagnes ta vie.

:::attention
Ne raccourcis jamais la fermentation, le pressage ou la cuisson pour aller plus vite. Le manioc contient naturellement un poison, et ce sont ces étapes qui l'enlèvent. En cas de doute sur une variété amère, demande à un technicien.
:::

## Sources

Prix de détail du gari, octobre 2026 : [Programme alimentaire mondial, Togo Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-togo), licence CC BY-IGO. Dépenses et rendement de la fournée : exemple calculé par Cultiso, à remplacer par tes propres pesées.
`,
  }),
  livrer({
    slug: "tilapia-calculer-avant-de-creuser",
    categorie: "elevage",
    titre: "Élever du tilapia : calcule l'aliment avant de creuser l'étang",
    resume: "L'eau et le terrain font rêver. L'aliment décide. Avec 5 000 alevins, un projet peut perdre de l'argent avant même d'avoir payé l'étang. Le calcul et les façons de le redresser.",
    image_url: "/images/site/pecheur-1200.webp", image_alt: "Un pêcheur montre sa prise au bord du fleuve",
    publie_le: "2026-12-15T07:00:00Z",
    points_cles: ["Il faut environ 1,5 kg d'aliment pour produire 1 kg de tilapia.", "Dans notre exemple, l'aliment fait 79 % des dépenses.", "Le poids des poissons vendus et leur survie comptent autant que le prix."],
    appel_titre: "Teste ton projet avant le premier coup de pelle.", appel_label: "Voir la pisciculture", appel_lien: "/solutions/pisciculture",
    seo_titre: "Élevage de tilapia : le calcul avant l'étang",
    seo_description: "Alevins, aliment, survie, poids de vente : pourquoi un élevage de tilapia peut perdre de l'argent, et comment le redresser.",
    contenu: `
Un terrain près de l'eau, un étang, des poissons qui grossissent tout seuls. C'est l'image qu'on se fait. Dans la réalité, le tilapia d'élevage mange tous les jours, et c'est toi qui paies.

## Le calcul qui fait mal

Prenons 5 000 alevins, élevés jusqu'à 300 g avec de l'aliment du commerce.

- 80 % survivent, soit 4 000 poissons.
- À 300 g chacun, cela fait 1 200 kg de poisson.
- Il faut environ 1,5 kg d'aliment par kilo de poisson, donc 1 800 kg.
- Le sac de 25 kg coûte 22 000 FCFA, soit 880 FCFA le kilo.

| | Montant |
|---|---|
| Aliment, 1 800 kg | 1 584 000 FCFA |
| Alevins, main d'œuvre et autres frais | 417 000 FCFA |
| **Dépenses** | **2 001 000 FCFA** |
| Ventes, 1 200 kg à 1 650 FCFA | 1 980 000 FCFA |
| **Résultat** | **21 000 FCFA de perte** |

Et l'étang n'est pas encore payé. Voilà pourquoi des étangs creusés avec enthousiasme se retrouvent vides deux ans plus tard.

## Quatre leviers pour redresser le projet

**1. Le prix de l'aliment.** C'est le plus fort. Si le kilo passe de 880 à 700 FCFA, tu économises 324 000 FCFA sur la même récolte. Acheter à plusieurs, comparer deux marques, fabriquer une partie avec un technicien : cherche là d'abord.

**2. La quantité donnée.** Le poisson qui ne finit pas en dix minutes a trop reçu. L'aliment qui reste coule, pourrit et salit l'eau. Tu paies deux fois.

**3. La survie.** À 90 % au lieu de 80 %, tu as 150 kg de plus à vendre, contre un peu plus d'aliment. Des alevins de bonne origine, tous mâles et de même taille, changent tout.

**4. La façon de vendre.** 1 650 FCFA est un prix de gros. Le poisson vivant vendu au bord de l'étang, ou préparé pour un restaurant, peut se payer mieux. Vérifie chez toi avant d'y croire.

:::exemple
Même étang, aliment à 700 FCFA le kilo et vente à 2 000 FCFA. Les dépenses tombent à 1 677 000 FCFA et les ventes montent à 2 400 000 FCFA. Il reste 723 000 FCFA pour rembourser l'étang et te payer. Deux chiffres ont tout changé.
:::

## Avant de creuser

1. **L'eau reste-t-elle toute l'année ?** Demande aux anciens ce que devient le point d'eau en mars.
2. **Le sol garde-t-il l'eau ?** Un trou d'essai rempli le soir et encore plein le lendemain est un bon début. Un technicien confirme.
3. **Où est l'aliment le plus proche ?** Le transport s'ajoute à chaque sac.
4. **Qui achète 1 200 kg de poisson ?** Le jour de la pêche, tu ne peux pas tout garder. Prévois la glace et plusieurs acheteurs.
5. **As-tu le droit d'utiliser cette eau ?** Renseigne-toi auprès de la mairie et des services de la pêche.

Commence par un seul bassin. Pèse vingt poissons tous les quinze jours, note l'aliment donné, et tu sauras au bout d'un cycle si le deuxième étang a un sens.

## Sources

Prix de l'aliment, survie et prix de vente : estimation de Cultiso à partir de relevés locaux. Ces chiffres changent d'une zone à l'autre. Demande un devis à ton fournisseur et l'avis d'un technicien en pisciculture avant d'investir.
`,
  }),
  livrer({
    slug: "dossier-financement-agricole-ce-que-la-banque-regarde",
    anciens_slugs: ["structurer-plan-financement-agricole"],
    categorie: "financement",
    titre: "Demander un prêt pour ta ferme : ce que la banque regarde vraiment",
    resume: "La banque ne finance pas une bonne idée. Elle finance quelqu'un qui sait ce qu'il fera si ça se passe mal. Les six questions auxquelles ton dossier doit répondre.",
    image_url: "/images/site/carnet-champ-1200.webp", image_alt: "Une main note des observations au bord d'une culture",
    publie_le: "2026-12-16T07:00:00Z",
    points_cles: ["Chaque montant doit avoir une preuve : devis, facture ou relevé de prix.", "Montre une mauvaise année, et comment tu rembourses quand même.", "Demande que les remboursements suivent tes ventes, pas le calendrier de la banque."],
    appel_titre: "Prépare un dossier que tu sais défendre.", appel_label: "Préparer mon projet", appel_lien: "/solutions/porteurs-de-projet",
    seo_titre: "Prêt agricole : ce que la banque regarde",
    seo_description: "Apport, preuves, mauvaise année, remboursement : les six questions auxquelles un dossier de prêt agricole doit répondre.",
    contenu: `
Tu as un projet solide et tu l'expliques avec passion. En face, la personne regarde une autre page : celle qui dit comment elle récupère l'argent si la pluie ne vient pas. Ton dossier doit répondre à cette page-là.

## Les six questions

**1. Qui es-tu, et as-tu déjà fait ce travail ?** Deux saisons sur une petite surface valent mieux qu'un diplôme jamais mis en pratique. Apporte ton cahier, des photos, le nom d'un acheteur.

**2. À quoi sert chaque franc ?** « 3 millions pour la ferme » ne dit rien. « 640 000 FCFA pour la pompe, devis joint » dit tout.

**3. Combien mets-tu toi-même ?** Ton apport montre que tu prends aussi le risque. L'argent compte, et aussi le terrain, le matériel et le stock que tu possèdes déjà. Fais-les estimer honnêtement.

**4. À qui vas-tu vendre ?** Un prix relevé au marché, daté, plus une lettre d'un acheteur, pèsent lourd.

**5. Que se passe-t-il dans une mauvaise année ?** C'est la question qui décide. Nous y revenons plus bas.

**6. Qu'est-ce qui protège le prêt ?** Une caution, un groupe solidaire, du matériel, une assurance. Demande ce que cet établissement accepte avant de monter le dossier.

## Montre une mauvaise année

Un dossier où tout va bien n'inspire pas confiance. La personne en face sait que ça n'arrive jamais.

:::exemple
Tu empruntes 500 000 FCFA et tu dois rendre 575 000 FCFA, frais compris.

| | Année mauvaise | Année normale | Bonne année |
|---|---|---|---|
| Reste avant le prêt | 390 000 | 900 000 | 1 300 000 |
| À rembourser | 575 000 | 575 000 | 575 000 |
| Ce qui te reste | -185 000 | 325 000 | 725 000 |

Il manque 185 000 FCFA en mauvaise année. Tu écris d'où ils viendraient : une épargne bloquée, la vente de deux porcs, un salaire dans la famille. Ou bien tu demandes un prêt plus petit.
:::

Cette ligne est la plus importante du dossier. Elle prouve que tu as réfléchi avant de demander.

## Fais suivre le prêt et les ventes

Un maraîcher encaisse en quelques semaines. Un producteur de maïs encaisse une ou deux fois par an. Si la banque te demande un remboursement chaque mois et que ta récolte est dans cinq mois, tu vas emprunter ailleurs pour la payer.

Pose un tableau mois par mois : l'argent qui entre, l'argent qui sort, ce qui reste en caisse. Propose des dates de remboursement juste après tes ventes. Et demande toujours le coût total du prêt en francs, frais de dossier et assurance compris.

## Les papiers à réunir

- Ta pièce d'identité et un justificatif de domicile.
- Le titre du terrain, ou un contrat de location écrit et signé.
- Les devis récents, avec le nom et le contact du fournisseur.
- Tes ventes et dépenses des deux dernières saisons.
- Les papiers de l'entreprise ou de la coopérative, si elle existe.

La liste change d'une banque à l'autre. Demande la leur avant de courir.

:::attention
Un intermédiaire te promet un prêt contre une avance ? Refuse. Une banque ou une caisse sérieuse ne te demande pas d'argent pour « débloquer » le tien.
:::

## Le test avant d'y aller

Donne le dossier à quelqu'un qui ne connaît rien à ton métier. S'il comprend en dix minutes ce que tu fais, combien il te faut et comment tu rembourses, tu es prêt. Sinon, coupe et recommence.

## Sources

Méthode et exemple chiffré : équipe Cultiso. Les montants de l'exemple sont inventés pour le calcul. Les conditions d'un prêt dépendent de chaque établissement.
`,
  }),
  livrer({
    slug: "comment-cultisia-repond",
    anciens_slugs: ["drones-agricoles-rentabilite"],
    categorie: "cultisia",
    titre: "Comment Cultisia trouve ses réponses, et quand ne pas la croire",
    resume: "Une intelligence artificielle peut se tromper avec beaucoup d'assurance. Voici ce que fait Cultisia avant de te répondre, ce qu'elle ne fait jamais, et comment vérifier.",
    image_url: "/images/site/agricultrice-labour-1200.webp", image_alt: "Une agricultrice devant son champ labouré",
    publie_le: "2026-12-13T07:00:00Z",
    points_cles: ["Cultisia cherche d'abord dans des documents, puis répond en citant ses sources.", "Les montants sortent d'un calcul, jamais d'une phrase inventée.", "Pour un traitement, une dose ou une grosse dépense, demande à un professionnel."],
    appel_titre: "Pose-lui une question de ton champ.", appel_label: "Découvrir Cultisia", appel_lien: "/intelligence",
    seo_titre: "Comment Cultisia, l'IA de Cultiso, répond",
    seo_description: "Ce que fait l'intelligence artificielle de Cultiso avant de répondre, ce qu'elle ne fait jamais, et comment vérifier sa réponse.",
    contenu: `
Tu as peut-être déjà posé une question à une intelligence artificielle. Elle répond vite, elle écrit bien, et parfois elle invente. Pour un message d'anniversaire, ce n'est pas grave. Pour une dose d'engrais, si.

Nous avons donc fixé trois règles à Cultisia.

## Elle cherche avant de parler

Quand tu demandes pourquoi les feuilles du bas jaunissent, elle ne répond pas de mémoire. Elle cherche dans une bibliothèque de guides et de fiches agricoles, garde les passages utiles, puis écrit sa réponse à partir d'eux.

Les noms des documents paraissent sous la réponse. S'il n'y en a pas, tu le vois aussi. Dans ce cas, prends la réponse comme l'avis d'un voisin qui a lu quelques livres : utile, à vérifier.

## Elle ne calcule pas de tête

Demande-lui ce que rapportent 500 poulets. Elle prépare la question, mais c'est un vrai calcul qui donne le total, avec des prix et des quantités que tu peux ouvrir et corriger. Le même calcul, refait demain avec les mêmes chiffres, donnera le même résultat.

## Elle attend ton accord

Tu lui dis : « J'ai acheté deux sacs d'engrais à 34 000. » Elle prépare la dépense et te la montre. Rien n'est écrit dans tes comptes tant que tu n'as pas confirmé.

## Pose une bonne question

Compare ces deux messages.

> Mes tomates sont malades, que faire ?

> Mes tomates ont 45 jours. Depuis trois jours, des taches brunes montent depuis les feuilles du bas. Il a plu toute la semaine. Je n'ai rien traité.

Avec le deuxième, elle peut t'aider. Donne toujours quatre choses : la culture ou l'animal, son âge, ce que tu vois, et ce qui a changé récemment.

## Quand ne pas t'arrêter à sa réponse

- **Un produit à appliquer ou un médicament à donner.** Fais confirmer la dose par un agronome, un vétérinaire ou un technicien. Lis l'étiquette.
- **Des bêtes qui meurent.** N'attends pas une réponse écrite, appelle.
- **Une grosse dépense.** Demande un devis et parle à quelqu'un qui l'a déjà faite.
- **Un prix pour vendre demain.** Regarde la date du relevé, puis appelle le marché.

:::retenir
Si la réponse ne cite rien et que l'erreur te coûterait cher, vérifie avant d'agir.
:::

## Elle se trompe ? Dis-le-nous

Une réponse fausse nous intéresse plus qu'une bonne. Note la question, la réponse et ce que tu as constaté sur le terrain, puis [écris-nous](/contact). C'est comme ça qu'elle s'améliore.

## Sources

Fonctionnement décrit par l'équipe Cultiso, décembre 2026. Voir aussi [Sécurité et données](/securite).
`,
  }),
  livrer({
    slug: "cooperative-des-comptes-que-tout-le-monde-comprend",
    categorie: "gestion",
    titre: "Coopérative : des comptes que tout le monde peut lire",
    resume: "La plupart des disputes ne viennent pas d'un vol. Elles viennent d'un chiffre que personne ne peut expliquer. Quatre habitudes pour garder la confiance du groupe.",
    image_url: "/images/site/equipe-labour-1200.webp", image_alt: "Une équipe prépare un champ à la houe",
    publie_le: "2026-12-09T07:00:00Z",
    points_cles: ["Celui qui garde l'argent n'est pas celui qui tient le cahier.", "Chaque livraison donne un reçu, avec le poids lu à deux.", "Un point court chaque mois vaut mieux qu'une longue réunion par an."],
    appel_titre: "Donne à chacun la vue qui correspond à son rôle.", appel_label: "Voir pour les coopératives", appel_lien: "/solutions/cooperatives",
    seo_titre: "Coopérative agricole : tenir des comptes clairs",
    seo_description: "Pesée à deux, reçus, caisse séparée, point du mois : quatre habitudes pour des comptes de coopérative que chaque membre comprend.",
    contenu: `
« Où est passé l'argent des 40 sacs ? » Le trésorier cherche dans son cahier. Il sait qu'il n'a rien pris. Mais il ne retrouve pas la ligne, et dans la salle, le doute est installé.

Un groupe se casse rarement sur un vol. Il se casse sur un chiffre que personne ne sait expliquer.

## 1. Trois rôles, trois personnes

Celui qui reçoit la marchandise ne tient pas la caisse. Celui qui tient la caisse n'écrit pas seul les comptes.

- **Le magasinier** note ce qui entre et ce qui sort.
- **La trésorière** garde et compte l'argent.
- **La secrétaire** écrit, et compare les deux.

Ce n'est pas de la méfiance. C'est une protection pour les trois. Quand une question tombe, chacun peut montrer sa part.

## 2. Un reçu pour chaque livraison

La pesée se fait à deux, le membre et le magasinier. Tous les deux lisent la balance. Le reçu porte le nom, la date, le produit, le poids et la signature.

:::exemple
Le 12 octobre, Akossiwa livre 6 sacs de soja. La balance indique 588 kg. Les sacs vides pèsent 3 kg. Le reçu dit **585 kg**, et non « 6 sacs ». En décembre, personne ne discute.
:::

Écris toujours des kilos. Un sac n'a pas le même poids chez tout le monde.

## 3. Une caisse qui se vérifie en cinq minutes

Chaque soir où l'argent bouge, la trésorière compte les billets et la secrétaire lit le cahier. Les deux chiffres doivent être les mêmes. S'il manque 2 000 FCFA, on le sait le jour même et on retrouve vite pourquoi. Trois mois plus tard, on ne retrouve rien.

Trois règles simples aident beaucoup :

- aucune dépense sans reçu, même petite ;
- au-dessus d'un montant choisi ensemble, deux signatures ;
- jamais l'argent du groupe dans la même poche que l'argent de la maison.

## 4. Le point du mois

Pas un long rapport. Une affiche, au magasin, avec cinq lignes.

| Ce mois-ci | |
|---|---|
| Produit reçu | 4 250 kg |
| Produit vendu | 3 000 kg |
| Argent entré | 1 020 000 FCFA |
| Argent sorti | 310 000 FCFA |
| Reste en caisse et à la banque | 1 460 000 FCFA |

Lis-la à voix haute, car tout le monde ne lit pas. Laisse dix minutes de questions. Si une ligne demande plus de deux phrases pour être expliquée, c'est qu'il faut la rendre plus claire.

## Et payer les membres ?

Décidez avant la récolte, et écrivez-le. Combien par kilo à la livraison ? Combien reste dans la coopérative pour les frais ? Quand se partage le reste ? Une règle connue en août évite une dispute en décembre.

:::attention
Les règles exactes d'une coopérative dépendent de ses statuts et de la loi. Pour les modifier ou partager un bénéfice, demande l'avis d'un conseiller en coopératives.
:::

## Par quoi commencer

Commence lundi avec les reçus de pesée. Ajoute le comptage de caisse la semaine suivante, puis l'affiche à la fin du mois. Trois petites habitudes tenues valent mieux qu'un grand système abandonné.

## Sources

Méthode : équipe Cultiso. Les personnes et les chiffres des exemples sont inventés.
`,
  }),
  livrer({
    slug: "faire-son-plan-pas-a-pas",
    type: "guide",
    categorie: "financement",
    titre: "Faire le plan de ton projet agricole en six étapes",
    resume: "Un plan sert d'abord à te dire non avant que ton argent ne le fasse. Six étapes, une demi-journée, et une feuille que tu pourras défendre devant n'importe qui.",
    image_url: "/images/site/portrait-houe-1200.webp", image_alt: "Un agriculteur, sa houe à la main",
    publie_le: "2026-12-12T07:00:00Z",
    points_cles: ["Écris ton projet en une phrase, avec un chiffre et une date.", "Sépare ce que tu achètes une fois de ce que tu paies à chaque saison.", "Calcule toujours une mauvaise année à côté de l'année normale."],
    appel_titre: "Fais ces six étapes avec Cultiso, sans calculatrice.", appel_label: "Voir l'espace Projets", appel_lien: "/produits/projets",
    seo_titre: "Plan de projet agricole : le guide en 6 étapes",
    seo_description: "Une phrase, un marché, des dépenses, une récolte prudente, une mauvaise année : ton plan de projet agricole en six étapes.",
    contenu: `
Prends une feuille, un stylo et une demi-journée au calme. À la fin, tu sauras si ton projet tient, ce qu'il te manque et par quoi commencer.

## Étape 1 : une phrase

Écris ce que tu veux faire, avec une quantité, un lieu et une date.

> Je veux élever 200 pondeuses à Tsévié à partir de mars, et vendre les œufs aux boutiques du quartier.

Si tu n'y arrives pas en une phrase, le projet n'est pas encore choisi. Reviens demain.

## Étape 2 : l'acheteur avant le champ

Va voir trois acheteurs. Pose à chacun les mêmes questions : combien prends-tu, à quel prix, à quel moment, et comment paies-tu ? Note les réponses avec la date.

Regarde aussi les [cours des prix](/cours-des-prix). Un prix demandé en pleine pénurie ne sera pas celui de ta récolte.

## Étape 3 : l'argent du départ

Liste ce que tu achètes une seule fois : bâtiment, pompe, clôture, outils, machine. Demande un vrai devis pour les deux lignes les plus chères. Pour chaque achat, écris combien d'années il tient.

:::exemple
Une pompe à 120 000 FCFA qui tient quatre ans coûte 30 000 FCFA par an. C'est ce montant qui entre dans le calcul de chaque année.
:::

## Étape 4 : l'argent de la saison

Liste ce que tu paies à chaque fois : semences ou jeunes animaux, engrais ou aliment, main d'œuvre, soins, transport, sacs, location. Ajoute ton propre travail.

Écris aussi **quand** tu paies. Un projet peut gagner de l'argent sur l'année et te laisser sans rien pendant trois mois. C'est là que beaucoup s'arrêtent.

## Étape 5 : ce qui rentre, sans rêver

Prends la quantité que tu obtiens une année ordinaire, pas la meilleure. Enlève les pertes et ce que mange la maison. Multiplie par le prix le plus bas que tes acheteurs t'ont donné.

Tu ne connais pas ton rendement ? Demande à trois voisins, et garde le chiffre du milieu.

## Étape 6 : la mauvaise année

Refais le calcul avec un tiers de récolte en moins, puis avec un prix plus bas d'un cinquième.

| Résultat | Ce que tu fais |
|---|---|
| Tu gagnes même en mauvaise année | Le projet tient. Vérifie tes chiffres, puis lance-toi. |
| Tu perds un peu, et tu peux le couvrir | Garde cet argent de côté avant de commencer. |
| Tu perds ce que tu n'as pas | Réduis la taille, ou change de projet. |

:::retenir
Changer un chiffre sur une feuille ne coûte rien. Le changer après avoir construit coûte tout.
:::

## Et maintenant

Fais relire ta feuille par quelqu'un qui a déjà mené ce type d'activité. Écoute surtout les lignes qui le font rire. Puis commence par la plus petite version du projet qui t'apprend quelque chose.

Tu cherches un prêt ? Lis ensuite [ce que la banque regarde](/blog/dossier-financement-agricole-ce-que-la-banque-regarde).

## Un plan fait devant toi

:::exemple
Afi veut cultiver 1 000 m² d'oignon et vendre à trois boutiques de Tsévié.

**L'acheteur.** Les boutiques prennent 200 kg par semaine, à 250, 270 et 300 FCFA le kilo. Afi garde le plus bas : 250.

**Ce qu'elle achète une fois.** Un tuyau et deux arrosoirs, 40 000 FCFA, pour quatre ans. Part de l'année : 10 000 FCFA.

**La saison.** Semence 9 000, engrais et fumier 18 000, soins 6 000, journées 55 000, eau 12 000, sacs et transport 15 000. Total : 115 000 FCFA.

**Ce qui rentre.** Les voisins obtiennent 900, 1 100 et 1 400 kg sur cette surface. Elle garde 1 100 et enlève 100 kg de pertes : 1 000 kg × 250 = 250 000 FCFA.

**Résultat ordinaire.** 250 000 moins 125 000, soit 125 000 FCFA.

**Mauvaise année.** 667 kg × 200 FCFA = 133 400 FCFA. Il reste 8 400 FCFA. Le projet ne rapporte presque rien, mais il ne la ruine pas.
:::

Remarque l'ordre : Afi a demandé les prix avant d'acheter la semence, et elle a choisi chaque fois le chiffre le moins flatteur.

## Le calendrier de l'argent

Recopie ce tableau et remplis une colonne par mois. La dernière ligne ne doit jamais descendre sous zéro.

| | Mois 1 | Mois 2 | Mois 3 | Mois 4 |
|---|---|---|---|---|
| J'ai au début | 130 000 | 82 000 | 47 000 | 25 000 |
| Je dépense | 48 000 | 35 000 | 22 000 | 20 000 |
| Je vends | 0 | 0 | 0 | 250 000 |
| Il me reste | 82 000 | 47 000 | 25 000 | 255 000 |

Au troisième mois, il ne reste que 25 000 FCFA. Un imprévu de 30 000, et la récolte est en danger. Afi doit donc partir avec un peu plus, ou réduire la surface.

## Les cinq oublis les plus fréquents

1. Son propre travail et celui de la famille.
2. Les frais de la maison pendant l'attente.
3. Le transport jusqu'à l'acheteur.
4. Les pertes entre le champ et la vente.
5. Une réserve pour l'imprévu : garde au moins un dixième des dépenses.

## Sources

Méthode : équipe Cultiso. Les montants sont des exemples.
`,
  }),
  livrer({
    slug: "tenir-sa-saison-dix-minutes-par-semaine",
    type: "guide",
    categorie: "gestion",
    titre: "Suivre ta saison en dix minutes par semaine",
    resume: "Tu ne gères pas une ferme de mémoire. Quatre choses à noter, un point le dimanche, un bilan à la fin. Le guide pour y arriver, même si tu détestes les papiers.",
    image_url: "/images/site/maraicher-1200.webp", image_alt: "Un maraîcher récolte ses blettes",
    publie_le: "2026-12-07T07:00:00Z",
    points_cles: ["Note quatre choses : le travail fait, l'argent sorti, l'argent entré, ce qui reste au magasin.", "Écris le jour même. Le lendemain, la moitié est oubliée.", "Le bilan de fin de saison décide de la suivante."],
    appel_titre: "Note tout ça en parlant à ton téléphone.", appel_label: "Voir l'espace Gestion", appel_lien: "/produits/gestion",
    seo_titre: "Suivre sa saison agricole : le guide simple",
    seo_description: "Quatre choses à noter, un point par semaine et un bilan de fin de saison : le guide simple pour suivre ta ferme.",
    contenu: `
À la fin de la saison, on te demande si ça a marché. Tu réponds « ça va ». Combien exactement ? Personne ne le sait, toi non plus. Voici comment changer ça sans devenir comptable.

## Ouvre une page par activité

Une page pour la tomate, une page pour les poulets, une page pour le gari. Ne mélange jamais. Si tout est dans le même tas, la bonne activité cache la mauvaise pendant des années.

En haut de chaque page, écris la date de départ, la taille (surface, nombre de bêtes, kilos) et l'argent que tu penses mettre.

## Note quatre choses, le jour même

1. **Le travail.** « 12 mars, sarclage, trois personnes. »
2. **L'argent qui sort.** « 12 mars, trois journées, 6 000 FCFA. »
3. **L'argent qui entre.** « 30 mai, 8 caisses de tomate, 64 000 FCFA, Mme Adjo. »
4. **Le magasin.** « Reste 2 sacs d'engrais. »

Une ligne suffit. L'important est de l'écrire avant de dormir. Tu peux aussi dicter à Cultisia : elle prépare la ligne et attend ton accord.

:::retenir
Ce que la maison mange compte aussi. Écris « 5 kg pour la maison », même sans argent.
:::

## Le point du dimanche

Dix minutes, toujours au même moment. Pose-toi quatre questions.

- Qu'est-ce qui devait être fait et ne l'est pas ?
- Combien ai-je dépensé depuis le début, par rapport à ce que j'avais prévu ?
- De quoi vais-je manquer dans les quinze jours ?
- Qu'est-ce que j'ai vu d'inhabituel : une tache, une toux, une fuite ?

La troisième question est celle qui rapporte le plus. Acheter l'aliment la veille de la rupture coûte plus cher que de l'acheter une semaine avant.

## Quand quelqu'un travaille pour toi

Donne la tâche avec un lieu, une quantité et une heure de fin. « Sarcle les quatre premières planches avant midi » se vérifie. « Occupe-toi du champ » ne se vérifie pas.

Demande qu'on te dise quand c'est fait, avec une photo si tu es loin.

## Le bilan de fin de saison

Compte dans la semaine qui suit la dernière vente. Trois chiffres suffisent.

| | Prévu | Réel |
|---|---|---|
| Dépenses | 240 000 FCFA | 285 000 FCFA |
| Quantité vendue | 1 500 kg | 1 200 kg |
| Ventes | 375 000 FCFA | 330 000 FCFA |

Ici, il reste 45 000 FCFA au lieu de 135 000. Cherche la plus grosse différence et écris pourquoi. Une seule leçon par saison, mais une vraie : « Semé trop tard, perdu 300 kg. »

C'est cette phrase que tu relis avant de recommencer.

## Une semaine de cahier, pour voir

:::exemple
**Lundi.** Sarclage, planches 1 à 4, deux personnes, 4 000 FCFA.

**Mercredi.** Vendu 3 caisses à Mme Adjo, 24 000 FCFA, payé 15 000. Reste 9 000.

**Jeudi.** Acheté un sac d'engrais, 18 000 FCFA. Magasin : 2 sacs.

**Samedi.** Vu des taches brunes sur la planche 3. Photo prise.

**Dimanche.** Sorti 22 000, entré 15 000, à recevoir 9 000. À faire : relancer Mme Adjo, montrer la photo à un technicien, prévoir les caisses de la semaine prochaine.
:::

Cinq lignes. Pourtant, tu y trouves une dette à réclamer, une maladie prise à temps et un achat à préparer. Sans le cahier, les trois seraient passés.

## Le crédit : une page à part

Écris le nom, la date, le montant et le jour promis. Raye quand c'est payé. Fais le total chaque dimanche. Si l'argent dehors dépasse une semaine de ventes, arrête de vendre à crédit jusqu'au retour d'une partie.

## Tenir quand on est fatigué

- Attache le cahier et le stylo là où tu poses tes chaussures.
- Une journée sautée ? Écris « rien noté » et continue. Ne reconstruis pas tout.
- Fais lire le total à quelqu'un de la maison chaque dimanche. On tient mieux à deux.
- Tu n'aimes pas écrire ? Dicte, ou confie le cahier à la personne de la famille qui aime ça.

## À toi de jouer

Prends la dernière semaine, de mémoire. Écris tout ce qui est sorti et tout ce qui est entré. Compte ensuite l'argent que tu as vraiment. L'écart entre les deux, c'est ce que ta mémoire a perdu en sept jours. Multiplie-le par le nombre de semaines de ta saison.

## Sources

Méthode : équipe Cultiso. Les montants sont des exemples.
`,
  }),
  livrer({
    slug: "preparer-sa-question-a-un-expert",
    anciens_slugs: ["preparation-dossier-expert-agronome"],
    type: "guide",
    categorie: "gestion",
    titre: "Plante ou bête malade : bien préparer ta question à un expert",
    resume: "Un agronome ou un vétérinaire qui reçoit une bonne description gagne une journée. Toi aussi. Ce qu'il faut regarder, photographier et noter avant d'appeler.",
    image_url: "/images/site/sarclage-houe-1200.webp", image_alt: "Un homme sarcle son champ à la houe",
    publie_le: "2026-12-05T07:00:00Z",
    points_cles: ["Trois photos : de loin, de près, et une partie saine à côté.", "Dis combien sont touchés, depuis quand, et ce que tu as déjà donné.", "Si des bêtes meurent vite, appelle d'abord et écris ensuite."],
    appel_titre: "Cultiso prépare ta demande avec tes notes.", appel_label: "Voir l'espace Experts", appel_lien: "/produits/experts",
    seo_titre: "Bien poser sa question à un agronome ou un véto",
    seo_description: "Photos, nombre de cas, date, produits déjà utilisés : ce qu'il faut réunir avant de demander l'avis d'un agronome ou d'un vétérinaire.",
    contenu: `
« Docteur, mes poules ne vont pas bien. » Il va te poser dix questions. Si tu as les réponses, il peut t'aider tout de suite. Sinon, il faudra rappeler, et pendant ce temps le problème avance.

## D'abord : est-ce une urgence ?

:::attention
Appelle un vétérinaire sans attendre si plusieurs bêtes meurent en un ou deux jours. Fais pareil si elles saignent, respirent mal ou ne tiennent plus debout. Sépare les malades, ne vends rien, et ne mange pas une bête morte de maladie.
:::

Pour une plante, l'urgence existe aussi. Une tache qui double de taille chaque jour n'attend pas la semaine prochaine.

## Regarde bien

**Pour une culture.** Le mal commence-t-il en bas ou en haut ? Sur les vieilles feuilles ou les jeunes ? Par plaques, ou dans tout le champ ? Retourne une feuille : y a-t-il des insectes, des œufs, un duvet ? Arrache un plant et regarde les racines.

**Pour des animaux.** Mangent-ils, boivent-ils ? Comment sont les fientes ou les selles ? Restent-ils à l'écart ? Toussent-ils ? Quel âge ont-ils ?

**Pour des poissons.** Viennent-ils chercher l'air en surface ? À quelle heure ? L'eau a-t-elle changé de couleur ou d'odeur ?

## Prends trois photos

1. **De loin,** pour montrer si tout est touché ou seulement un coin.
2. **De près,** nette, en plein jour, sans zoom. Approche-toi.
3. **Une partie saine à côté d'une partie malade.** C'est la photo la plus utile, et celle que personne n'envoie.

Pose une pièce ou un stylo à côté pour donner la taille.

## Remplis cette fiche

| Question | Exemple |
|---|---|
| Quoi ? | Tomate, variété locale, 45 jours |
| Où et combien ? | 600 m² à Kpalimé, un plant sur cinq |
| Depuis quand ? | Trois jours |
| Que vois-tu ? | Taches brunes, d'abord sur les feuilles du bas |
| Qu'est-ce qui a changé ? | Pluie toute la semaine |
| Qu'as-tu déjà donné ? | Un produit vert, le 14, une bouteille pour 15 litres |

La dernière ligne est la plus importante. Garde l'emballage ou photographie l'étiquette. Dis la vérité, même si tu penses avoir fait une erreur : un deuxième produit par-dessus le premier peut faire plus de mal que la maladie.

## Pose une question précise

« Que faire ? » appelle une longue réponse. Essaie plutôt : « Est-ce que je dois arracher les plants touchés, ou est-ce que je peux encore sauver la parcelle ? »

Demande aussi quatre choses avant de raccrocher :

- le nom exact du produit et la quantité ;
- combien de fois, et à quel intervalle ;
- combien de jours attendre avant de récolter, de vendre ou de manger ;
- à quel signe tu sauras que ça va mieux, ou qu'il faut rappeler.

Écris les réponses pendant l'appel, puis relis-les à voix haute à la personne.

## Après

Note ce que tu as fait et la date. Reprends les mêmes trois photos trois jours plus tard, au même endroit. Tu sauras si ça marche, et la prochaine fois tu reconnaîtras le problème tout de suite.

## Le même appel, deux fois

| Ce qu'on entend souvent | Ce qui permet de répondre |
|---|---|
| « Mes tomates jaunissent. » | « Depuis quatre jours, les feuilles du bas jaunissent sur une planche de tomate sur six. Le haut reste vert. J'ai arrosé tous les soirs. » |
| « Mes poules meurent. » | « J'ai 150 pondeuses de 30 semaines. Deux mortes hier, cinq ce matin. Fientes vertes. Dernier vaccin il y a quatre mois. » |
| « Les poissons sont bizarres. » | « À six heures, ils avalent l'air en surface. À midi, ils vont bien. J'ai mis du fumier lundi. » |

Dans la colonne de droite, une personne du métier a déjà deux ou trois pistes. Elle sait quoi te demander ensuite.

## En attendant la réponse

**Tu peux** séparer les malades, retirer les plants les plus touchés, garder l'eau propre, noter chaque jour le nombre de cas.

**Évite** de mélanger des produits, de donner un reste de médicament, de déplacer des bêtes vers un autre village, de composter des plants malades.

## À toi de jouer

Choisis une plante ou une bête en bonne santé. Remplis la fiche et prends les trois photos. Cela prend dix minutes. Le jour où tu en auras besoin, tu auras déjà fait le geste, et tu auras une photo « avant » à montrer.

## Sources

Méthode : équipe Cultiso. Ce guide aide à décrire un problème. Il ne remplace pas l'avis d'un agronome ou d'un vétérinaire.
`,
  }),
];
