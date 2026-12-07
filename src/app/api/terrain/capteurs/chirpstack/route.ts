// POST /api/terrain/capteurs/chirpstack?event=up : intégration HTTP de ChirpStack v4 (serveur LoRaWAN libre).
// Dans ChirpStack, ajouter l'en-tête Authorization: Bearer <jeton de l'appareil> à l'intégration HTTP de l'application.
// Le décodeur de l'appareil doit rendre un objet dont les clés sont des grandeurs Cultiso (ex. humidite_sol_pct).
import { json, reponseErreurTerrain } from "@/domaines/terrain/http";
import { clientService, ingererMesures, mesuresChirpStack } from "@/domaines/terrain/service";

export async function POST(req: Request): Promise<Response> {
  const evenement = new URL(req.url).searchParams.get("event");
  if (evenement && evenement !== "up") return new Response(null, { status: 204 }); // join, status, ack : rien à enregistrer
  const jeton = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!jeton) return json({ error: "Jeton d'appareil manquant.", code: "non_authentifie" }, 401);
  let uplink: unknown;
  try {
    uplink = await req.json();
  } catch {
    return json({ error: "Corps illisible.", code: "invalide" }, 400);
  }
  const mesures = mesuresChirpStack(uplink);
  if (!mesures) return json({ inserees: 0, note: "Aucun champ décodé reconnu comme grandeur." });
  try {
    return json(await ingererMesures(clientService(), jeton, mesures));
  } catch (erreur) {
    return reponseErreurTerrain(erreur);
  }
}
