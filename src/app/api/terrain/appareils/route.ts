// POST /api/terrain/appareils : pose un appareil sur un site et rend son jeton (montré une seule fois).
import { connectee, lireJson } from "@/domaines/terrain/http";
import { poserAppareil, schemaNouvelAppareil } from "@/domaines/terrain/routes-comptes";

export async function POST(req: Request): Promise<Response> {
  return connectee(req, async (client) => poserAppareil(client, await lireJson(req, schemaNouvelAppareil)));
}
