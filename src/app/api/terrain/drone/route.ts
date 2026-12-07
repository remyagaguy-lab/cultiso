// POST /api/terrain/drone : orthophoto GeoTIFF (multipart : fichier, site_id, bande_pir facultative).
import { connectee } from "@/domaines/terrain/http";
import { importerDrone } from "@/domaines/terrain/routes-comptes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return connectee(req, async (client) => importerDrone(client, await req.formData()));
}
