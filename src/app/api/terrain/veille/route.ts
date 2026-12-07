// GET /api/terrain/veille : tâche planifiée (toutes les 3 heures) qui ouvre les alertes météo, capteurs muets et règles.
// Protégée par CRON_SECRET (en-tête Authorization: Bearer <CRON_SECRET>, envoyé par le déclencheur de cloudflare/worker.ts).
import { json, reponseErreurTerrain } from "@/domaines/terrain/http";
import { veille } from "@/domaines/terrain/service";

export const maxDuration = 300;

export async function GET(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("Authorization") !== `Bearer ${secret}`) return json({ error: "Non autorisé" }, 401);
  try {
    return json(await veille());
  } catch (erreur) {
    return reponseErreurTerrain(erreur);
  }
}
