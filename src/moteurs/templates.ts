// Moteur pur d'application et de remappage de modèles de cycles (inspiré du Template Center ClickUp).
// Aucune dépendance réseau/DOM : 100 % déterministe et testable unitairement.

import { phaseDeTache, type Phase } from "@/lib/demo";
import type { Cycle, Tache } from "@/lib/demo/types";

export interface ResumeModeleCycle {
  nbTaches: number;
  nbFiches: number;
  nbFichesVerrouillees: number;
  nbLignesCharges: number;
  nbLignesRevenus: number;
  budgetPrevuFcfa: number;
  revenuPrevuFcfa: number;
  dureeTotaleJours: number;
  phasesCouvertes: Phase[];
}

export interface OptionsApplicationModele {
  nouveauNom?: string;
  /** Décalage en jours pour le démarrage du nouveau cycle (ex. 0 = aujourd'hui, +7 = dans 7 jours). */
  decalageJ0?: number;
  importerTaches: boolean;
  importerFiches: boolean;
  importerBudget: boolean;
  remettreToutAFaire: boolean;
  /** Décale au lundi les tâches qui tomberaient un samedi ou dimanche (si une date ISO de référence est fournie). */
  ignorerWeekEnds?: boolean;
  /** Date ISO de référence pour J0 (ex. '2027-02-01'), utilisée uniquement si ignorerWeekEnds = true. */
  dateReferenceIso?: string;
  assigneParDefautId?: string;
}

function ajusterHorsWeekEnd(jourRelatif: number, dateRefIso?: string): number {
  if (!dateRefIso) return jourRelatif;
  const base = new Date(`${dateRefIso}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return jourRelatif;
  const cible = new Date(base.getTime() + jourRelatif * 86_400_000);
  const dow = cible.getUTCDay(); // 0 = dimanche, 6 = samedi
  if (dow === 6) return jourRelatif + 2;
  if (dow === 0) return jourRelatif + 1;
  return jourRelatif;
}

/** Calcule l'aperçu exact « Le modèle inclut… » avant application. */
export function previsualiserModeleCycle(cycleModele: Cycle): ResumeModeleCycle {
  const taches = cycleModele.taches ?? [];
  const charges = cycleModele.lignes_charges ?? [];
  const revenus = cycleModele.lignes_revenus ?? [];
  const phasesSet = new Set<Phase>();
  let nbFiches = 0;
  let nbFichesVerrouillees = 0;

  for (const t of taches) {
    phasesSet.add(phaseDeTache(t));
    if (t.fiche) {
      nbFiches += 1;
      if (t.fiche.produit_et_dose_bloques) nbFichesVerrouillees += 1;
    }
  }

  const budgetPrevuFcfa = charges.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
  const revenuPrevuFcfa = revenus.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
  const dureeTotaleJours = Math.max(1, cycleModele.fin_prevue_jour - cycleModele.debut_jour);

  return {
    nbTaches: taches.length,
    nbFiches,
    nbFichesVerrouillees,
    nbLignesCharges: charges.length,
    nbLignesRevenus: revenus.length,
    budgetPrevuFcfa,
    revenuPrevuFcfa,
    dureeTotaleJours,
    phasesCouvertes: Array.from(phasesSet),
  };
}

/** Applique un modèle de cycle sur une activité avec remappage des dates et import granulaire. */
export function remapperCalendrierModele(
  cycleModele: Cycle,
  activiteId: string,
  nouveauCycleId: string,
  options: OptionsApplicationModele,
): Cycle {
  const decalage = options.decalageJ0 ?? 0;
  const origineDebut = cycleModele.debut_jour;
  const duree = Math.max(1, cycleModele.fin_prevue_jour - origineDebut);
  const prefixe = nouveauCycleId;

  const tachesRemappees: Tache[] = options.importerTaches
    ? (cycleModele.taches ?? []).map((t, idx) => {
        const offsetDansCycle = t.debut_jour - origineDebut;
        const brut = decalage + offsetDansCycle;
        const jourFinal = options.ignorerWeekEnds
          ? ajusterHorsWeekEnd(brut, options.dateReferenceIso)
          : brut;
        return {
          ...t,
          id: `${prefixe}-t-${idx + 1}`,
          debut_jour: jourFinal,
          etat: options.remettreToutAFaire ? (idx === 0 ? "en_cours" : "a_faire") : t.etat,
          assigne_a: options.assigneParDefautId ?? t.assigne_a,
          fiche: options.importerFiches && t.fiche ? { ...t.fiche } : undefined,
        };
      })
    : [];

  return {
    id: nouveauCycleId,
    activite_id: activiteId,
    nom: options.nouveauNom?.trim() || `${cycleModele.nom} (modèle)`,
    statut: "en_cours",
    debut_jour: decalage,
    fin_prevue_jour: decalage + duree,
    taille: cycleModele.taille ? { ...cycleModele.taille } : undefined,
    taches: tachesRemappees,
    lignes_charges: options.importerBudget ? (cycleModele.lignes_charges ?? []).map((l) => ({ ...l })) : [],
    lignes_revenus: options.importerBudget ? (cycleModele.lignes_revenus ?? []).map((l) => ({ ...l })) : [],
    operations: [],
  };
}
