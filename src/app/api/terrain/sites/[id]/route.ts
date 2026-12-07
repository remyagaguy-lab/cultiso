// GET /api/terrain/sites/:id : contour, fiche enregistrée, mesures récentes, alertes, appareils et règles du site.
import { connectee } from "@/domaines/terrain/http";
import { suiviSite } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export async function GET(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, (client) => suiviSite(client, id));
}
