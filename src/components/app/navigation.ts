// Navigation à cinq espaces fixes (validée le 28/11/2026, voir CARTOGRAPHIE-ECRANS.md §3 et DESIGN-FRONT.md §5.3).
// Données pures : aucune icône ici, pour pouvoir les tester sans rendu.

export type CleEspace = "accueil" | "projets" | "gestion" | "marche" | "experts";

export interface Espace {
  cle: CleEspace;
  nom: string;
  signature?: string;
  href: string;
  /** Préfixes de route qui activent l'espace (dont les anciennes routes encore servies). */
  prefixes: string[];
  contexteCultisia: "cultisia" | "cultiplan" | "cultima" | "cultiseil";
}

export const ESPACES: Espace[] = [
  { cle: "accueil", nom: "Accueil", href: "/accueil", prefixes: ["/accueil", "/dashboard"], contexteCultisia: "cultisia" },
  {
    cle: "projets",
    nom: "Projets",
    signature: "Cultiplan",
    href: "/projets",
    prefixes: ["/projets", "/cultiplan", "/explorer"],
    contexteCultisia: "cultiplan",
  },
  {
    cle: "gestion",
    nom: "Gestion",
    signature: "Cultima",
    href: "/gestion",
    prefixes: ["/gestion", "/cultima"],
    contexteCultisia: "cultima",
  },
  { cle: "marche", nom: "Marché", href: "/marche/prix", prefixes: ["/marche", "/marches"], contexteCultisia: "cultisia" },
  { cle: "experts", nom: "Experts", signature: "Experts Cultiso", href: "/experts", prefixes: ["/experts", "/cultiseil"], contexteCultisia: "cultiseil" },
];

function correspond(chemin: string, prefixe: string): boolean {
  return chemin === prefixe || chemin.startsWith(`${prefixe}/`);
}

/** L'espace actif d'une route, ou undefined (ex. /cultisia, /compte). */
export function espaceDeRoute(chemin: string | null | undefined): Espace | undefined {
  if (!chemin) return undefined;
  return ESPACES.find((e) => e.prefixes.some((p) => correspond(chemin, p)));
}

/** Seuls les espaces autorisés au rôle sont affichés ; les autres n'existent pas (aucun élément grisé). L'Accueil reste toujours là : c'est le point d'arrivée de chacun. */
export function espacesVisibles(autorises: readonly string[]): Espace[] {
  return ESPACES.filter((e) => e.cle === "accueil" || autorises.includes(e.cle));
}

/** Titres de page pour le fil d'Ariane. */
export const TITRES_ROUTES: [string, string][] = [
  ["/accueil/aujourdhui", "Aujourd'hui"],
  ["/accueil/point", "Le point avec toi"],
  ["/accueil/alertes", "Alertes"],
  ["/accueil/creation", "Créer mon entreprise"],
  ["/accueil", "Accueil"],
  ["/dashboard", "Accueil"],
  ["/projets", "Projets"],
  ["/cultiplan/mes-plans", "Projets"],
  ["/cultiplan", "Projets"],
  ["/explorer", "Explorateur de filières"],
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
  ["/marche/commandes", "Suivi & livraisons"],
  ["/marche/prix/proposer", "Proposer un prix"],
  ["/marche/prix", "Cours des prix"],
  ["/marche/boutique", "Ma boutique"],
  ["/marche/annuaire", "Annuaire"],
  ["/marche", "Marché"],
  ["/marches", "Cours des prix"],
  ["/livreur", "Cultiso Livreur"],
  ["/stockage", "Stockage Cultistock"],
  ["/admin/marche", "Admin Marché"],
  ["/experts", "Experts"],
  ["/cultiseil", "Experts"],
  ["/cultisia", "Cultisia"],
  ["/compte", "Compte"],
];

export function titreDeRoute(chemin: string | null | undefined): string {
  if (!chemin) return "Espace Cultiso";
  const trouve = TITRES_ROUTES.find(([prefixe]) => correspond(chemin, prefixe));
  return trouve ? trouve[1] : "Espace Cultiso";
}

/** Redirections des anciennes routes vers les routes en français (utilisées par next.config). */
export const REDIRECTIONS: { source: string; destination: string }[] = [
  { source: "/dashboard", destination: "/accueil" },
  { source: "/cultima", destination: "/gestion" },
  { source: "/cultima/:path*", destination: "/gestion" },
  { source: "/marches", destination: "/marche/prix" },
  { source: "/cultiseil", destination: "/experts" },
  { source: "/cultiplan/mes-plans", destination: "/projets" },
  { source: "/projets/nouveau", destination: "/cultiplan" },
  // La démo est privée : la page qui la montrait renvoie vers la demande de présentation.
  { source: "/cas-clients", destination: "/demander-une-demo" },
];
