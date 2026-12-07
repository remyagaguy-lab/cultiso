// Remplace @huggingface/transformers dans le build Cloudflare (voir vite.config.ts).
// Les embeddings passent par le service Python ; sans lui, la recherche se fait par mots-clés.
export const env: { cacheDir?: string } = {};

export async function pipeline(): Promise<never> {
  throw new Error("Modèle embarqué indisponible sur Cloudflare Workers.");
}
