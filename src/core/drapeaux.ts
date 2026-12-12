// Ce qui est montré (table socle.drapeaux) : « on ne montre que ce qui marche ». Décision du 07/12 : au lancement, le
// Marché n'ouvre que les prix. Rien n'est supprimé : passer un drapeau à « actif » en base rouvre la rubrique.
export type Drapeau = "marche.vendre" | "marche.acheter" | "marche.annuaire" | "commerce.transactionnel";

// Le premier préfixe qui correspond l'emporte.
const RUBRIQUES: [string, Drapeau][] = [
  ["/marche/catalogue", "marche.acheter"],
  ["/marche/offre", "marche.acheter"],
  ["/marche/demandes", "marche.acheter"],
  ["/marche/demandes-b2b", "marche.acheter"],
  ["/marche/boutique", "marche.vendre"],
  ["/marche/annuaire", "marche.annuaire"],
  ["/marche/commandes", "commerce.transactionnel"],
  ["/marche/suivi", "commerce.transactionnel"],
  ["/livreur", "commerce.transactionnel"],
  ["/stockage", "commerce.transactionnel"],
  ["/admin/marche", "commerce.transactionnel"],
  ["/place-du-marche", "marche.acheter"],
  ["/api/marche/offres", "marche.acheter"],
  ["/api/marche/demandes", "marche.acheter"],
  ["/api/marche/devis-b2b", "marche.acheter"],
  ["/api/marche/boutiques", "marche.vendre"],
  ["/api/marche", "commerce.transactionnel"],
];

const sans = (adresse: string) => adresse.split(/[?#]/)[0];

export function drapeauDuChemin(adresse: string): Drapeau | null {
  const chemin = sans(adresse);
  if (chemin === "/marche") return "marche.acheter";
  return RUBRIQUES.find(([p]) => chemin === p || chemin.startsWith(`${p}/`))?.[1] ?? null;
}

/** Où renvoyer un visiteur d'une rubrique fermée : les prix publics, ou ceux de l'application. */
export function destinationFermee(adresse: string): "/cours-des-prix" | "/marche/prix" {
  const chemin = sans(adresse);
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
