// GET / POST /api/marche/boutiques : annuaire public des boutiques & enregistrement / mise à jour fiche vendeur + agrément F3.
import { OFFRES_CATALOGUE_MARCHE } from "@/lib/demo/marche-catalogue";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  creerClientMarchePublic,
  estSchemaMarcheAbsent,
  schemaBoutique,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const pays = params.get("pays")?.trim().toUpperCase();
  const slug = params.get("slug")?.trim().toLowerCase();

  const supa = creerClientMarchePublic();
  if (supa) {
    let query = supa
      .schema("marche")
      .from("boutiques")
      .select(
        "id, slug, nom, famille_acteur, roles_actifs, description, pays, region, ville, horaires_retrait, statut_ouverture, telephone_whatsapp, lien_communaute_whatsapp, kyc_statut, agrement_f3_statut, agrement_f3_numero, onboarding_etapes, note_moyenne, nombre_avis",
      )
      .eq("actif", true)
      .order("note_moyenne", { ascending: false })
      .limit(60);

    if (pays && pays !== "TOUS") query = query.eq("pays", pays);
    if (slug) query = query.eq("slug", slug);

    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      return json({ source: "supabase", total: data.length, boutiques: data });
    }
  }

  const slugifier = (texte: string) =>
    texte
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  // Fallback sur les vendeurs vérifiés du catalogue de référence
  const vus = new Set<string>();
  const boutiquesRef = OFFRES_CATALOGUE_MARCHE.filter((o) => {
    const slugBoutique = slugifier(o.vendeur.nom);
    if (pays && pays !== "TOUS" && (o.pays ?? "TG") !== pays) return false;
    if (slug && slugBoutique !== slug && o.vendeur.id.toLowerCase() !== slug) return false;
    if (vus.has(o.vendeur.id)) return false;
    vus.add(o.vendeur.id);
    return true;
  }).map((o) => ({
    id: o.vendeur.id,
    slug: slugifier(o.vendeur.nom),
    nom: o.vendeur.nom,
    famille_acteur: o.roleActeur ?? "B1_producteur_vegetal",
    pays: o.pays ?? "TG",
    ville: o.vendeur.ville,
    note_moyenne: o.vendeur.note ?? 4.7,
    kyc_statut: o.vendeur.verifie ? "verifie" : "non_soumis",
    agrement_f3_statut: o.categorie === "intrants" ? "homologue" : "non_requis",
  }));

  return json({ source: "reference", total: boutiquesRef.length, boutiques: boutiquesRef });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaBoutique.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Données de boutique invalides.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const payload = {
    ...(d.id ? { id: d.id } : {}),
    entreprise_id: d.entrepriseId ?? null,
    proprietaire_user_id: auth.userId,
    slug: d.slug,
    nom: d.nom,
    famille_acteur: d.familleActeur,
    roles_actifs: d.rolesActifs,
    description: d.description ?? null,
    pays: d.pays,
    region: d.region ?? null,
    ville: d.ville,
    horaires_retrait: d.horairesRetrait ?? null,
    statut_ouverture: d.statutOuverture,
    telephone_whatsapp: d.telephoneWhatsapp ?? null,
    lien_communaute_whatsapp: d.lienCommunauteWhatsapp ?? null,
    agrement_f3_numero: d.agrementF3Numero ?? null,
    agrement_f3_statut: d.agrementF3Numero ? "en_attente" : "non_requis",
    onboarding_etapes: d.onboardingEtapes ?? undefined,
  };

  const { data, error } = await auth.client
    .schema("marche")
    .from("boutiques")
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json({ source: "local_seulement", boutique: { ...payload, id: d.id ?? d.slug } }, 201);
    }
    return json({ error: "Impossible d'enregistrer la boutique.", detail: error.message }, 500);
  }

  return json({ source: "supabase", boutique: data }, 201);
}
