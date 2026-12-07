// POST /api/terrain/capteurs : mesures d'un appareil. En-tête Authorization: Bearer <jeton de l'appareil>.
// Corps : { mesures: [{ grandeur, valeur, observe_le? }], batterie? }. Les règles de l'entreprise sont évaluées ensuite.
import { json, lireJson, reponseErreurTerrain } from "@/domaines/terrain/http";
import { adresseClient, autoriser } from "@/domaines/terrain/limite";
import { clientService, ingererMesures, schemaMesuresAppareil } from "@/domaines/terrain/service";

export async function POST(req: Request): Promise<Response> {
  const jeton = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!jeton) return json({ error: "Jeton d'appareil manquant.", code: "non_authentifie" }, 401);
  if (!autoriser(`capteur:${jeton.slice(0, 16)}:${adresseClient(req)}`, 720)) return json({ error: "Trop d'envois : une mesure toutes les 5 secondes au plus.", code: "limite" }, 429);
  try {
    return json(await ingererMesures(clientService(), jeton, await lireJson(req, schemaMesuresAppareil)));
  } catch (erreur) {
    return reponseErreurTerrain(erreur);
  }
}
