// Route ouverte (essai sans compte, démonstration), limitée à 15 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { rendement, schemaDemandeRendement } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "rendement", 15, async () => rendement(await lireJson(req, schemaDemandeRendement)));
}
