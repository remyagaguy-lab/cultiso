// Les tâches d'une entreprise, rangées pour l'écran : une seule liste, trois vues (liste, tableau, calendrier).
// Calculs purs : les dates des tâches sont des jours relatifs à aujourd'hui, comme partout dans Gestion.
import { retardJours } from "@/lib/demo";
import type { Activite, Cycle, EtatTache, Tache } from "@/lib/demo/types";

export interface LigneTache {
  tache: Tache;
  cycle: Cycle;
  activite: Activite;
}

export type VueTaches = "liste" | "tableau" | "calendrier";
export type Groupement = "date" | "activite" | "personne";

export interface FiltreTaches {
  texte: string;
  activiteId: string;
  /** Vide : tout le monde. */
  membreId: string;
  faites: boolean;
}

export interface GroupeTaches {
  cle: string;
  titre: string;
  lignes: LigneTache[];
}

export const LIBELLE_ETAT: Record<EtatTache, string> = { a_faire: "À faire", en_cours: "En cours", terminee: "Fait" };
export const ETATS: EtatTache[] = ["a_faire", "en_cours", "terminee"];

const sansAccent = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Les tâches des cycles en cours, dans l'ordre des dates. Un ouvrier ne voit que les siennes. */
export function lignesTaches(cycles: Cycle[], activites: Activite[], seulement?: string): LigneTache[] {
  const parId = new Map(activites.map((a) => [a.id, a]));
  return cycles
    .flatMap((cycle) => {
      const activite = parId.get(cycle.activite_id);
      if (!activite || cycle.statut !== "en_cours") return [];
      return (cycle.taches ?? []).filter((t) => !seulement || t.assigne_a === seulement).map((tache) => ({ tache, cycle, activite }));
    })
    .sort((a, b) => a.tache.debut_jour - b.tache.debut_jour || a.tache.ordre - b.tache.ordre);
}

export function filtrerTaches(lignes: LigneTache[], f: FiltreTaches): LigneTache[] {
  const mots = sansAccent(f.texte).split(/\s+/).filter(Boolean);
  return lignes.filter(({ tache, activite }) => {
    if (!f.faites && tache.etat === "terminee") return false;
    if (f.activiteId && activite.id !== f.activiteId) return false;
    if (f.membreId && tache.assigne_a !== f.membreId) return false;
    const cible = sansAccent(`${tache.titre} ${activite.nom}`);
    return mots.every((m) => cible.includes(m));
  });
}

function trancheDate(t: Tache): [string, string] {
  if (t.etat === "terminee") return ["6", "Fait"];
  if (t.recurrence) return ["1", "Tous les jours"];
  if (retardJours(t) > 0) return ["0", "En retard"];
  if (t.debut_jour <= 0) return ["2", "Aujourd'hui"];
  if (t.debut_jour <= 7) return ["3", "Dans les 7 jours"];
  return ["4", "Plus tard"];
}

export function grouperTaches(lignes: LigneTache[], par: Groupement, nomMembre: (id: string) => string | undefined): GroupeTaches[] {
  const groupes = new Map<string, GroupeTaches>();
  for (const l of lignes) {
    const [cle, titre] =
      par === "date" ? trancheDate(l.tache) : par === "activite" ? [l.activite.id, l.activite.nom] : [l.tache.assigne_a || "~", nomMembre(l.tache.assigne_a) ?? "Personne"];
    const g = groupes.get(cle) ?? { cle, titre, lignes: [] };
    g.lignes.push(l);
    groupes.set(cle, g);
  }
  const liste = [...groupes.values()];
  return par === "date" ? liste.sort((a, b) => a.cle.localeCompare(b.cle)) : liste.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
}

/* ---------- Dates ---------- */

const JOUR_MS = 86_400_000;
const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

/** AAAA-MM-JJ d'un jour relatif, dans le calendrier de la personne. */
export function isoDuJour(jour: number, aujourdhui: Date = new Date()): string {
  return new Date(utc(aujourdhui) + jour * JOUR_MS).toISOString().slice(0, 10);
}

/** Jour relatif d'une date AAAA-MM-JJ, ou null si elle est illisible. */
export function jourDeIso(iso: string, aujourdhui: Date = new Date()): number | null {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? Date.parse(`${iso}T00:00:00Z`) : NaN;
  return Number.isNaN(t) ? null : Math.round((t - utc(aujourdhui)) / JOUR_MS);
}

/** Date courte telle qu'on la dit : « Hier », « Demain », « 12 janv. ». */
export function dateCourte(jour: number, aujourdhui: Date = new Date()): string {
  if (jour === 0) return "Aujourd'hui";
  if (jour === 1) return "Demain";
  if (jour === -1) return "Hier";
  const d = new Date(utc(aujourdhui) + jour * JOUR_MS);
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    ...(d.getUTCFullYear() !== aujourdhui.getFullYear() ? { year: "numeric" as const } : {}),
  }).format(d);
}

export interface CaseJour {
  jour: number;
  numero: number;
  dansLeMois: boolean;
}

/** Les semaines d'un mois, du lundi au dimanche. `decalage` : 0 pour ce mois-ci, 1 pour le suivant. */
export function grilleMois(decalage: number, aujourdhui: Date = new Date()): { titre: string; cases: CaseJour[] } {
  const premier = new Date(Date.UTC(aujourdhui.getFullYear(), aujourdhui.getMonth() + decalage, 1));
  const mois = premier.getUTCMonth();
  const avant = (premier.getUTCDay() + 6) % 7;
  const nbJours = new Date(Date.UTC(premier.getUTCFullYear(), mois + 1, 0)).getUTCDate();
  const debut = Math.round((premier.getTime() - utc(aujourdhui)) / JOUR_MS) - avant;
  const total = Math.ceil((avant + nbJours) / 7) * 7;
  const cases = Array.from({ length: total }, (_, i) => {
    const d = new Date(utc(aujourdhui) + (debut + i) * JOUR_MS);
    return { jour: debut + i, numero: d.getUTCDate(), dansLeMois: d.getUTCMonth() === mois };
  });
  const titre = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(premier);
  return { titre: titre.charAt(0).toUpperCase() + titre.slice(1), cases };
}
