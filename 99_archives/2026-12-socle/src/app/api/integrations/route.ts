// GET / POST / DELETE /api/integrations : catalogue des connecteurs et persistance ops.sync_integrations.
import { listerCatalogueConnecteurs, schemaCreationSync } from "@/core/integrations/service";
import { json, lireCorps, traiter } from "@/modules/cultiplan/http";

export async function GET(req: Request): Promise<Response> {
  const entrepriseId = new URL(req.url).searchParams.get("entreprise_id");
  return traiter(req, async (client) => {
    const connecteurs = listerCatalogueConnecteurs();
    if (!entrepriseId) return { connecteurs, regles: [] };

    const { data, error } = await client
      .schema("ops" as "public")
      .from("sync_integrations" as never)
      .select("*")
      .eq("entreprise_id", entrepriseId)
      .order("created_at", { ascending: false });

    return {
      connecteurs,
      regles: error ? [] : data ?? [],
    };
  });
}

export async function POST(req: Request): Promise<Response> {
  const corps = await lireCorps(req);
  const parsed = schemaCreationSync.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Paramètres d'intégration invalides.", details: parsed.error.flatten() }, 400);
  }
  return traiter(req, async (client) => {
    const d = parsed.data;
    const { data, error } = await client
      .schema("ops" as "public")
      .from("sync_integrations" as never)
      .insert({
        entreprise_id: d.entrepriseId,
        connecteur_code: d.connecteurCode,
        emplacement_type: d.emplacementType,
        emplacement_id: d.emplacementId ?? null,
        compte_externe: d.compteExterne,
        config: {
          uniquementMesTaches: d.uniquementMesTaches,
          conserverTerminees: d.conserverTerminees,
          bidirectionnel: d.bidirectionnel,
          ...d.parametres,
        },
        actif: true,
      } as never)
      .select("*")
      .single();

    if (error) {
      return {
        regle: {
          id: `sync-${Date.now().toString(36)}`,
          ...d,
          actif: true,
          creeLe: new Date().toISOString(),
        },
        persiste: false,
      };
    }
    return { regle: data, persiste: true };
  }, 201);
}

export async function DELETE(req: Request): Promise<Response> {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return json({ error: "Identifiant id requis." }, 400);
  return traiter(req, async (client) => {
    await client
      .schema("ops" as "public")
      .from("sync_integrations" as never)
      .delete()
      .eq("id", id);
    return { supprime: true, id };
  });
}
