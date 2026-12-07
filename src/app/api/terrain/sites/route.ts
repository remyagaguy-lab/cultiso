// GET /api/terrain/sites : sites des entreprises de l'utilisateur connecté, avec l'état du dessin, de la fiche et des alertes.
import { connectee } from "@/domaines/terrain/http";
import { listerSites } from "@/domaines/terrain/routes-comptes";

export async function GET(req: Request): Promise<Response> {
  return connectee(req, (client) => listerSites(client));
}
