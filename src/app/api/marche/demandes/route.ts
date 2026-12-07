// GET / POST /api/marche/demandes : demandes inversées #JeCherche & engagements coopératifs.
import { DEMANDES_MARCHE_DEMO } from "@/lib/demo/marche-catalogue";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  creerClientMarchePublic,
  schemaCreationDemande,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const pays = params.get("pays")?.trim().toUpperCase();
  const categorie = params.get("categorie")?.trim();

  const supa = creerClientMarchePublic();
  if (supa) {
    let query = supa
      .schema("marche")
      .from("demandes")
      .select("*, engagements:engagements_groupement(quantite_kg)")
      .eq("statut", "ouverte")
      .order("created_at", { ascending: false })
      .limit(50);
    if (pays && pays !== "TOUS") query = query.eq("pays", pays);
    if (categorie && categorie !== "toutes") query = query.eq("categorie", categorie);

    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      return json({ source: "supabase", demandes: data });
    }
  }

  const filtrees = DEMANDES_MARCHE_DEMO.filter((d) => {
    if (pays && pays !== "TOUS" && d.pays !== pays) return false;
    if (categorie && categorie !== "toutes" && d.categorie !== categorie) return false;
    return true;
  });

  return json({ source: "reference", demandes: filtrees });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaCreationDemande.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Demande #JeCherche invalide.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const { data, error } = await auth.client
    .schema("marche")
    .from("demandes")
    .insert({
      titre: d.titre,
      categorie: d.categorie,
      volume_cible_kg: d.volumeCibleKg,
      budget_plafond_fcfa_kg: d.budgetPlafondFcfaKg,
      acheteur_nom: d.acheteurNom,
      type_acheteur: d.typeAcheteur,
      ville: d.ville,
      pays: d.pays,
      delai_souhaite: d.delaiSouhaite,
      groupement_eligible: d.groupementEligible,
    })
    .select("*")
    .single();

  if (error) {
    return json(
      {
        demande: { id: `dem-local-${Date.now().toString(36)}`, ...d, engagementsKg: 0 },
        persiste: false,
      },
      201,
    );
  }

  return json({ demande: data, persiste: true }, 201);
}
