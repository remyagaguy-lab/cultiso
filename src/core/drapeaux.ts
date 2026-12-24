// Ce qui est montré (table socle.drapeaux) : « on ne montre que ce qui marche ». Décision du 07/12 : au lancement, le
// Marché n'ouvre que les prix. Rien n'est supprimé : passer un drapeau à « actif » en base rouvre la rubrique.
export type Drapeau = "marche.vendre" | "marche.acheter" | "marche.annuaire" | "marche.livraison" | "marche.approvisionnement" | "commerce.transactionnel" | "personne.foyer" | "personne.travail" | "personne.formation" | "personne.releves" | "personne.passages" | "reseau.liens" | "reseau.cooperative" | "reseau.partenaires" | "reseau.experts" | "reseau.conservation" | "reseau.verifications";

// Le premier préfixe qui correspond l'emporte.
// « commerce.transactionnel » garde fermé ce qui vit encore sur des données de démonstration : ouvrir le Marché réel
// (« marche.acheter », « marche.vendre », « marche.livraison ») ne doit jamais montrer une offre d'exemple.
const RUBRIQUES: [string, Drapeau][] = [
  ["/marche/catalogue", "marche.acheter"],
  ["/marche/commandes", "marche.acheter"],
  ["/marche/boutique", "marche.vendre"],
  ["/marche/annuaire", "marche.annuaire"],
  ["/livreur", "marche.livraison"],
  ["/marche/listes", "marche.approvisionnement"],
  // Un drapeau par métier : la banque peut ouvrir sans la coopérative, et l'inverse.
  ["/moi/cuisine", "personne.foyer"],
  ["/moi/travail", "personne.travail"],
  ["/gestion/missions", "personne.travail"],
  ["/moi/formations", "personne.formation"],
  ["/partenaire/formations", "personne.formation"],
  ["/moi/releves", "personne.releves"],
  ["/equipe/releves", "personne.releves"],
  ["/moi/evoluer", "personne.passages"],
  ["/moi/suivis", "reseau.liens"],
  ["/accueil/liens", "reseau.liens"],
  ["/moi/devenir", "reseau.partenaires"],
  ["/partenaire", "reseau.partenaires"],
  ["/gestion/cooperative", "reseau.cooperative"],
  ["/gestion/conservation", "reseau.conservation"],
  ["/expert", "reseau.experts"],
  ["/equipe", "reseau.verifications"],
  ["/marche/offre", "commerce.transactionnel"],
  ["/marche/demandes", "commerce.transactionnel"],
  ["/marche/demandes-b2b", "commerce.transactionnel"],
  ["/marche/suivi", "commerce.transactionnel"],
  ["/stockage", "commerce.transactionnel"],
  ["/admin/marche", "commerce.transactionnel"],
  ["/place-du-marche", "commerce.transactionnel"],
  ["/api/marche", "commerce.transactionnel"],
];

const sans = (adresse: string) => adresse.split(/[?#]/)[0];

export function drapeauDuChemin(adresse: string): Drapeau | null {
  const chemin = sans(adresse);
  if (chemin === "/marche") return "marche.acheter";
  // La vitrine publique d'une boutique montre encore des exemples.
  if (/^\/marche\/boutique\/./.test(chemin)) return "commerce.transactionnel";
  return RUBRIQUES.find(([p]) => chemin === p || chemin.startsWith(`${p}/`))?.[1] ?? null;
}

/** Où renvoyer un visiteur d'une rubrique fermée : les prix publics, ou ceux de l'application. */
export function destinationFermee(adresse: string): "/cours-des-prix" | "/marche/prix" | "/accueil" {
  const chemin = sans(adresse);
  if (/^\/(moi|gestion|accueil|partenaire|expert|equipe)(\/|$)/.test(chemin)) return "/accueil";
  const publique = ["/place-du-marche", "/marche/offre", "/marche/suivi"].some((p) => chemin === p || chemin.startsWith(`${p}/`)) || /^\/marche\/boutique\/./.test(chemin);
  return publique ? "/cours-des-prix" : "/marche/prix";
}

/** Drapeaux actifs ; en cas de doute (base absente ou en panne), aucun : la rubrique reste fermée. */
export async function lireDrapeaux(): Promise<ReadonlySet<string>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return new Set();
  try {
    const reponse = await fetch(`${url}/rest/v1/drapeaux?select=cle&actif=is.true`, {
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, "Accept-Profile": "socle" },
      cache: "no-store",
    });
    if (!reponse.ok) return new Set();
    return new Set(((await reponse.json()) as { cle: string }[]).map((d) => d.cle));
  } catch {
    return new Set();
  }
}
