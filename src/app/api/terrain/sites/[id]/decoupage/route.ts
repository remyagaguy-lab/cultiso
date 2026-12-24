// POST /api/terrain/sites/:id/decoupage : crée les parcelles d'un terrain { id, parcelles: [{ nom, geometrie }] }.
import { connectee, lireJson } from "@/domaines/terrain/http";
import { decouperSite, schemaDecoupage } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export async function POST(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, async (client) => decouperSite(client, id, await lireJson(req, schemaDecoupage)));
}
