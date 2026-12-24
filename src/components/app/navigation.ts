// Navigation à cinq espaces fixes (ARCHITECTURE-ESPACES.md §1 et §6, PLAN-REFONTE-2027.md §2.3).
// Données pures : aucune icône ici, pour pouvoir les tester sans rendu.

export type CleEspace = "accueil" | "gestion" | "cultisia" | "projets" | "marche";

export interface Espace {
  cle: CleEspace;
  nom: string;
  href: string;
  /** Préfixes de route qui activent l'espace (dont les anciennes routes encore redirigées). */
  prefixes: string[];
}

export const ESPACES: Espace[] = [
  { cle: "accueil", nom: "Accueil", href: "/accueil", prefixes: ["/accueil", "/dashboard"] },
  { cle: "gestion", nom: "Gestion", href: "/gestion", prefixes: ["/gestion", "/cultima"] },
  { cle: "cultisia", nom: "Cultisia", href: "/cultisia", prefixes: ["/cultisia", "/experts", "/cultiseil"] },
  { cle: "projets", nom: "Projets", href: "/projets", prefixes: ["/projets", "/cultiplan", "/explorer"] },
  { cle: "marche", nom: "Marché", href: "/marche/prix", prefixes: ["/marche", "/marches", "/livreur"] },
];

function correspond(chemin: string, prefixe: string): boolean {
  return chemin === prefixe || chemin.startsWith(`${prefixe}/`);
}

/** L'espace actif d'une route, ou undefined (ex. /compte, portails). */
export function espaceDeRoute(chemin: string | null | undefined): Espace | undefined {
  if (!chemin) return undefined;
  return ESPACES.find((e) => e.prefixes.some((p) => correspond(chemin, p)));
}

/** Seuls les espaces autorisés au rôle sont affichés ; les autres n'existent pas (aucun élément grisé). L'Accueil reste toujours là : c'est le point d'arrivée de chacun. */
export function espacesVisibles(autorises: readonly string[]): Espace[] {
  const normalises = new Set(autorises.map((a) => (a === "experts" ? "cultisia" : a)));
  return ESPACES.filter((e) => e.cle === "accueil" || normalises.has(e.cle));
}

/** Titres de page pour le fil d'Ariane. */
export const TITRES_ROUTES: [string, string][] = [
  ["/accueil/aujourdhui", "À faire"],
  ["/accueil/point", "Le point avec toi"],
  ["/accueil/alertes", "Alertes"],
  ["/accueil/creation", "Créer mon entreprise"],
  ["/accueil", "Accueil"],
  ["/dashboard", "Accueil"],
  ["/projets/explorer/semences", "Semences et engrais"],
  ["/projets/explorer", "Explorateur de filières"],
  ["/projets/nouveau", "Nouveau projet"],
  ["/projets/lexique", "Lexique"],
  ["/projets/plans", "Projets"],
  ["/projets/dossier", "Projets"],
  ["/projets", "Projets"],
  ["/cultiplan/mes-plans", "Projets"],
  ["/cultiplan", "Projets"],
  ["/explorer", "Explorateur de filières"],
  ["/gestion/taches", "Tâches"],
  ["/gestion/journal", "Journal"],
  ["/gestion/ressources", "Ressources"],
  ["/gestion/equipe", "Équipe et temps"],
  ["/gestion/finances", "Finances"],
  ["/gestion/terrain", "Terrain"],
  ["/gestion/activites", "Activités et sites"],
  ["/gestion/parametres", "Paramètres de l'entreprise"],
  ["/gestion", "Gestion"],
  ["/cultima", "Gestion"],
  ["/marche/catalogue", "Place de marché"],
  ["/marche/demandes-b2b", "Devis & Contrats B2B"],
  ["/marche/demandes", "Demandes & WhatsApp"],
  ["/livreur/societe", "Société de livraison"],
  ["/livreur", "Mes courses"],
  ["/marche/commandes", "Mes achats"],
  ["/marche/prix/proposer", "Proposer un prix"],
  ["/marche/prix", "Cours des prix"],
  ["/marche/boutique", "Ma boutique"],
  ["/marche/annuaire", "Annuaire"],
  ["/marche", "Marché"],
  ["/marches", "Cours des prix"],
  ["/stockage", "Stockage"],
  ["/admin/marche", "Admin Marché"],
  ["/cultisia/experts/nouvelle", "Demander un expert"],
  ["/cultisia/experts", "Experts"],
  ["/experts", "Experts"],
  ["/cultiseil", "Experts"],
  ["/cultisia", "Cultisia"],
  ["/compte", "Compte"],
  ["/accueil/liens", "Mes partages"],
  ["/gestion/missions", "Travail saisonnier"],
  ["/gestion/cooperative", "Coopérative"],
  ["/gestion/conservation", "Conservation"],
  ["/marche/listes", "Mes listes d'achat"],
  ["/moi/cuisine", "Cuisine"],
  ["/moi/travail", "Travail"],
  ["/moi/formations", "Formations"],
  ["/moi/releves", "Relevés de prix"],
  ["/moi/evoluer", "Faire plus"],
  ["/moi/devenir", "Devenir partenaire ou expert"],
  ["/moi/suivis", "Mes suivis"],
  ["/moi", "Mon espace"],
  ["/partenaire/dossiers", "Dossiers"],
  ["/partenaire/suivis", "Portefeuille"],
  ["/partenaire/programmes", "Programmes"],
  ["/partenaire/formations", "Formations"],
  ["/partenaire/rapports", "Rapports"],
  ["/partenaire", "Accueil"],
  ["/expert/missions", "Missions"],
  ["/expert/agenda", "Agenda"],
  ["/expert/gains", "Gains"],
  ["/expert", "Accueil"],
  ["/equipe/verifications", "Vérifications"],
  ["/equipe/supervision", "Supervision"],
  ["/equipe/releves", "Relevés de prix"],
  ["/equipe", "Accueil"],
];

export function titreDeRoute(chemin: string | null | undefined): string {
  if (!chemin) return "Espace Cultiso";
  // Le préfixe le plus long l'emporte : « /accueil/liens » avant « /accueil ».
  const trouve = TITRES_ROUTES.filter(([prefixe]) => correspond(chemin, prefixe)).sort((a, b) => b[0].length - a[0].length)[0];
  return trouve ? trouve[1] : "Espace Cultiso";
}

/** Redirections des anciennes routes vers les routes par espace (utilisées par next.config). */
export const REDIRECTIONS: { source: string; destination: string }[] = [
  { source: "/dashboard", destination: "/accueil" },
  { source: "/cultima", destination: "/gestion" },
  { source: "/cultima/:path*", destination: "/gestion" },
  { source: "/marches", destination: "/marche/prix" },
  { source: "/cultiseil", destination: "/cultisia/experts" },
  { source: "/experts", destination: "/cultisia/experts" },
  { source: "/experts/:path*", destination: "/cultisia/experts/:path*" },
  { source: "/explorer", destination: "/projets/explorer" },
  { source: "/explorer/semences", destination: "/projets/explorer/semences" },
  { source: "/cultiplan", destination: "/projets/nouveau" },
  { source: "/cultiplan/mes-plans", destination: "/projets" },
  { source: "/cultiplan/lexique", destination: "/projets/lexique" },
  { source: "/cultiplan/plans/:path*", destination: "/projets/plans/:path*" },
  { source: "/cultiplan/projets/:path*", destination: "/projets/dossier/:path*" },
  { source: "/entreprises", destination: "/travailler-en-equipe" },
  // La démo est privée : la page qui la montrait renvoie vers la demande de présentation.
  { source: "/cas-clients", destination: "/demander-une-demo" },
];
