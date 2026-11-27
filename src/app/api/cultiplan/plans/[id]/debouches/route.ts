// POST /api/cultiplan/plans/:id/debouches : remplace une ligne de revenu du plan (plan en brouillon) par les lignes des débouchés (R3), une par circuit
// et par saison de prix, avec leur client et leur volume absorbable, puis recalcule : VOLUME_HORS_DEBOUCHE et la concentration se déclenchent.
// Corps : { ligneId, produit, unite, volumeAn, moisVente?, circuits[], typeRevenu?, idProduit? } (mêmes champs que /exploitations/:id/debouches).
// Réponse : { plan, debouches, lignes { ajoutees, remplacee }, avertissements }.
import { relierDebouchesAuPlan } from "@/modules/cultiplan/controles-donnees";
import { lireCorps, traiter, type Parametres } from "@/modules/cultiplan/http";

export async function POST(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return traiter(req, async (client) => relierDebouchesAuPlan(client, id, await lireCorps(req)));
}
