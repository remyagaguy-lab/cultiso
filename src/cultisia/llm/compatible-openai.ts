/**
 * Implémentation de `ModeleLangage` pour tout fournisseur compatible avec l'API OpenAI
 * (OpenRouter, Gemini, Groq, xAI), via le SDK `openai`. Seul fichier de Cultisia qui parle au réseau du fournisseur.
 */
import OpenAI from "openai";
import type { ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions";
import type { ModeleLangage, MorceauModele, OutilModele, RequeteModele } from "./client";
import { configurationAvecSecours, type Fournisseur } from "./fournisseurs";

/** Consommation renvoyée par Groq dans une extension du dernier morceau. */
interface MorceauAvecUsageGroq {
  x_groq?: { usage?: { total_tokens?: number } };
}

/** Limite la taille des schémas d'outils sur l'offre gratuite Groq (8 000 TPM) pour éviter HTTP 413. */
function outilsPourFournisseur(fournisseur: Fournisseur, outils?: OutilModele[]): OutilModele[] | undefined {
  if (!outils || outils.length === 0) return undefined;
  if (fournisseur.nom !== "groq") return outils;
  const retenus: OutilModele[] = [];
  let chars = 0;
  for (const outil of outils) {
    const taille = JSON.stringify(outil).length;
    if (taille > 1300) continue;
    if (chars + taille > 5500) break;
    retenus.push(outil);
    chars += taille;
  }
  return retenus.length > 0 ? retenus : undefined;
}

export class ModeleCompatibleOpenAI implements ModeleLangage {
  private readonly client: OpenAI;

  constructor(
    private readonly fournisseur: Fournisseur,
    cleApi: string,
    appeler?: typeof fetch,
  ) {
    this.client = new OpenAI({
      baseURL: fournisseur.urlBase,
      apiKey: cleApi,
      defaultHeaders: fournisseur.entetes,
      ...(appeler ? { fetch: appeler } : {}),
    });
  }

  async *generer(requete: RequeteModele): AsyncIterable<MorceauModele> {
    const outils = outilsPourFournisseur(this.fournisseur, requete.outils);
    const parametres = {
      model: requete.modele,
      messages: requete.messages,
      temperature: requete.temperature ?? 0.3,
      stream: true,
      ...(this.fournisseur.usageEnFlux ? { stream_options: { include_usage: true } } : {}),
      ...(outils && outils.length > 0 ? { tools: outils } : {}),
    } as ChatCompletionCreateParamsStreaming;

    const flux = await this.client.chat.completions.create(parametres);
    let dernierUsage = 0;

    for await (const morceau of flux) {
      const jetons = morceau.usage?.total_tokens ?? (morceau as MorceauAvecUsageGroq).x_groq?.usage?.total_tokens;
      if (jetons) dernierUsage = jetons;

      const delta = morceau.choices?.[0]?.delta;
      if (!delta) continue;
      if (delta.content) yield { type: "texte", contenu: delta.content };
      for (const appel of delta.tool_calls ?? []) {
        const extra = (appel as { extra_content?: unknown }).extra_content;
        yield {
          type: "appel_outil",
          index: appel.index,
          id: appel.id,
          nom: appel.function?.name,
          arguments: appel.function?.arguments,
          ...(extra !== undefined ? { extra } : {}),
        };
      }
    }

    if (dernierUsage > 0) yield { type: "usage", jetons: dernierUsage };
  }
}

export interface EntreeModeleSecours {
  modele: ModeleLangage;
  nomModele: string;
  fournisseur: string;
}

/**
 * Enveloppe le fournisseur principal avec un secours automatique en cas d'erreur avant le premier morceau utile.
 */
export class ModeleAvecSecours implements ModeleLangage {
  constructor(
    private readonly principal: EntreeModeleSecours,
    private readonly secours: EntreeModeleSecours,
  ) {}

  async *generer(requete: RequeteModele): AsyncIterable<MorceauModele> {
    let aEmis = false;
    try {
      for await (const morceau of this.principal.modele.generer({ ...requete, modele: this.principal.nomModele })) {
        if (morceau.type === "texte" || morceau.type === "appel_outil") aEmis = true;
        yield morceau;
      }
    } catch (erreur) {
      if (aEmis) throw erreur;
      console.warn(`[cultisia] fournisseur ${this.principal.fournisseur} en échec, bascule sur ${this.secours.fournisseur}`, erreur);
      yield* this.secours.modele.generer({ ...requete, modele: this.secours.nomModele });
    }
  }
}

/** Crée le modèle configuré par l'environnement (avec secours si défini) et renvoie le nom du modèle principal. */
export function creerModeleConfigure(): { modele: ModeleLangage; nomModele: string } {
  const { principal, secours } = configurationAvecSecours();
  const modelePrincipal = new ModeleCompatibleOpenAI(principal.fournisseur, principal.cle);
  if (!secours) {
    return { modele: modelePrincipal, nomModele: principal.modele };
  }
  const modeleSecours = new ModeleCompatibleOpenAI(secours.fournisseur, secours.cle);
  return {
    modele: new ModeleAvecSecours(
      { modele: modelePrincipal, nomModele: principal.modele, fournisseur: principal.fournisseur.nom },
      { modele: modeleSecours, nomModele: secours.modele, fournisseur: secours.fournisseur.nom },
    ),
    nomModele: principal.modele,
  };
}
