// Route ouverte (essai sans compte, démonstration), limitée à 60 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { meteo, schemaDemandeZone } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "meteo", 60, async () => meteo(await lireJson(req, schemaDemandeZone)));
}
