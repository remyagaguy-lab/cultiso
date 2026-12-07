# 🌍 CULTISO - Plateforme d'Intelligence Agrobusiness

**Mission :** Propulser la souveraineté alimentaire africaine en offrant des outils digitaux de pointe aux acteurs de l'agrobusiness.

## 🚀 Le Projet Actuel : MVP (Module Cultiplan)
Cultiso est un écosystème composé de 6 modules (Cultiplan, Cultisia, Cultiseil, Cultishop, Cultistock, Cultigreen). 
Le présent dépôt (MVP - V1) se concentre **exclusivement sur Cultiplan** : un outil de simulation financière et de création de business plans agricoles sous forme de Progressive Web App (PWA).

## 🛠️ Pile Technique (Stack)
* **Frontend :** Next.js (App Router) & TypeScript
* **Design System :** Ant Design (Mobile-First)
* **Backend & Auth :** Supabase (PostgreSQL)
* **Déploiement :** Cloudflare Workers (`npm run build:vinext`, puis `npx wrangler deploy --config dist/server/wrangler.json`)
* **Infrastructure :** Terraform

## 📚 Documentation du projet
Pour comprendre l'architecture et les règles du projet, veuillez consulter les documents suivants :
* 📜 **[Règles Agent]** `AGENTS.md` (À la racine) - Contrat strict pour le développement par l'IA.
* 🏛️ **[Architecture]** `../../2_Pilotage/03_Produit-et-technologie/ADR.md` - Registre des décisions techniques.
* 🗺️ **[Plan de route]** `../../2_Pilotage/03_Produit-et-technologie/ROADMAP.md` - Le backlog et la méthode MoSCoW.
* 🎨 **[Parcours Utilisateur]** `../../2_Pilotage/03_Produit-et-technologie/UX_FLOW.md` - Arborescence et flux de données (Mode Invité).

---
*Ce projet est développé en "Vibe Coding" avec le support d'agents IA autonomes, sous la supervision d'un Tech Lead humain.*
