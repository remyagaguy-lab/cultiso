// Route ouverte (essai sans compte, démonstration), limitée à 10 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { radar, schemaDemandeSerie } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "radar", 10, async () => radar(await lireJson(req, schemaDemandeSerie)));
}
