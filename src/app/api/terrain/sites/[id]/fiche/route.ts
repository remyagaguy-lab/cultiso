// POST /api/terrain/sites/:id/fiche : recalcule la fiche sol, climat et vigueur du site et la range en base.
import { connectee } from "@/domaines/terrain/http";
import { recalculerFiche } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export const maxDuration = 300;

export async function POST(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, (client) => recalculerFiche(client, id));
}
