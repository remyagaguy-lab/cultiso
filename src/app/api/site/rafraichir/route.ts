import { revalidatePath } from "next/cache";
import { lireMembre } from "@/lib/site/base/acces";
import { json } from "@/modules/cultiplan/http";

/** Après une publication : les pages du site se refont à la prochaine visite. Réservé à l'équipe du site. */
export async function POST(req: Request): Promise<Response> {
  const acces = await lireMembre(req);
  if ("erreur" in acces) return json({ error: acces.erreur.message }, acces.statut);
  revalidatePath("/", "layout");
  return json({ ok: true });
}
