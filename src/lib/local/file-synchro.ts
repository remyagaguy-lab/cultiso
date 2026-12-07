// File de synchronisation : les saisies faites hors connexion partent à l'ordre d'arrivée, une fois, au retour du réseau.
// Code pur et testé. Dans la démo, l'envoi est simulé (aucune base) ; la même file servira à l'envoi réel.

export type TypeElement = "journal" | "tache" | "prix" | "lancement" | "niveau" | "mesure";

export interface ElementFile {
  /** Identifiant unique : un élément déjà envoyé n'est jamais renvoyé. */
  id: string;
  type: TypeElement;
  creeLe: string;
  /** Texte lisible affiché dans la liste « en attente ». */
  libelle: string;
  donnees: Record<string, unknown>;
  tentatives: number;
}

export function estElementFile(v: unknown): v is ElementFile {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.type === "string" &&
    typeof e.creeLe === "string" &&
    typeof e.libelle === "string" &&
    typeof e.tentatives === "number" &&
    typeof e.donnees === "object" &&
    e.donnees !== null
  );
}

/** Ajoute un élément sans jamais créer de doublon (même id : l'élément le plus récent remplace l'ancien). */
export function enfiler(file: readonly ElementFile[], element: Omit<ElementFile, "tentatives">): ElementFile[] {
  const sans = file.filter((e) => e.id !== element.id);
  return [...sans, { ...element, tentatives: 0 }];
}

export interface ResultatSynchro {
  restants: ElementFile[];
  envoyes: ElementFile[];
}

/**
 * Envoie la file dans l'ordre. En cas d'échec, on s'arrête (l'ordre est conservé : une saisie ne double pas la précédente)
 * et l'élément en échec reste en tête, avec une tentative de plus.
 */
export async function synchroniser(file: readonly ElementFile[], envoyer: (e: ElementFile) => Promise<void>): Promise<ResultatSynchro> {
  const envoyes: ElementFile[] = [];
  for (let i = 0; i < file.length; i++) {
    try {
      await envoyer(file[i]);
      envoyes.push(file[i]);
    } catch {
      const restants = file.slice(i).map((e, k) => (k === 0 ? { ...e, tentatives: e.tentatives + 1 } : e));
      return { restants, envoyes };
    }
  }
  return { restants: [], envoyes };
}

/** Identifiant court et unique pour une saisie locale. */
export function nouvelId(prefixe: string, maintenant: number = Date.now(), alea: () => number = Math.random): string {
  return `${prefixe}-${maintenant.toString(36)}-${Math.floor(alea() * 1e6).toString(36)}`;
}
