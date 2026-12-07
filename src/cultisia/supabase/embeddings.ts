/**
 * Embeddings de la recherche documentaire : modèle multilingue `intfloat/multilingual-e5-small` (384 dimensions).
 * Les requêtes sont préfixées par « query: », les morceaux du corpus par « passage: » (scripts/rag/vecteurs.py).
 *
 * Par défaut le modèle tourne dans le serveur (EmbeddeurEmbarque, version ONNX quantifiée, ~30 ms par question,
 * vecteurs à 0,997 de cosinus du calcul Python du corpus). Sans vecteur, la recherche passe en mots-clés seuls.
 * EmbeddeurHuggingFace reste disponible (CULTISIA_EMBEDDINGS=huggingface) mais l'offre gratuite est épuisée (HTTP 402, 07/12/2026).
 */
export const MODELE_EMBEDDING = "intfloat/multilingual-e5-small";
export const DIMENSION_EMBEDDING = 384;
const MODELE_ONNX = "Xenova/multilingual-e5-small";
const DELAI_EMBARQUE_MS = 20_000; // premier appel : téléchargement (~113 Mo) et chargement du modèle
const URL_EMBEDDING = `https://router.huggingface.co/hf-inference/models/${MODELE_EMBEDDING}/pipeline/feature-extraction`;

export interface Embeddeur {
  /** Vecteur d'une question, ou null si le service est indisponible. */
  requete(texte: string): Promise<number[] | null>;
}

type Extracteur = (texte: string, options: { pooling: "mean"; normalize: boolean }) => Promise<{ data: ArrayLike<number> }>;

/** Un seul chargement par processus serveur, partagé entre les requêtes ; un échec est retenté à l'appel suivant. */
let extracteur: Promise<Extracteur> | null = null;

function chargerExtracteur(): Promise<Extracteur> {
  extracteur ??= (async () => {
    const { pipeline } = await import("@huggingface/transformers");
    return (await pipeline("feature-extraction", MODELE_ONNX, { dtype: "q8" })) as unknown as Extracteur;
  })().catch((erreur: unknown) => {
    extracteur = null;
    throw erreur;
  });
  return extracteur;
}

export class EmbeddeurEmbarque implements Embeddeur {
  constructor(private readonly delaiMs = DELAI_EMBARQUE_MS) {}

  async requete(texte: string): Promise<number[] | null> {
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    try {
      const calcul = chargerExtracteur().then((f) => f(`query: ${texte}`, { pooling: "mean", normalize: true }));
      const delai = new Promise<null>((resoudre) => {
        minuteur = setTimeout(() => resoudre(null), this.delaiMs);
      });
      const sortie = await Promise.race([calcul, delai]);
      if (!sortie) {
        console.warn("[cultisia] embeddings embarqués trop lents, recherche par mots-clés seuls");
        return null;
      }
      const vecteur = Array.from(sortie.data);
      return vecteur.length === DIMENSION_EMBEDDING ? vecteur : null;
    } catch (erreur) {
      console.warn("[cultisia] embeddings embarqués en échec, recherche par mots-clés seuls", erreur);
      return null;
    } finally {
      clearTimeout(minuteur);
    }
  }
}

/**
 * Le modèle tourne dans le service Python (route /embedding), pour les hébergements qui ne peuvent pas le charger
 * (Cloudflare Workers). Un service endormi ou absent fait passer la recherche en mots-clés seuls.
 */
export class EmbeddeurService implements Embeddeur {
  constructor(
    private readonly url: string | undefined,
    private readonly cle: string | undefined,
    private readonly appeler: typeof fetch = (entree, options) => fetch(entree, options),
    private readonly delaiMs = DELAI_EMBARQUE_MS,
  ) {}

  async requete(texte: string): Promise<number[] | null> {
    if (!this.url) return null;
    try {
      const entetes: Record<string, string> = { "Content-Type": "application/json" };
      if (this.cle) entetes["x-cle-perception"] = this.cle;
      const reponse = await this.appeler(`${this.url.replace(/\/$/, "")}/embedding`, {
        method: "POST",
        headers: entetes,
        body: JSON.stringify({ texte }),
        signal: AbortSignal.timeout(this.delaiMs),
      });
      if (!reponse.ok) {
        console.warn(`[cultisia] service d'embeddings indisponible (HTTP ${reponse.status})`);
        return null;
      }
      const vecteur = ((await reponse.json()) as { vecteur?: unknown }).vecteur;
      if (!Array.isArray(vecteur) || vecteur.length !== DIMENSION_EMBEDDING || !vecteur.every((x) => typeof x === "number")) {
        console.warn("[cultisia] réponse d'embeddings inattendue");
        return null;
      }
      return vecteur as number[];
    } catch (erreur) {
      console.warn("[cultisia] appel du service d'embeddings en échec", erreur);
      return null;
    }
  }
}

/** Fournisseur choisi par CULTISIA_EMBEDDINGS : « embarque » (défaut), « service », « huggingface » ou « aucun » (mots-clés seuls). */
export function creerEmbeddeur(env: Record<string, string | undefined> = process.env): Embeddeur {
  switch (env.CULTISIA_EMBEDDINGS) {
    case "aucun":
      return { requete: async () => null };
    case "service":
      return new EmbeddeurService(env.PERCEPTION_URL, env.PERCEPTION_CLE);
    case "huggingface":
      return new EmbeddeurHuggingFace(env.HUGGINGFACE_API_KEY);
    default:
      return new EmbeddeurEmbarque();
  }
}

export class EmbeddeurHuggingFace implements Embeddeur {
  constructor(
    private readonly cle: string | undefined,
    private readonly appeler: typeof fetch = fetch,
  ) {}

  async requete(texte: string): Promise<number[] | null> {
    if (!this.cle) return null;
    try {
      const reponse = await this.appeler(URL_EMBEDDING, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.cle}`, "Content-Type": "application/json" },
        body: JSON.stringify({ inputs: `query: ${texte}`, normalize: true }),
      });
      if (!reponse.ok) {
        console.warn(`[cultisia] embeddings indisponibles (HTTP ${reponse.status})`);
        return null;
      }
      const resultat: unknown = await reponse.json();
      const vecteur = Array.isArray(resultat) && Array.isArray(resultat[0]) ? resultat[0] : resultat;
      if (!Array.isArray(vecteur) || vecteur.length !== DIMENSION_EMBEDDING || !vecteur.every((x) => typeof x === "number")) {
        console.warn("[cultisia] réponse d'embeddings inattendue");
        return null;
      }
      return vecteur as number[];
    } catch (erreur) {
      console.warn("[cultisia] appel d'embeddings en échec", erreur);
      return null;
    }
  }
}
