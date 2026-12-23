/**
 * Les ouvertures de toutes les pages publiques : titre, phrase d'introduction, photo et texte pour Google.
 * Ce sont les valeurs de départ. L'administration (« Pages du site ») peut les remplacer sans toucher au code.
 */
import type { ClePhoto } from "./photos";
import { PRODUITS } from "./produits";
import { SOLUTIONS } from "./solutions";

export interface PageSite { cle: string; groupe: "Accueil" | "Produit" | "Solutions" | "Apprendre" | "Cultiso"; nom: string; chemin: string; titre: string; texte: string; photo?: ClePhoto; seoTitre: string; seoDescription: string }

const PHOTOS_PRODUIT: Record<string, ClePhoto> = { accueil: "champ-manioc", gestion: "sarclage-houe", projets: "carnet-champ", marche: "vendeuse-ignames", experts: "laboratoire-tomate" };
const PHOTOS_SOLUTION: Record<string, ClePhoto> = {
  cultures: "maraicher", elevage: "poules-batiment", pisciculture: "pecheur", transformation: "usine-carnet",
  "porteurs-de-projet": "portrait-houe", exploitants: "champ-manioc", cooperatives: "equipe-labour", financeurs: "parcelles-ciel",
};

export const PAGES_SITE: PageSite[] = [
  { cle: "accueil", groupe: "Accueil", nom: "Page d'accueil", chemin: "/",
    titre: "L'agrobusiness africain, sans improvisation.",
    texte: "Cultures, élevage, poisson, transformation : prépare ton projet, organise le travail, suis ta production et vends mieux. Tout est au même endroit, sur ton téléphone.",
    seoTitre: "Cultiso | L'agrobusiness africain, sans improvisation", seoDescription: "Cultures, élevage, pisciculture, transformation : prépare ton projet, organise le travail de l'équipe, suis ta production, demande conseil et vends mieux." },
  { cle: "intelligence", groupe: "Produit", nom: "Cultisia", chemin: "/intelligence", photo: "agricultrice-labour",
    titre: "Demande. Elle répond avec ses sources.",
    texte: "Cultisia est l'intelligence artificielle de Cultiso. Une plante malade, une bête qui ne mange plus, une tâche à noter : parle-lui comme à un conseiller. Rien n'est enregistré sans ton accord.",
    seoTitre: "Cultisia, l'intelligence artificielle agricole | Cultiso", seoDescription: "Cultisia répond à tes questions agricoles avec ses sources, connaît ton activité et prépare ce qu'il faut noter. Tu confirmes toujours." },
  { cle: "produits", groupe: "Produit", nom: "Le produit", chemin: "/produits", photo: "marchande-commande",
    titre: "Cinq espaces, une seule exploitation.",
    texte: "Préparer, produire, travailler en équipe, demander conseil, vendre. Ce que tu notes une fois sert partout.",
    seoTitre: "Le produit | Cultiso", seoDescription: "Accueil, Gestion, Cultisia, Projets et Marché : cinq espaces reliés pour conduire une entreprise agricole." },
  ...PRODUITS.map((p): PageSite => ({ cle: `produits/${p.slug}`, groupe: "Produit", nom: p.nom, chemin: `/produits/${p.slug}`, photo: PHOTOS_PRODUIT[p.slug], titre: p.titre, texte: p.texte, seoTitre: `${p.nom} | Cultiso`, seoDescription: p.description })),
  { cle: "fonctionnalites", groupe: "Produit", nom: "Fonctionnalités", chemin: "/fonctionnalites",
    titre: "Tout ce que Cultiso sait faire.",
    texte: "Cherche une tâche, vois où elle se fait. Ce qui n'est pas encore ouvert est indiqué.",
    seoTitre: "Toutes les fonctionnalités | Cultiso", seoDescription: "La liste complète des fonctions de Cultiso, espace par espace, avec ce qui est disponible et ce qui arrive." },
  { cle: "visite-guidee", groupe: "Produit", nom: "Visite guidée", chemin: "/visite-guidee",
    titre: "Fais le tour en cinq minutes.",
    texte: "Suis une exploitation d'exemple, de l'idée à la vente. Aucun compte à créer.",
    seoTitre: "Visite guidée | Cultiso", seoDescription: "Découvre Cultiso pas à pas sur une exploitation d'exemple, sans créer de compte." },
  { cle: "application-mobile", groupe: "Produit", nom: "Sur ton téléphone", chemin: "/application-mobile", photo: "champ-melange",
    titre: "Au champ, ton téléphone suffit.",
    texte: "Cultiso s'ouvre dans le navigateur, sans rien installer. L'application Android est en préparation.",
    seoTitre: "Cultiso sur téléphone", seoDescription: "Utilise Cultiso depuis le navigateur de ton téléphone et ajoute-le à ton écran d'accueil. L'application Android est en préparation." },
  { cle: "comparer", groupe: "Produit", nom: "Cahier, tableur ou Cultiso", chemin: "/comparer", photo: "carnet-champ",
    titre: "Le cahier garde. Cultiso t'aide à agir.",
    texte: "Ton cahier et ton tableur ont leurs qualités. Voici, sans détour, ce qu'ils font bien et le moment où ils te lâchent.",
    seoTitre: "Cahier, tableur ou Cultiso : que choisir ?", seoDescription: "Comparaison honnête entre un cahier de campagne, un tableur et Cultiso pour suivre une exploitation agricole." },
  { cle: "tarifs", groupe: "Produit", nom: "Tarifs", chemin: "/tarifs",
    titre: "Commence gratuitement. Paie quand ça te sert.",
    texte: "Le compte est gratuit et la première simulation est offerte. L'abonnement ouvre la suite.",
    seoTitre: "Tarifs | Cultiso", seoDescription: "Un compte gratuit avec une première simulation offerte, puis un abonnement pour gérer toute l'exploitation." },
  { cle: "securite", groupe: "Produit", nom: "Sécurité et données", chemin: "/securite", photo: "champ-rangs",
    titre: "Ce que tu notes reste à toi.",
    texte: "Tes activités, ton équipe, tes ventes, tes clients : personne d'autre ne les voit si tu ne le décides pas.",
    seoTitre: "Sécurité et données | Cultiso", seoDescription: "Comment Cultiso protège les informations de ton exploitation : accès par rôle, partage au choix, consultations enregistrées." },
  { cle: "solutions", groupe: "Solutions", nom: "Toutes les solutions", chemin: "/solutions", photo: "usine-jus",
    titre: "Ton métier a ses mots. Cultiso les parle.",
    texte: "Une bande n'est pas une parcelle, une fournée n'est pas une pêche. Trouve la page qui te ressemble.",
    seoTitre: "Solutions par activité et par situation | Cultiso", seoDescription: "Cultures, élevage, pisciculture, transformation : Cultiso s'adapte à ton activité et à ta situation." },
  ...SOLUTIONS.map((s): PageSite => ({ cle: `solutions/${s.slug}`, groupe: "Solutions", nom: s.nom, chemin: `/solutions/${s.slug}`, photo: PHOTOS_SOLUTION[s.slug], titre: s.titre, texte: s.texte, seoTitre: `${s.nom} | Cultiso`, seoDescription: s.resume })),
  { cle: "filieres", groupe: "Solutions", nom: "Fiches par activité", chemin: "/filieres",
    titre: "Choisis ton activité les yeux ouverts.",
    texte: "Combien de temps ça dure, ce qu'il faut réunir, ce qui peut mal tourner, et les questions à poser avant de te lancer.",
    seoTitre: "Fiches par activité | Cultiso", seoDescription: "Tomate, maïs, soja, poulet, tilapia, gari : durée du cycle, premières dépenses, risques et questions à poser." },
  { cle: "entreprises", groupe: "Solutions", nom: "Entreprises et institutions", chemin: "/entreprises", photo: "usine-jus",
    titre: "Plusieurs sites, une seule lecture.",
    texte: "Agro-industries, coopératives et institutions : donne à chaque équipe son accès, et garde la vue d'ensemble.",
    seoTitre: "Cultiso pour les entreprises et les institutions", seoDescription: "Pour les agro-industries, les coopératives et les institutions : plusieurs activités, des accès par rôle et un suivi partagé." },
  { cle: "apprendre", groupe: "Apprendre", nom: "Apprendre", chemin: "/apprendre", photo: "agricultrice-labour",
    titre: "Une bonne décision commence par une bonne question.",
    texte: "Des guides, des articles et des prix en accès libre, écrits pour les fermes d'ici.",
    seoTitre: "Apprendre | Cultiso", seoDescription: "Guides pratiques, analyses de prix et de rendements, cours des marchés : des ressources gratuites pour mieux décider." },
  { cle: "blog", groupe: "Apprendre", nom: "Blog", chemin: "/blog",
    titre: "Ce qui se passe ici, et ce que tu peux en faire.",
    texte: "Pluie, récoltes, élevage, prix, financement : nous étudions ce qui a été mesuré au Togo et nous l'expliquons simplement.",
    seoTitre: "Blog | Cultiso", seoDescription: "Analyses et conseils pour l'entreprise agricole au Togo et en Afrique de l'Ouest, avec les sources." },
  { cle: "guides", groupe: "Apprendre", nom: "Guides", chemin: "/guides",
    titre: "Les méthodes, une étape après l'autre.",
    texte: "Prends un guide, un cahier et une heure. Tu repars avec un travail fait.",
    seoTitre: "Guides pratiques | Cultiso", seoDescription: "Monter son plan d'affaires, lire un prix, tenir sa campagne, préparer une question à un expert : la méthode pas à pas." },
  { cle: "centre-daide", groupe: "Apprendre", nom: "Centre d'aide", chemin: "/centre-daide",
    titre: "Comment pouvons-nous t'aider ?",
    texte: "Tape un mot, par exemple « stock » ou « mot de passe ».",
    seoTitre: "Centre d'aide | Cultiso", seoDescription: "Créer son compte, simuler un projet, comprendre un résultat, inviter son équipe : les réponses sur Cultiso." },
  { cle: "contact", groupe: "Cultiso", nom: "Contact", chemin: "/contact", photo: "portrait-houe",
    titre: "Écris-nous, une personne te lira.",
    texte: "Une question, un problème, une idée de partenariat : dis-nous l'essentiel et comment te joindre.",
    seoTitre: "Contact | Cultiso", seoDescription: "Écrire à l'équipe de Cultiso : question, problème de compte, partenariat ou candidature." },
  { cle: "demander-une-demo", groupe: "Cultiso", nom: "Demander une démo", chemin: "/demander-une-demo", photo: "commercant-legumes",
    titre: "Vois Cultiso sur ton propre cas.",
    texte: "Laisse un contact. Nous te rappelons pour fixer une réunion et te montrer ce qui sert à ton activité.",
    seoTitre: "Demander une démo | Cultiso", seoDescription: "Une présentation de Cultiso en réunion, à partir de ton activité et de tes questions." },
  { cle: "a-propos", groupe: "Cultiso", nom: "À propos", chemin: "/a-propos", photo: "agricultrice-labour",
    titre: "Une ferme est une entreprise. Elle mérite ses outils.",
    texte: "Cultiso est né au Togo d'un constat simple : ceux qui nourrissent le pays travaillent encore avec un cahier et la mémoire.",
    seoTitre: "À propos | Cultiso", seoDescription: "Pourquoi Cultiso existe, ce que nous construisons et les règles que nous suivons." },
  { cle: "partenaires", groupe: "Cultiso", nom: "Partenaires", chemin: "/partenaires", photo: "commercant-legumes",
    titre: "Ce que tu sais peut servir à des milliers de fermes.",
    texte: "Recherche, conseil, finance, organisations paysannes : construisons des références fiables, ensemble.",
    seoTitre: "Partenaires | Cultiso", seoDescription: "Travailler avec Cultiso : recherche, conseil agricole, financement et organisations de producteurs." },
  { cle: "carrieres", groupe: "Cultiso", nom: "Rejoindre Cultiso", chemin: "/carrieres", photo: "maraicher",
    titre: "Le terrain d'abord, le logiciel ensuite.",
    texte: "Nous cherchons des personnes qui connaissent l'agriculture d'ici et qui aiment les choses bien faites.",
    seoTitre: "Rejoindre Cultiso", seoDescription: "Experts agricoles, vétérinaires et contributeurs : comment proposer ton aide à Cultiso." },
];
export const pageDepart = (cle: string): PageSite => {
  const p = PAGES_SITE.find((x) => x.cle === cle);
  if (!p) throw new Error(`Page inconnue : ${cle}`);
  return p;
};
