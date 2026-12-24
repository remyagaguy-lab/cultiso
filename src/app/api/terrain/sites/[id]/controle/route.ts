// POST /api/terrain/sites/:id/controle : surface vérifiée au décamètre { id, surface_ha }, ajoutée à l'historique du site.
import { connectee, lireJson } from "@/domaines/terrain/http";
import { enregistrerControle, schemaControle } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export async function POST(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, async (client) => enregistrerControle(client, id, await lireJson(req, schemaControle)));
}
