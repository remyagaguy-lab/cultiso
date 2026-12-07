// GET / PATCH /api/marche/admin : validations KYC/F3, arbitrage litiges & modération des prix observatoire.
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  creerClientMarcheService,
  estSchemaMarcheAbsent,
  schemaDecisionAdmin,
} from "@/lib/marche/serveur";

/** La route agit avec la clé du serveur : seuls les comptes listés dans MARCHE_ADMINS (identifiants, séparés par des virgules) y entrent. */
async function authentifierAdmin(req: Request) {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;
  const admins = (process.env.MARCHE_ADMINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return admins.includes(auth.userId) ? auth : json({ error: "Réservé aux administrateurs.", code: "interdit" }, 403);
}

export async function GET(req: Request): Promise<Response> {
  const auth = await authentifierAdmin(req);
  if (auth instanceof Response) return auth;

  const supa = creerClientMarcheService() ?? auth.client;
  const [{ data: boutiques, error: errB }, { data: litiges, error: errL }] = await Promise.all([
    supa
      .schema("marche")
      .from("boutiques")
      .select("id, nom, famille_acteur, pays, kyc_statut, agrement_f3_statut, agrement_f3_numero")
      .neq("agrement_f3_statut", "non_requis")
      .order("updated_at", { ascending: false })
      .limit(40),
    supa
      .schema("marche")
      .from("litiges")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  if (estSchemaMarcheAbsent(errB) || estSchemaMarcheAbsent(errL)) {
    return json({ source: "reference", validationsF3: [], litiges: [] });
  }

  return json({
    source: "supabase",
    validationsF3: boutiques ?? [],
    litiges: litiges ?? [],
  });
}

export async function PATCH(req: Request): Promise<Response> {
  const auth = await authentifierAdmin(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaDecisionAdmin.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Décision administrateur invalide.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const estUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.cibleId);
  const supa = creerClientMarcheService() ?? auth.client;

  if (!estUuid || d.type === "prix_observatoire") {
    return json({ source: "local_seulement", decision: d });
  }

  if (d.type === "validation_f3") {
    const agrementF3Statut = d.statut === "approuve" ? "homologue" : "suspendu";
    const kycStatut = d.statut === "approuve" ? "verifie" : "rejete";
    const { data, error } = await supa
      .schema("marche")
      .from("boutiques")
      .update({ agrement_f3_statut: agrementF3Statut, kyc_statut: kycStatut })
      .eq("id", d.cibleId)
      .select("id, agrement_f3_statut, kyc_statut")
      .single();

    if (error) {
      if (estSchemaMarcheAbsent(error)) {
        return json({ source: "local_seulement", decision: d });
      }
      return json({ error: "Validation F3 impossible.", detail: error.message }, 500);
    }
    return json({ source: "supabase", decision: data });
  }

  const { data, error } = await supa
    .schema("marche")
    .from("litiges")
    .update({
      statut: d.statut,
      ...(d.decisionAdmin ? { decision_admin: d.decisionAdmin } : {}),
      ...(d.montantRembourseFcfa !== undefined
        ? { montant_rembourse_fcfa: d.montantRembourseFcfa }
        : {}),
    })
    .eq("id", d.cibleId)
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json({ source: "local_seulement", decision: d });
    }
    return json({ error: "Arbitrage litige impossible.", detail: error.message }, 500);
  }

  return json({ source: "supabase", decision: data });
}
