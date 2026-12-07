// Route ouverte (essai sans compte, démonstration), limitée à 20 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { satellite, schemaDemandeSerie } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "satellite", 20, async () => satellite(await lireJson(req, schemaDemandeSerie)));
}
