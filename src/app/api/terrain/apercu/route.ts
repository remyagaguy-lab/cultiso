// Route ouverte (essai sans compte, démonstration), limitée à 10 demandes par heure et par adresse.
import { lireJson, ouverte } from "@/domaines/terrain/http";
import { apercu, schemaDemandeZone } from "@/domaines/terrain/routes-ouvertes";

export const maxDuration = 300;

export async function POST(req: Request): Promise<Response> {
  return ouverte(req, "apercu", 10, async () => apercu(await lireJson(req, schemaDemandeZone)));
}
