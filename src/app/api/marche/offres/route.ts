// GET / POST /api/marche/offres : lecture publique multi-critères & création d'offre vendeur.
import { OFFRES_CATALOGUE_MARCHE } from "@/lib/demo/marche-catalogue";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  creerClientMarchePublic,
  schemaCreationOffre,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const famille = params.get("famille")?.trim();
  const pays = params.get("pays")?.trim().toUpperCase();
  const substance = params.get("substance")?.trim().toLowerCase();
  const q = params.get("q")?.trim().toLowerCase();
  const antiGaspi = params.get("anti_gaspi") === "true";

  const supa = creerClientMarchePublic();
  if (supa) {
    let query = supa
      .schema("marche")
      .from("offres")
      .select("*, boutique:boutiques(id, slug, nom, pays, ville, note_moyenne, agrement_f3_statut)")
      .eq("actif", true)
      .eq("en_vitrine", true)
      .order("created_at", { ascending: false })
      .limit(60);

    if (famille && famille !== "toutes") query = query.eq("famille_produit", famille);
    if (pays && pays !== "TOUS") query = query.eq("pays", pays);
    if (antiGaspi) query = query.eq("etiquette_anti_gaspi", true);
    if (substance) query = query.ilike("substance_active", `%${substance}%`);
    if (q) query = query.ilike("titre", `%${q}%`);

    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      return json({ source: "supabase", total: data.length, offres: data });
    }
  }

  // Fallback propre sur le catalogue de démonstration multi-acteurs UEMOA
  const filtrees = OFFRES_CATALOGUE_MARCHE.filter((o) => {
    if (pays && pays !== "TOUS" && (o.pays ?? "TG") !== pays) return false;
    if (famille && famille !== "toutes" && o.categorie !== famille) return false;
    if (q) {
      const hay = `${o.titre} ${o.description} ${o.vendeur.nom} ${o.vendeur.ville}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return json({ source: "reference", total: filtrees.length, offres: filtrees });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaCreationOffre.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Données d'offre invalides.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const { data, error } = await auth.client
    .schema("marche")
    .from("offres")
    .insert({
      boutique_id: d.boutiqueId,
      entreprise_id: d.entrepriseId ?? null,
      titre: d.titre,
      famille_produit: d.familleProduit,
      mode_offre: d.modeOffre,
      description: d.description ?? null,
      unite: d.unite,
      prix_detail_fcfa: d.prixDetailFcfa,
      prix_horeca_fcfa: d.prixHorecaFcfa ?? null,
      seuil_horeca_unite: d.seuilHorecaUnite ?? null,
      prix_gros_fcfa: d.prixGrosFcfa ?? null,
      seuil_gros_unite: d.seuilGrosUnite ?? null,
      stock_disponible: d.stockDisponible,
      poids_variable: d.poidsVariable,
      prevente_date_disponibilite: d.preventeDateDisponibilite ?? null,
      etiquette_anti_gaspi: d.etiquetteAntiGaspi,
      substance_active: d.substanceActive ?? null,
      dar_jours: d.darJours ?? null,
      chaine_froid_requise: d.chaineFroidRequise,
      homologation_requise: d.homologationRequise,
      consigne_active: d.consigneActive,
      consigne_libelle: d.consigneLibelle ?? null,
      consigne_montant_fcfa: d.consigneMontantFcfa,
      pays: d.pays,
      ville: d.ville,
    })
    .select("*")
    .single();

  if (error) {
    return json(
      {
        offre: { id: `off-local-${Date.now().toString(36)}`, ...d },
        persiste: false,
        raison: "Schéma marche non encore déployé ou droits insuffisants.",
      },
      201,
    );
  }

  return json({ offre: data, persiste: true }, 201);
}
