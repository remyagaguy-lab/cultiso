// Sélecteurs de l'Accueil (tableau de bord) : séries et agrégats lus sur les données de la démo.
// Aucun calcul financier du moteur ici : on additionne des opérations saisies et des lignes de budget.
import {
  activite,
  activitesVisibles,
  alertesPour,
  aujourdhuiPour,
  avancement,
  budgetPrevu,
  consommePct,
  cyclesEnCours,
  depenseReelle,
  feuCycle,
  margePrevue,
  retardJours,
  tresorerieTotale,
  type Cycle,
  type Feu,
  type Membre,
} from "./index";

export interface PointSerie {
  jour: number;
  valeur: number;
}

/** Cycles en cours visibles par un membre. */
export function cyclesVisibles(m: Membre): Cycle[] {
  const ids = new Set(activitesVisibles(m).map((a) => a.id));
  return cyclesEnCours().filter((c) => ids.has(c.activite_id));
}

/* ---------- Trésorerie : solde reconstitué à rebours ---------- */

/** Flux d'argent d'un jour : recettes moins dépenses saisies (les transferts internes ne sortent pas d'argent). */
export function fluxDuJour(jour: number): number {
  let total = 0;
  for (const c of cyclesEnCours()) {
    for (const o of c.operations ?? []) {
      if (o.jour !== jour) continue;
      if (o.type === "recette") total += o.montant ?? 0;
      if (o.type === "depense") total -= o.montant ?? 0;
    }
  }
  return total;
}

/**
 * Solde de fin de journée, de J-(n-1) à J0, reconstitué depuis le solde d'aujourd'hui en remontant les opérations saisies.
 * Origine : calculée (soldes saisis et opérations du journal).
 */
export function serieTresorerie(jours = 40): PointSerie[] {
  const serie: PointSerie[] = [];
  let solde = tresorerieTotale();
  for (let j = 0; j > -jours; j--) {
    serie.unshift({ jour: j, valeur: solde });
    solde -= fluxDuJour(j);
  }
  return serie;
}

export interface KpiTresorerie {
  valeur: number;
  delta7: number;
  serie: PointSerie[];
}

export function kpiTresorerie(jours = 40): KpiTresorerie {
  const serie = serieTresorerie(jours);
  const aujourdhui = serie[serie.length - 1].valeur;
  const il7 = serie.find((p) => p.jour === -7)?.valeur ?? aujourdhui;
  return { valeur: aujourdhui, delta7: aujourdhui - il7, serie };
}

/* ---------- Budget : prévu contre réel ---------- */

export interface LigneCycleBudget {
  id: string;
  activite: string;
  cycle: string;
  prevu: number;
  reel: number;
  pct: number;
  /** Part du calendrier écoulée (0 à 100), pour comparer le rythme des dépenses à celui du temps. */
  temps: number;
  feu: Feu;
}

export function prevuReelParCycle(cycles: Cycle[]): LigneCycleBudget[] {
  return cycles
    .map((c) => ({
      id: c.id,
      activite: activite(c.activite_id)?.nom ?? c.nom,
      cycle: c.nom,
      prevu: budgetPrevu(c),
      reel: depenseReelle(c),
      pct: consommePct(c),
      temps: Math.min(100, Math.max(0, ((0 - c.debut_jour) / Math.max(1, c.fin_prevue_jour - c.debut_jour)) * 100)),
      feu: feuCycle(c).feu,
    }))
    .sort((a, b) => b.prevu - a.prevu);
}

export interface KpiBudget {
  pct: number;
  reel: number;
  prevu: number;
  serie: PointSerie[];
}

/** Part du budget consommée sur l'ensemble des cycles donnés, et son cumul jour après jour. */
export function kpiBudget(cycles: Cycle[], jours = 40): KpiBudget {
  const prevu = cycles.reduce((s, c) => s + budgetPrevu(c), 0);
  const reel = cycles.reduce((s, c) => s + depenseReelle(c), 0);
  const serie: PointSerie[] = [];
  for (let j = -(jours - 1); j <= 0; j++) {
    let cumul = 0;
    for (const c of cycles) {
      for (const o of c.operations ?? []) {
        if (o.jour <= j && (o.type === "depense" || o.type === "transfert_interne")) cumul += o.montant ?? 0;
      }
    }
    serie.push({ jour: j, valeur: prevu > 0 ? (cumul / prevu) * 100 : 0 });
  }
  return { pct: prevu > 0 ? (reel / prevu) * 100 : 0, reel, prevu, serie };
}

/* ---------- Répartition des charges prévues ---------- */

export const LIBELLE_CHARGE: Record<string, string> = {
  intrants: "Intrants",
  main_oeuvre: "Main-d'œuvre",
  sanitaire: "Santé animale",
  energie: "Énergie",
  infrastructures: "Équipement",
  logistique: "Transport",
};

export interface PartCharge {
  cle: string;
  libelle: string;
  montant: number;
  part: number;
}

/** Charges prévues des cycles donnés, regroupées par type, de la plus grosse à la plus petite. */
export function repartitionCharges(cycles: Cycle[]): PartCharge[] {
  const totaux = new Map<string, number>();
  for (const c of cycles) {
    for (const l of c.lignes_charges ?? []) {
      const cle = l.type_charge ?? "autre";
      totaux.set(cle, (totaux.get(cle) ?? 0) + l.quantite * l.prix_unitaire);
    }
  }
  const somme = Array.from(totaux.values()).reduce((s, v) => s + v, 0);
  return Array.from(totaux.entries())
    .map(([cle, montant]) => ({ cle, libelle: LIBELLE_CHARGE[cle] ?? "Autres", montant, part: somme > 0 ? montant / somme : 0 }))
    .sort((a, b) => b.montant - a.montant);
}

/* ---------- Marges prévues ---------- */

export interface MargeCycle {
  id: string;
  activite: string;
  marge: number;
}

export function margesParCycle(cycles: Cycle[]): MargeCycle[] {
  return cycles.map((c) => ({ id: c.id, activite: activite(c.activite_id)?.nom ?? c.nom, marge: Math.round(margePrevue(c)) })).sort((a, b) => b.marge - a.marge);
}

/* ---------- Frise des cycles ---------- */

export interface BarreFrise {
  id: string;
  activite: string;
  cycle: string;
  debut: number;
  fin: number;
  feu: Feu;
  avancementTemps: number;
}

export interface Frise {
  debut: number;
  fin: number;
  barres: BarreFrise[];
}

/** Calendrier des cycles : une barre par cycle sur une fenêtre commune, avec le jour J0 repéré. */
export function friseCycles(cycles: Cycle[], jour = 0): Frise {
  const barres = cycles
    .map((c) => ({
      id: c.id,
      activite: activite(c.activite_id)?.nom ?? c.nom,
      cycle: c.nom,
      debut: c.debut_jour,
      fin: c.fin_prevue_jour,
      feu: feuCycle(c, jour).feu,
      avancementTemps: Math.min(1, Math.max(0, (jour - c.debut_jour) / Math.max(1, c.fin_prevue_jour - c.debut_jour))),
    }))
    .sort((a, b) => a.debut - b.debut);
  const debut = Math.min(-1, ...barres.map((b) => b.debut)) - 2;
  const fin = Math.max(1, ...barres.map((b) => b.fin)) + 2;
  return { debut, fin, barres };
}

/* ---------- Tâches du jour et alertes ---------- */

export interface KpiTaches {
  aujourdhui: number;
  enRetard: number;
  faites: number;
  total: number;
}

export function kpiTaches(m: Membre): KpiTaches {
  const elements = aujourdhuiPour(m);
  const cycles = cyclesVisibles(m);
  const { faites, total } = cycles.reduce(
    (acc, c) => {
      const a = avancement(c);
      return { faites: acc.faites + a.faites, total: acc.total + a.total };
    },
    { faites: 0, total: 0 },
  );
  return {
    // OPE-01 : seulement ce dont le moment est venu (ni annonce, ni alerte d'argent).
    aujourdhui: elements.filter((e) => e.tache && e.affichage !== "annonce").length,
    enRetard: elements.filter((e) => e.tache && retardJours(e.tache) > 0).length,
    faites,
    total,
  };
}

export interface KpiAlertes {
  total: number;
  importantes: number;
  infos: number;
}

export function kpiAlertes(m: Membre): KpiAlertes {
  const a = alertesPour(m);
  const importantes = a.filter((x) => x.niveau === "important").length;
  return { total: a.length, importantes, infos: a.length - importantes };
}

/* ---------- Opérations (comptable) ---------- */

export interface LigneOperation {
  id: string;
  jour: number;
  libelle: string;
  cycle: string;
  type: "depense" | "recette";
  montant: number;
  /** Qui a saisi l'opération. */
  membreId?: string;
}

export function dernieresOperations(limite = 6): LigneOperation[] {
  return cyclesEnCours()
    .flatMap((c) =>
      (c.operations ?? [])
        .filter((o) => (o.type === "depense" || o.type === "recette") && o.montant !== undefined)
        .map((o) => ({ id: o.id, jour: o.jour, libelle: o.libelle, cycle: c.nom, type: o.type as "depense" | "recette", montant: o.montant ?? 0, membreId: o.membre_id })),
    )
    .sort((a, b) => b.jour - a.jour)
    .slice(0, limite);
}

export function depensesSurJours(jours = 7): number {
  return cyclesEnCours()
    .flatMap((c) => c.operations ?? [])
    .filter((o) => o.type === "depense" && o.jour > -jours)
    .reduce((s, o) => s + (o.montant ?? 0), 0);
}

/** Dépenses de chacun des `jours` derniers jours, du plus ancien à aujourd'hui. */
export function depensesParJour(jours = 7): number[] {
  const valeurs: number[] = [];
  for (let j = -(jours - 1); j <= 0; j++) {
    valeurs.push(
      cyclesEnCours()
        .flatMap((c) => c.operations ?? [])
        .filter((o) => o.type === "depense" && o.jour === j)
        .reduce((s, o) => s + (o.montant ?? 0), 0),
    );
  }
  return valeurs;
}

export function nbOperationsSurJours(jours = 7): number {
  return cyclesEnCours().flatMap((c) => c.operations ?? []).filter((o) => (o.type === "depense" || o.type === "recette") && o.jour > -jours).length;
}

/* ---------- Libellés courts ---------- */

/** Montant compact pour les axes et les tuiles : 1,85 M, 960 k. */
export function montantCompact(n: number): string {
  const a = Math.abs(n);
  const signe = n < 0 ? "−" : "";
  if (a >= 1_000_000) return `${signe}${(a / 1_000_000).toFixed(2).replace(".", ",").replace(/,?0+$/, "")} M`;
  if (a >= 1_000) return `${signe}${Math.round(a / 1_000)} k`;
  return `${signe}${Math.round(a)}`;
}

/** Montant en FCFA avec espaces insécables classiques (U+00A0), que la police du produit sait dessiner. */
export function fcfa(n: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(Math.round(n)).replace(/[\u202f\u00a0]/g, "\u00a0")}\u00a0FCFA`;
}
