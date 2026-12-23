# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Entrepreneurs agricoles d'Afrique de l'Ouest (notamment au Togo) : exploitants professionnels de petite à moyenne taille, très petites entreprises agricoles, porteurs de projet, coopératives, unités de transformation et prestataires de services ruraux. Publics secondaires : conseillers et experts agronomes/zootechniciens, ainsi que les acheteurs et fournisseurs opérant sur la place de marché. Un mode invité permet de découvrir et tester l'application avant toute création de compte.

## Product Purpose

Cultiso est un logiciel intégré de conception, de pilotage et de commercialisation pour l'entreprise agricole (`Entreprise > Site > Activité > Cycle > Tâche`), structuré en cinq espaces fixes :

- **Accueil** : vue synthétique de l'entreprise et guidage opérationnel quotidien (*Aujourd'hui*).
- **Projets** (*Cultiplan*) : exploration de filières, simulation financière multi-scénarios, financement, seuils de rentabilité et dossiers bancables.
- **Gestion** (*Cultima*) : feuille de route, tâches, ressources, équipe, suivi financier plan contre réel, mesures terrain et journal d'opérations.
- **Marché** : place de marché transactionnelle complète (catalogue filtrable, fiches lots traçables, panier, paiement Mobile Money / virement / livraison, suivi de livraison en direct), vitrine vendeur (*Ma boutique*), cours des prix observés et annuaire professionnel.
- **Experts** : mise en relation avec un conseiller humain, vérification de plans et validation du référentiel métier.

**Cultisia**, l'intelligence agricole transversale de Cultiso, intervient dans les cinq espaces selon cinq rôles (experte, analyste, conceptrice, opératrice et guide proactif).

## Positioning

Contrairement à un outil de gestion générique qui démarre vide, Cultiso arrive pré-rempli par un référentiel agricole validé pour l'Afrique de l'Ouest, relié aux prix locaux et à la mémoire opérationnelle de l'entreprise (`Entreprise > Site > Activité > Cycle > Tâche`). L'utilisateur peut simuler et parcourir l'entreprise de démonstration *Domaine de Kloto* en mode invité avant toute inscription.

## Operating Context

- **Connectivité et usage terrain** : accès internet parfois intermittent et usage mobile fréquent ; les brouillons, parcours guidés et paniers s'appuient sur une persistance locale légère (`localStorage`) et une ergonomie tactile mobile-first.
- **Unité monétaire et langue** : application en **français**, montants exprimés exclusivement en **FCFA**.
- **Vocabulaire adaptatif** : l'entité interne *Cycle* s'affiche selon le type d'activité (*campagne*, *bande*, *lot*, *mission*).
- **Entreprise de démonstration intégrée** : *Domaine de Kloto* (données fictives couvrant tomate, poulet de chair, gari, labour et projet tilapia, calculées par le moteur Cultiplan).

## Capabilities and Constraints

- **Structure fixe en cinq espaces** : l'utilisateur organise ses sites, activités et cycles, ainsi que ses vues et widgets, mais ne crée pas d'espaces personnalisés.
- **Niveaux d'accompagnement par activité** : *Guidé* (pas-à-pas), *Assisté* ou *Autonome*, réglables indépendamment pour chaque activité.
- **Traçabilité et calculs déterministes** : tout chiffre budgétaire ou tarifaire porte son origine (*référence validée*, *estimation*, *ajustée au terrain*, *saisie*, *proposée par Cultisia*) ; les calculs financiers sortent d'un moteur testé et non d'approximations de l'IA.
- **Garde-fous métier** : aucune posologie phytosanitaire ou vétérinaire n'est improvisée hors données homologuées/validées ou renvoi vers un expert ; toute action d'écriture initiée par Cultisia requiert confirmation utilisateur.
- **Périmètre exclu** : pas de réseau social, de forum ou de bibliothèque communautaire publique ; pas d'offres d'emploi ou de stages (portés par YouthLinkIA) ; aucun secret ni donnée client fictive présentée comme réelle.
- **Écosystème dépôt** : application web Next.js (App Router) avec React, Ant Design, Tailwind CSS et Supabase dans `3_Execution/cultiso.com` (`3_Execution/Modules/` et `3_Execution/99_Archives/` restent gelés/archivés).

## Brand Commitments

- **Nom et signatures** : **Cultiso** (Orkedio · Filière agrobusiness), assistant **Cultisia**, et signatures métier *Cultiplan*, *Cultima*, *Cultistock*, *Cultiseil*.
- **Voix de la marque** : professionnelle, claire, pragmatique, pédagogique sans jargon inutile, respectueuse aussi bien des débutants guidés que des exploitants aguerris.
- **Actifs et référentiels engagés** : kit logo vectoriel dans `public/logo/kit/`, éléments identitaires dans `1_Gouvernance/01_Identite-et-marque/Identité/`, charte applicative dans `2_Pilotage/03_Produit-et-technologie/DESIGN-FRONT.md` et tokens générés depuis `Orkedio/Groupe/1_Gouvernance/01_Identite-et-marque/identite-visuelle/07-design-system/`.

## Evidence on Hand

- **Jeu de données de démonstration (fictif)** : `3_Execution/90_Ressources/Entreprise-demo/` (`entreprise-demo.json`, `entreprise-demo.calculs.json`) et spécification `2_Pilotage/03_Produit-et-technologie/ENTREPRISE-DEMO.md`.
- **Corpus documentaire et observatoire des prix** : `3_Execution/90_Ressources/Base de connaissances/` (`RAG_Cultiso`, `Donnée prix`) et script `scripts/scrape_agridigitale.ts`.
- **Photographies et visuels du dépôt** : `public/images/marche/*.jpg`, `public/images/cultiplan_iso.jpg`, `public/images/cultiseil_iso.jpg`, `public/images/cultishop_iso.jpg`, `public/images/cultisia_iso.jpg`, `public/hero-bg.jpeg`, `public/logo/kit/`.
- **Absences à ne pas fabriquer** : aucun témoignage client réel, aucune étude de cas terrain publiée ni métrique de clients réels en production n'existent dans le dépôt à ce stade.

## Product Principles

1. **Arriver rempli, jamais devant une page blanche** : proposer d'emblée filières, budgets, étapes et données locales prêts à adapter.
2. **Séparer calcul, savoir validé et estimation** : afficher l'origine et la certitude de chaque donnée sans jamais inventer de chiffre ni de prescription critique.
3. **Apporter la valeur avant l'inscription** : permettre de simuler un projet, explorer la ferme démo et parcourir le marché avant de créer un compte.
4. **Relier conception, exécution et débouchés** : assurer la continuité des données entre *Projets* (prévu), *Gestion* (réel) et *Marché* (ventes, achats et prix).

## Accessibility & Inclusion

- Conformité visée WCAG AA en modes clair et sombre, commandes de 44 px au doigt (36 px pour les petites) et de 32 px à la souris, jamais plus grosses que nécessaire pour l'usage smartphone sur le terrain, textes courts et saisie guidée adaptée à des niveaux variés d'aisance numérique.
