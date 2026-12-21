// Entrée du Worker : les requêtes vont à l'application (vinext), le déclencheur programmé lance la veille du terrain.
import application from "vinext/server/fetch-handler";

interface Contexte {
  waitUntil(promesse: Promise<unknown>): void;
  passThroughOnException(): void;
}

type Traiter = (requete: Request, env: Record<string, unknown>, ctx: Contexte) => Promise<Response>;

const traiter: Traiter = (requete, env, ctx) =>
  (application as unknown as { fetch: Traiter }).fetch(requete, env, ctx);

export default {
  fetch(requete: Request, env: Record<string, unknown>, ctx: Contexte): Promise<Response> | Response {
    // Adresse de référence : www. Le domaine nu y renvoie pour les pages, sauf /api/* pour éviter le 308 sur POST mobile.
    const url = new URL(requete.url);
    if (url.hostname === "cultiso.com" && !url.pathname.startsWith("/api/")) {
      url.hostname = "www.cultiso.com";
      return Response.redirect(url.toString(), 308);
    }
    return traiter(requete, env, ctx);
  },

  async scheduled(_declencheur: unknown, env: Record<string, unknown>, ctx: Contexte): Promise<void> {
    const secret = env.CRON_SECRET;
    if (typeof secret !== "string" || !secret) {
      console.warn("[veille] CRON_SECRET absent : veille non lancée.");
      return;
    }
    const requete = new Request("https://cultiso.com/api/terrain/veille", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    ctx.waitUntil(
      traiter(requete, env, ctx).then(async (reponse) => {
        console.log(`[veille] HTTP ${reponse.status} ${(await reponse.text()).slice(0, 300)}`);
      }),
    );
  },
};
