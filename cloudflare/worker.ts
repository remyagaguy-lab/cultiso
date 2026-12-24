// Entrée du Worker : les requêtes vont à l'application (vinext), les déclencheurs programmés lancent la veille du terrain et le relais des signaux.
import application from "vinext/server/fetch-handler";

interface Contexte {
  waitUntil(promesse: Promise<unknown>): void;
  passThroughOnException(): void;
}

type Traiter = (requete: Request, env: Record<string, unknown>, ctx: Contexte) => Promise<Response>;

const traiter: Traiter = (requete, env, ctx) =>
  (application as unknown as { fetch: Traiter }).fetch(requete, env, ctx);

/** La base et les fichiers du site, lus par src/lib/site/base/stockage.ts. */
function poserLiaisons(env: Record<string, unknown>): void {
  (globalThis as { __cultisoLiaisons?: unknown }).__cultisoLiaisons = env;
}

export default {
  fetch(requete: Request, env: Record<string, unknown>, ctx: Contexte): Promise<Response> | Response {
    poserLiaisons(env);
    // Adresse de référence : www. Le domaine nu y renvoie pour les pages, sauf /api/* pour éviter le 308 sur POST mobile.
    const url = new URL(requete.url);
    if (url.hostname === "cultiso.com" && !url.pathname.startsWith("/api/")) {
      url.hostname = "www.cultiso.com";
      return Response.redirect(url.toString(), 308);
    }
    return traiter(requete, env, ctx);
  },

  async scheduled(declencheur: { cron?: string }, env: Record<string, unknown>, ctx: Contexte): Promise<void> {
    poserLiaisons(env);
    const secret = env.CRON_SECRET;
    if (typeof secret !== "string" || !secret) {
      console.warn("[planifié] CRON_SECRET absent : rien n'est lancé.");
      return;
    }
    // Chaque minute : le relais des signaux (commandes, livraisons, notifications). Toutes les trois heures : la veille du terrain.
    const tache = declencheur.cron === "* * * * *" ? "socle/relais" : "terrain/veille";
    const requete = new Request(`https://cultiso.com/api/${tache}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    ctx.waitUntil(
      traiter(requete, env, ctx).then(async (reponse) => {
        console.log(`[${tache}] HTTP ${reponse.status} ${(await reponse.text()).slice(0, 300)}`);
      }),
    );
  },
};
