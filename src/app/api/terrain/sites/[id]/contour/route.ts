// PUT /api/terrain/sites/:id/contour : enregistre le contour { geometrie, source } ; la base le contrôle et le mesure.
import { connectee, lireJson } from "@/domaines/terrain/http";
import { enregistrerContour, schemaContourSite } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export async function PUT(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, async (client) => enregistrerContour(client, id, await lireJson(req, schemaContourSite)));
}
