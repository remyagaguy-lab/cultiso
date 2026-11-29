// État local de la démo : tout ce que l'utilisateur saisit sur son appareil (aucune écriture en base).
// Code pur et testé. Chaque saisie ajoute aussi un élément à la file de synchronisation (envoi simulé dans la démo).
import type { Activite, Cycle, NiveauAccompagnement, Operation } from "@/lib/demo/types";
import { enfiler, estElementFile, type ElementFile, type TypeElement } from "./file-synchro";
import { estObjet } from "./stockage";

export const CLE_ETAT = "etat";

export interface SaisieJournal {
  id: string;
  cycleId: string;
  type: "depense" | "recette" | "observation";
  ligneCle?: string;
  libelle: string;
  montant?: number;
  membreId: string;
  creeLe: string;
}

export interface PrixLocal {
  id: string;
  produit: string;
  prixFcfaKg: number;
  referenceFcfaKg: number;
  creeLe: string;
  /** Un prix proposé n'est jamais publié tant qu'il n'est pas validé. */
  statut: "en_attente_validation";
}

export interface LancementLocal {
  id: string;
  planId: string;
  creeLe: string;
  activite: Activite;
  cycle: Cycle;
}

export interface LivraisonLocale {
  commandeId: string;
  livreeLe: string;
  recetteNotee: boolean;
}

export interface EtatLocal {
  niveaux: Record<string, NiveauAccompagnement>;
  /** État explicite d'une tâche, seulement quand il diffère de la démo. */
  taches: Record<string, "terminee" | "a_faire">;
  notes: Record<string, string>;
  journal: SaisieJournal[];
  prix: PrixLocal[];
  lancements: LancementLocal[];
  livraisons: LivraisonLocale[];
  file: ElementFile[];
  derniereSynchro: string | null;
}

export const ETAT_VIDE: EtatLocal = {
  niveaux: {},
  taches: {},
  notes: {},
  journal: [],
  prix: [],
  lancements: [],
  livraisons: [],
  file: [],
  derniereSynchro: null,
};

const NIVEAUX: readonly string[] = ["guide", "assiste", "autonome"];

function recordDe(v: unknown, ok: (x: unknown) => boolean): boolean {
  return estObjet(v) && Object.values(v).every(ok);
}
function tableauDe(v: unknown, ok: (x: unknown) => boolean): boolean {
  return Array.isArray(v) && v.every(ok);
}

export function estEtatLocal(v: unknown): v is EtatLocal {
  if (!estObjet(v)) return false;
  return (
    recordDe(v.niveaux, (x) => typeof x === "string" && NIVEAUX.includes(x)) &&
    recordDe(v.taches, (x) => x === "terminee" || x === "a_faire") &&
    recordDe(v.notes, (x) => typeof x === "string") &&
    tableauDe(v.journal, (x) => estObjet(x) && typeof x.id === "string" && typeof x.cycleId === "string" && typeof x.libelle === "string") &&
    tableauDe(v.prix, (x) => estObjet(x) && typeof x.id === "string" && typeof x.prixFcfaKg === "number") &&
    tableauDe(v.lancements, (x) => estObjet(x) && typeof x.id === "string" && estObjet(x.cycle) && estObjet(x.activite)) &&
    tableauDe(v.livraisons, (x) => estObjet(x) && typeof x.commandeId === "string") &&
    tableauDe(v.file, estElementFile) &&
    (v.derniereSynchro === null || typeof v.derniereSynchro === "string")
  );
}

/* ---------- Application sur la démo ---------- */

export interface Base {
  activites: Activite[];
  cycles: Cycle[];
}

function operationDe(s: SaisieJournal): Operation {
  return {
    id: s.id,
    jour: 0,
    type: s.type,
    ligne_cle: s.ligneCle,
    libelle: s.libelle,
    montant: s.montant,
    membre_id: s.membreId,
  };
}

/** Les données vues par l'écran : la démo, plus le niveau, les tâches faites, les saisies et les lancements de l'appareil. */
export function appliquerEtat(base: Base, etat: EtatLocal): Base {
  const rien =
    Object.keys(etat.niveaux).length === 0 &&
    Object.keys(etat.taches).length === 0 &&
    etat.journal.length === 0 &&
    etat.lancements.length === 0;
  if (rien) return base;

  const activites = [...base.activites, ...etat.lancements.map((l) => l.activite)].map((a) =>
    etat.niveaux[a.id] ? { ...a, niveau_accompagnement: etat.niveaux[a.id] } : a,
  );

  const cycles = [...base.cycles, ...etat.lancements.map((l) => l.cycle)].map((c) => {
    const taches = c.taches?.map((t) => (etat.taches[t.id] ? { ...t, etat: etat.taches[t.id] } : t));
    const ajouts = etat.journal.filter((s) => s.cycleId === c.id).map(operationDe);
    if (!taches && ajouts.length === 0) return c;
    return { ...c, taches, operations: [...ajouts, ...(c.operations ?? [])] };
  });

  return { activites, cycles };
}

/* ---------- Modifications (retournent un nouvel état, jamais de mutation) ---------- */

function avecFile(etat: EtatLocal, type: TypeElement, id: string, libelle: string, donnees: Record<string, unknown>, creeLe: string): EtatLocal {
  return { ...etat, file: enfiler(etat.file, { id, type, creeLe, libelle, donnees }) };
}

export function definirNiveau(etat: EtatLocal, activite: Activite, niveau: NiveauAccompagnement, creeLe: string): EtatLocal {
  const niveaux = { ...etat.niveaux };
  if (niveau === activite.niveau_accompagnement && !etat.lancements.some((l) => l.activite.id === activite.id)) delete niveaux[activite.id];
  else niveaux[activite.id] = niveau;
  return avecFile({ ...etat, niveaux }, "niveau", `niveau-${activite.id}`, `Niveau d'accompagnement : ${activite.nom}`, { activite_id: activite.id, niveau }, creeLe);
}

/** `etatDemo` : l'état de la tâche dans la démo. Revenir à cet état retire la différence. */
export function definirTacheFaite(
  etat: EtatLocal,
  tacheId: string,
  titre: string,
  faite: boolean,
  etatDemo: "terminee" | "en_cours" | "a_faire",
  creeLe: string,
): EtatLocal {
  const taches = { ...etat.taches };
  const cible = faite ? "terminee" : "a_faire";
  if ((etatDemo === "terminee") === faite) delete taches[tacheId];
  else taches[tacheId] = cible;
  return avecFile({ ...etat, taches }, "tache", `tache-${tacheId}`, `${faite ? "Faite" : "À refaire"} : ${titre}`, { tache_id: tacheId, faite }, creeLe);
}

export function definirNote(etat: EtatLocal, tacheId: string, note: string): EtatLocal {
  const notes = { ...etat.notes };
  if (note.trim() === "") delete notes[tacheId];
  else notes[tacheId] = note;
  return { ...etat, notes };
}

export function ajouterSaisie(etat: EtatLocal, saisie: SaisieJournal): EtatLocal {
  const journal = [saisie, ...etat.journal.filter((s) => s.id !== saisie.id)];
  return avecFile({ ...etat, journal }, "journal", saisie.id, saisie.libelle, { ...saisie }, saisie.creeLe);
}

export function ajouterPrix(etat: EtatLocal, prix: PrixLocal): EtatLocal {
  const liste = [prix, ...etat.prix.filter((p) => p.id !== prix.id)];
  return avecFile({ ...etat, prix: liste }, "prix", prix.id, `Prix proposé : ${prix.produit}`, { ...prix }, prix.creeLe);
}

export function ajouterLancement(etat: EtatLocal, lancement: LancementLocal): EtatLocal {
  const liste = [lancement, ...etat.lancements.filter((l) => l.id !== lancement.id)];
  return avecFile({ ...etat, lancements: liste }, "lancement", lancement.id, `Lancement : ${lancement.cycle.nom}`, { plan_id: lancement.planId, cycle_id: lancement.cycle.id }, lancement.creeLe);
}

export function marquerLivree(etat: EtatLocal, livraison: LivraisonLocale): EtatLocal {
  const liste = [livraison, ...etat.livraisons.filter((l) => l.commandeId !== livraison.commandeId)];
  return { ...etat, livraisons: liste };
}

/** Retire de la file les éléments envoyés ; ceux ajoutés pendant l'envoi restent. */
export function retirerEnvoyes(etat: EtatLocal, envoyes: readonly ElementFile[], quand: string): EtatLocal {
  const ids = new Set(envoyes.map((e) => e.id));
  // Un élément renvoyé sous le même id pendant l'envoi (plus récent) reste en file.
  const file = etat.file.filter((e) => !ids.has(e.id) || !envoyes.some((x) => x.id === e.id && x.creeLe === e.creeLe && JSON.stringify(x.donnees) === JSON.stringify(e.donnees)));
  return { ...etat, file, derniereSynchro: envoyes.length > 0 ? quand : etat.derniereSynchro };
}
