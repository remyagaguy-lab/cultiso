// Route ouverte (essai sans compte, démonstration), limitée à 30 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { image, schemaDemandeImage } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "image", 30, async () => image(await lireJson(req, schemaDemandeImage)));
}
