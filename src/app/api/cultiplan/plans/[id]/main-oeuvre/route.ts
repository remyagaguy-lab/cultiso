// POST /api/cultiplan/plans/:id/main-oeuvre : évalue la main d'oeuvre (R2) et range l'`emploi` du type demandé (salarie ou saisonnier) sur une
// ligne de charge « main d'oeuvre » du plan (plan en brouillon), puis recalcule : MAIN_OEUVRE_SAISONNIERE et MASSE_SALARIALE se déclenchent.
// Corps : { ligneId, type: "salarie" | "saisonnier", membres: [...], besoinsHeuresParMois?[12] | depuisItineraire?: { speculation, taille, debutMois?,
//   cyclesParAn?, variante? }, salaireMensuel?: { valeur, source }, ...autres champs de /exploitations/:id/main-oeuvre }.
// Le salaire n'est jamais deviné : sans `salaireMensuel`, la masse salariale n'est pas comparée. Réponse : { plan, mainOeuvre, emploi, origines }.
import { relierMainOeuvreAuPlan } from "@/modules/cultiplan/controles-donnees";
import { lireCorps, traiter, type Parametres } from "@/modules/cultiplan/http";

export async function POST(req: Request, { params }: Parametres<"id">): Promise<Response> {
  const { id } = await params;
  return traiter(req, async (client) => relierMainOeuvreAuPlan(client, id, await lireCorps(req)));
}
