// Route ouverte (essai sans compte, démonstration), limitée à 20 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { contour, schemaDemandeContour } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "contour", 20, async () => contour(await lireJson(req, schemaDemandeContour)));
}
