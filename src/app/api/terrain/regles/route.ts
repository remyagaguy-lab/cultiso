// POST /api/terrain/regles : pose une règle (modèle prêt à l'emploi ou règle libre). GET : modèles disponibles.
import { MODELES_REGLES } from "@/domaines/regles/moteur";
import { connectee, json, lireJson } from "@/domaines/terrain/http";
import { poserRegle, schemaNouvelleRegle } from "@/domaines/terrain/routes-comptes";

export async function GET(): Promise<Response> {
  return json(MODELES_REGLES);
}

export async function POST(req: Request): Promise<Response> {
  return connectee(req, async (client) => poserRegle(client, await lireJson(req, schemaNouvelleRegle)));
}
