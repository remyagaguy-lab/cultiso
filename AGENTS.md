# Projet : CULTISO (MVP - Module Cultiplan)

**Mission :** Progressive Web App (PWA) d'Intelligence Agrobusiness pour la conquête de la souveraineté alimentaire africaine.
**Mode de fonctionnement :** L'application est centrée sur le module Cultiplan (business plan agricole).

## 1. La Pile Technique (Stack)
*   **Frontend & Framework :** Next.js avec TypeScript strict.
*   **UI / Design :** Librairie Ant Design (Design system v1 (Clair/Nuit) : rôles de couleur uniquement, jamais de valeur en dur ; source unique `src/design-system/tokens.json` (`npm run ds:jetons`) ; page `/design-system` ; polices : *Inter* et *Plus Jakarta Sans*).
*   **Backend, BDD & Auth :** Supabase (PostgreSQL & Supabase Auth).
*   **Contenu du site public :** Cloudflare D1 (articles, pages, aide, messages) et R2 (photos, PDF), décision de Remyaga du 23/12/2026. Schéma : `cloudflare/d1/migrations/` ; règles : `src/lib/site/base/executer.ts`. Jamais de contenu du site dans Supabase.
*   **Communication API :** REST.
*   **Hébergement & Déploiement :** Cloudflare Workers (vinext, `wrangler.jsonc`) ; service Python sur Cloudflare Containers (`cloudflare/perception/`). Vercel abandonné le 07/12/2026. Déployer : `npm run build:vinext` puis `npx wrangler deploy --config dist/server/wrangler.json`.
*   **Infrastructure as Code (IaC) :** Terraform.

## 2. Règles strictes de développement (Contrat Agent)

✅ **TU DOIS (MUST) :**
*   **Architecture Applicative :** Suivre une architecture "Monolithe Modulaire". Isoler le code du module `Cultiplan` pour permettre l'ajout futur des modules `Cultishop`, `Cultisia`, etc.
*   **Approche Mobile-First :** L'interface DOIT être 100% responsive en utilisant le système de grille d'Ant Design.
*   **Compte obligatoire :** toute simulation demande un compte ; il n'y a pas de mode invité. Une seule simulation gratuite par compte (`socle.parametres.quota_projets_gratuits`, appliquée par la base). Un seul parcours guidé, où seule l'écriture libre à Cultisia consomme des crédits.
*   **Espace vide et démo :** un nouvel inscrit arrive sur un espace vide, sans donnée d'exemple. La démo « Domaine de Kloto » n'est visible que de son compte propriétaire, distinct de l'administrateur. « Demander une démo » enregistre la demande en base, sans aucun envoi. La démo est privée : la présentation se fait par nous, sur son compte, à la demande ; aucune de ses données n'apparaît sur le site public ni dans un autre compte. Seule la visite guidée est publique (à refaire de zéro, précision de Remyaga du 12/12).
*   **Base de données :** suivre `ARCHITECTURE-SOCLE.md` et `SCHEMA-SOCLE.md` (`2_Pilotage/03_Produit-et-technologie/`, dossier du projet). Schéma dans `supabase/migrations/` (pas encore appliqué en ligne) ; l'ancien est dans `supabase/99_archives/`, à ne pas modifier.
*   **Sécurité :** Garantir un Mode Privé strict en V1 (Row Level Security sur Supabase). Les rôles avancés (Cultiseil) sont repoussés à la V2.
*   **Navigation Globale :** Implémenter la navigation avec des Mega Menus pour "Produits" et "Solutions" (structure spécifique : 2 colonnes de texte + 1 Cadre visuel d'appel à l'action sur la droite), et un lien simple "Blog".

*   **Règles de marque :** suivre `1_Gouvernance/01_Identite-et-marque/REGLES-DE-MARQUE.md` (dossier du projet) : aucun enfant visible, aucune photo faible, des mots simples, tous les métiers à égalité, aucun chiffre ni témoignage inventé.
*   **Chiffres :** Aucun chiffre inventé dans un guide, une fiche ou un article : un montant vient d'un relevé publié et daté, ou d'un calcul fait à partir de ce relevé. Sinon, la case reste vide et le lecteur met le sien. Le terrain se demande toujours (« j'en ai un » ou « je le loue »), jamais compté d'office. Liste des montants permis : `src/contenu/montants.ts`, contrôlée par `montants.test.ts`.

🟡 **TU DEVRAIS (SHOULD) :**
*   Utiliser le SDK officiel `@supabase/supabase-js` pour communiquer avec la base de données.
*   Séparer strictement la logique complexe des calculs financiers (rentabilité) de l'interface visuelle.
*   Créer le parcours de création de projet Cultiplan sous forme de **Tunnel pas-à-pas (Wizard)**.
*   Écrire des tests automatisés en parallèle du code.

❌ **TU NE DOIS SOUS AUCUN PRÉTEXTE (MUST NOT) :**
*   Stocker des "secrets" (Clés API, mots de passe) en clair dans le code. Utiliser systématiquement les variables d'environnement.
*   Créer une page "Témoignages" ou inventer un avis de client. Les pages Tarifs et Apprendre existent depuis le 22/12/2026 (décision de Remyaga) ; aucun montant tant qu'il n'est pas fixé.
*   Modifier l'architecture validée sans demander l'autorisation expresse de l'utilisateur.

## 3. Exigences d'Excellence (Inspirées des Skills Pro Max)

À partir de maintenant, le développement obéit aux standards des meilleurs experts mondiaux :

💎 **UI/UX Pro Max & Awesome Design :**
*   L'interface doit être épurée, minimaliste (Swiss Style) avec beaucoup d'espace blanc (whitespace).
*   Typographie stricte et contraste élevé. Pas de fioritures inutiles.

✨ **Make Interfaces Feel Better :**
*   Les micro-interactions sont obligatoires (transitions douces, hover states, scale-on-press).
*   Chaque attente utilisateur doit avoir un feedback visuel (skeletons, spinners élégants).

☢️ **Thermo-Nuclear Code Quality & Vercel Best Practices :**
*   Aucune erreur TypeScript n'est tolérée (`any` est banni).
*   Séparation stricte des composants Serveur et Client.
*   Privilégier la composition (Server Components passing data to Client Components) au lieu du prop-drilling.
*   Gestion des erreurs robuste (Try/Catch typés).

👁️ **Apex (Testing) & AccessLint :**
*   Le code doit être robuste : anticiper les "edge cases" et valider silencieusement avant validation.
*   L'accessibilité n'est pas optionnelle (ARIA labels, focus visible, navigation clavier fluide).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Tailles : précises, jamais grossies (règle de Remyaga, 23/12/2026)

* La hauteur d'un bouton, d'un champ, d'un onglet ou d'un filtre vient toujours d'un jeton : `--cible-min`, `--cible-tactile`, `--cible-grande` (28, 32, 40 px à la souris ; 36, 44, 48 px au doigt). Texte `--texte-controle`, icône `--icone-controle`. Source : `src/design-system/tokens.json`, puis `npm run ds:jetons`.
* En Tailwind : `min-h-(--cible-tactile)`, jamais `min-h-11` ni `h-10`.
* Un seul signe pour l'état actif. Aucun cadre autour d'une icône déjà colorée, aucun contour ajouté au clic. L'espace gagné aère, il n'agrandit pas.
* Avant de montrer un écran : captures à 1440, 820 et 390 px et mesure des hauteurs. Le test `src/design-system/__tests__/tailles.test.ts` refuse les écarts ; une exception s'écrit en commentaire « taille : raison » sur la même ligne.
* Règle complète : `REGLES-DE-MARQUE.md`, partie 6 (dossier du projet).

## Emplacement du projet
Ce dépôt a été déplacé le 2026-11-18 de `Carrière/Business/Cultiso` vers `Carrière/Business/Orkedio/Projets/Cultiso/3_Execution/cultiso.com` (racine de ce dépôt) (dossier `Professionnel`). Historique des déplacements : `Professionnel/README.md` et `Professionnel/Brain/00 Système/Journal des déplacements.md`.
