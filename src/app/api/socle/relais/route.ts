// GET /api/socle/relais : tâche planifiée (chaque minute). Fait réagir les autres espaces aux signaux (commande prête : une course naît,
// les personnes concernées sont prévenues) et passe au livreur suivant quand personne n'a répondu.
// Protégée par CRON_SECRET (en-tête Authorization: Bearer <CRON_SECRET>, envoyé par cloudflare/worker.ts).
import { createClient } from "@supabase/supabase-js";
import { schema } from "@/core/schema-core";
import { json } from "@/domaines/terrain/http";

export async function GET(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("Authorization") !== `Bearer ${secret}`) return json({ error: "Non autorisé" }, 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) return json({ error: "Relais non configuré" }, 503);
  const client = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });

  const relances = await schema(client, "livraison").rpc("relancer_propositions");
  const signaux = await schema(client, "socle").rpc("traiter_evenements", { p_limite: 200 });
  if (relances.error || signaux.error) {
    console.error("[relais]", relances.error ?? signaux.error);
    return json({ error: "Relais en échec" }, 500);
  }
  const bilan = (signaux.data as { traites: number; en_erreur: number }[] | null)?.[0] ?? { traites: 0, en_erreur: 0 };
  return json({ relances: relances.data, ...bilan });
}
