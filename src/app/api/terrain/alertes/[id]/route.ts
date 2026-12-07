// PATCH /api/terrain/alertes/:id : { statut: "vue" | "traitee" | "ignoree" }.
import { connectee, lireJson } from "@/domaines/terrain/http";
import { schemaStatutAlerte, traiterAlerte } from "@/domaines/terrain/routes-comptes";
import type { Parametres } from "@/modules/cultiplan/http";

export async function PATCH(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return connectee(req, async (client) => traiterAlerte(client, id, await lireJson(req, schemaStatutAlerte)));
}
