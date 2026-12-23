/**
 * Les deux rangements du site chez Cloudflare : D1 (les textes) et R2 (les photos et les PDF).
 * Sur le PC, en développement, un fichier SQLite et un dossier dans `.donnees-locales/` en tiennent lieu :
 * on n'écrit jamais dans les vraies données depuis un poste de travail.
 */
export interface Requete {
  bind(...valeurs: unknown[]): Requete;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; meta: { changes: number } }>;
}
export interface BaseSite {
  prepare(sql: string): Requete;
  /** Tout passe, ou rien. */
  batch(requetes: Requete[]): Promise<{ results: Record<string, unknown>[]; meta: { changes: number } }[]>;
}
export interface FichierLu { body: ReadableStream | Uint8Array; size: number; type: string }
export interface Fichiers {
  lire(cle: string): Promise<FichierLu | null>;
  poser(cle: string, contenu: Uint8Array, type: string): Promise<void>;
  retirer(cle: string): Promise<void>;
}

interface ObjetR2 { body: ReadableStream; size: number; httpMetadata?: { contentType?: string } }
interface SeauR2 {
  get(cle: string): Promise<ObjetR2 | null>;
  put(cle: string, contenu: Uint8Array, options: { httpMetadata: { contentType: string } }): Promise<unknown>;
  delete(cle: string): Promise<void>;
}
interface Liaisons { SITE_DB?: BaseSite; SITE_FICHIERS?: SeauR2 }
/** Posées par cloudflare/worker.ts à chaque requête. */
const portee = globalThis as typeof globalThis & { __cultisoLiaisons?: Liaisons; __cultisoLocal?: Promise<{ base: BaseSite; fichiers: Fichiers }> };

const local = () => {
  if (process.env.NODE_ENV !== "development" && process.env.SITE_BASE_LOCALE !== "1") return null;
  return (portee.__cultisoLocal ??= import("./local").then((m) => m.ouvrirLocal(process.env.SITE_BASE_DOSSIER ?? ".donnees-locales")));
};

export async function ouvrirBase(): Promise<BaseSite | null> {
  return portee.__cultisoLiaisons?.SITE_DB ?? (await local())?.base ?? null;
}

export async function ouvrirFichiers(): Promise<Fichiers | null> {
  const seau = portee.__cultisoLiaisons?.SITE_FICHIERS;
  if (!seau) return (await local())?.fichiers ?? null;
  return {
    async lire(cle) { const o = await seau.get(cle); return o ? { body: o.body, size: o.size, type: o.httpMetadata?.contentType ?? "application/octet-stream" } : null; },
    async poser(cle, contenu, type) { await seau.put(cle, contenu, { httpMetadata: { contentType: type } }); },
    retirer: (cle) => seau.delete(cle),
  };
}
