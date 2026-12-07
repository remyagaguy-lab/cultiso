// Worker placé devant le service Python (services/perception), hébergé sur Cloudflare Containers
// (politique d'ordonnancement « durable_object »).
import { DurableObject } from "cloudflare:workers";

const PORT = 8787;
const INACTIVITE_MS = 10 * 60 * 1000;
const ATTENTE_DEMARRAGE_MS = 60_000;

interface Env {
  PERCEPTION: DurableObjectNamespace<Perception>;
  PERCEPTION_CLE?: string;
}

export class Perception extends DurableObject<Env> {
  private demarrage: Promise<void> | null = null;

  async fetch(requete: Request): Promise<Response> {
    try {
      await this.assurerDemarre();
    } catch (erreur) {
      console.error("[perception] démarrage du conteneur impossible", erreur);
      return Response.json({ detail: "Le service démarre, réessaie dans un instant." }, { status: 503 });
    }
    const url = new URL(requete.url);
    return this.ctx.container!.getTcpPort(PORT).fetch(`http://conteneur${url.pathname}${url.search}`, requete);
  }

  private assurerDemarre(): Promise<void> {
    const conteneur = this.ctx.container!;
    if (!conteneur.running) this.demarrage = null;
    this.demarrage ??= (async () => {
      if (!conteneur.running) {
        conteneur.start({
          image: conteneur.images.base,
          // 4 Gio de mémoire : environ 650 Mo par processus avec le modèle chargé.
          instance: "standard-1",
          // Le service lit des données publiques (sol, météo, satellite).
          enableInternet: true,
          env: { PERCEPTION_CLE: this.env.PERCEPTION_CLE ?? "" },
        });
      }
      // S'endort sans demande : facturé seulement quand il sert. Le cache disque repart alors de zéro.
      await conteneur.setInactivityTimeout(INACTIVITE_MS);
      const limite = Date.now() + ATTENTE_DEMARRAGE_MS;
      for (;;) {
        try {
          const sante = await conteneur.getTcpPort(PORT).fetch("http://conteneur/sante");
          if (sante.ok) return;
        } catch {
          // le port n'écoute pas encore
        }
        if (Date.now() > limite) throw new Error("Le conteneur ne répond pas.");
        await new Promise((resoudre) => setTimeout(resoudre, 500));
      }
    })().catch((erreur: unknown) => {
      this.demarrage = null;
      throw erreur;
    });
    return this.demarrage;
  }
}

export default {
  async fetch(requete: Request, env: Env): Promise<Response> {
    // La clé est vérifiée ici aussi, pour qu'une requête anonyme ne réveille pas le conteneur (et ne coûte rien).
    if (!env.PERCEPTION_CLE) return Response.json({ detail: "Service non configuré : PERCEPTION_CLE manquante." }, { status: 503 });
    if (requete.headers.get("x-cle-perception") !== env.PERCEPTION_CLE) {
      return Response.json({ detail: "Clé de service invalide." }, { status: 401 });
    }
    // Un seul nom, donc une seule instance : la dépense est plafonnée.
    return env.PERCEPTION.getByName("principal").fetch(requete);
  },
};
