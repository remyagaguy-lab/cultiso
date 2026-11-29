// Accès typé à l'entreprise de démonstration et calculs de lecture (aucun calcul financier du moteur ici :
// les résultats viennent d'entreprise-demo.calculs.json, produit par le vrai moteur Cultiplan).
import entreprise from "./donnees/entreprise-demo.json";
import calculs from "./donnees/entreprise-demo.calculs.json";
import type {
  Activite,
  Alerte,
  BilanCycle,
  CalculsDemo,
  Cycle,
  EntrepriseDemo,
  Feu,
  Membre,
  NiveauAccompagnement,
  OrigineChiffre,
  Stock,
  Tache,
  TypeActivite,
} from "./types";

export type * from "./types";

export const DEMO = entreprise as unknown as EntrepriseDemo;
export const CALCULS = calculs as unknown as CalculsDemo;

export const ID_ENTREPRISE_DEMO = "ent-kloto";

/* ---------- Données effectives : la démo + les saisies locales de l'appareil ---------- */

export interface DonneesEffectives {
  activites: Activite[];
  cycles: Cycle[];
}

let effectives: DonneesEffectives = { activites: DEMO.activites, cycles: DEMO.cycles };

/**
 * Remplace les activités et cycles lus par les fonctions ci-dessous (niveau modifié, tâche faite, saisie du journal, lancement).
 * Appelée au rendu par DemoProvider avec une valeur dérivée du stockage local ; sans appel, c'est la démo d'origine.
 */
export function definirDonneesEffectives(d: DonneesEffectives | null): void {
  effectives = d ?? { activites: DEMO.activites, cycles: DEMO.cycles };
}

export const activitesActuelles = (): Activite[] => effectives.activites;
export const cyclesActuels = (): Cycle[] => effectives.cycles;

/* ---------- Formats ---------- */

const NBSP = " ";

export function formatNombre(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(Math.round(n)).replace(/[  ]/g, NBSP);
}

export function formatFcfa(n: number): string {
  return `${formatNombre(n)}${NBSP}FCFA`;
}

/** « aujourd'hui », « dans 5 jours », « il y a 2 jours » à partir d'un jour relatif à J0. */
export function jourRelatif(jour: number): string {
  if (jour === 0) return "aujourd'hui";
  if (jour === 1) return "demain";
  if (jour === -1) return "hier";
  if (jour > 0) return `dans ${jour} jours`;
  return `il y a ${-jour} jours`;
}

/** Date absolue d'un jour relatif, pour l'infobulle. */
export function dateDuJour(jour: number, j0: Date = new Date()): string {
  const d = new Date(j0.getFullYear(), j0.getMonth(), j0.getDate() + jour);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(d);
}

/* ---------- Libellés ---------- */

export const LIBELLE_ROLE: Record<string, string> = {
  proprietaire: "Propriétaire",
  gerant: "Gérant",
  chef_equipe: "Chef d'équipe",
  ouvrier: "Ouvrier",
  comptable: "Comptable",
  conseiller: "Conseiller",
};

export const LIBELLE_NIVEAU: Record<NiveauAccompagnement, string> = {
  guide: "Guidé",
  assiste: "Assisté",
  autonome: "Autonome",
};

export const LIBELLE_TYPE: Record<TypeActivite, string> = {
  vegetal: "Production végétale",
  animal: "Production animale",
  transformation: "Transformation",
  services: "Services",
  halieutique: "Production halieutique",
  negoce: "Négoce",
};

/* ---------- Recherche ---------- */

export function membre(id: string): Membre | undefined {
  return DEMO.membres.find((m) => m.id === id);
}

export function activite(id: string): Activite | undefined {
  return effectives.activites.find((a) => a.id === id);
}

export function cycle(id: string): Cycle | undefined {
  return effectives.cycles.find((c) => c.id === id);
}

export function cyclesEnCours(): Cycle[] {
  return effectives.cycles.filter((c) => c.statut === "en_cours");
}

export function tacheParId(id: string): { tache: Tache; cycle: Cycle } | undefined {
  for (const c of effectives.cycles) {
    const t = c.taches?.find((x) => x.id === id);
    if (t) return { tache: t, cycle: c };
  }
  return undefined;
}

/** L'état d'une tâche dans la démo d'origine (hors saisies de l'appareil). Une tâche née d'un lancement local n'y est pas : elle part « à faire ». */
export function etatTacheDemo(id: string): Tache["etat"] {
  for (const c of DEMO.cycles) {
    const t = c.taches?.find((x) => x.id === id);
    if (t) return t.etat;
  }
  return "a_faire";
}

export function sitePath(siteId: string): string[] {
  const chemin: string[] = [];
  let courant = DEMO.sites.find((s) => s.id === siteId);
  while (courant) {
    chemin.unshift(courant.nom);
    const parentId: string | null = courant.parent_id;
    courant = parentId ? DEMO.sites.find((s) => s.id === parentId) : undefined;
  }
  return chemin;
}

/** Activités visibles par un membre (les rôles sont appliqués côté serveur plus tard ; ici côté démo). */
export function activitesVisibles(m: Membre): Activite[] {
  if (m.activites === "toutes") return effectives.activites;
  if (!Array.isArray(m.activites)) return [];
  const ids = m.activites;
  return effectives.activites.filter((a) => ids.includes(a.id));
}

export function peutVoirEspace(m: Membre, espace: string): boolean {
  return m.espaces.includes(espace);
}

/* ---------- Budget : prévu contre réel ---------- */

export function budgetPrevu(c: Cycle): number {
  return (c.lignes_charges ?? []).reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
}

export function revenuPrevu(c: Cycle): number {
  return (c.lignes_revenus ?? []).reduce((s, l) => s + l.quantite * (1 - (l.pertes ?? 0)) * l.prix_unitaire, 0);
}

/** Dépenses réelles, transferts internes compris (sans sortie d'argent mais comptés au budget, comme la démo). */
export function depenseReelle(c: Cycle): number {
  return (c.operations ?? [])
    .filter((o) => o.type === "depense" || o.type === "transfert_interne")
    .reduce((s, o) => s + (o.montant ?? 0), 0);
}

export function recetteReelle(c: Cycle): number {
  return (c.operations ?? []).filter((o) => o.type === "recette").reduce((s, o) => s + (o.montant ?? 0), 0);
}

export function consommePct(c: Cycle): number {
  const prevu = budgetPrevu(c);
  return prevu > 0 ? (depenseReelle(c) / prevu) * 100 : 0;
}

export interface LigneContreReel {
  cle: string;
  libelle: string;
  unite: string;
  prevu: number;
  reel: number;
  ecart: number;
  origine: string;
}

export function planContreReel(c: Cycle): LigneContreReel[] {
  return (c.lignes_charges ?? []).map((l) => {
    const prevu = l.quantite * l.prix_unitaire;
    const reel = (c.operations ?? [])
      .filter((o) => (o.type === "depense" || o.type === "transfert_interne") && o.ligne_cle === l.cle)
      .reduce((s, o) => s + (o.montant ?? 0), 0);
    return { cle: l.cle, libelle: l.libelle, unite: l.unite, prevu, reel, ecart: reel - prevu, origine: l.origine };
  });
}

/* ---------- Tâches ---------- */

/** Jours de retard à J0 (0 si pas en retard). Une tâche récurrente n'est jamais en retard. */
export function retardJours(t: Tache, jour = 0): number {
  if (t.etat === "terminee" || t.recurrence) return 0;
  const fin = t.debut_jour + t.duree_jours;
  return Math.max(0, jour - fin);
}

export function avancement(c: Cycle): { faites: number; total: number } {
  const taches = c.taches ?? [];
  return { faites: taches.filter((t) => t.etat === "terminee").length, total: taches.length };
}

export function prochaineTache(c: Cycle, jour = 0): Tache | undefined {
  const restantes = (c.taches ?? []).filter((t) => t.etat !== "terminee");
  const enRetard = restantes.find((t) => retardJours(t, jour) > 0);
  if (enRetard) return enRetard;
  const encours = restantes.find((t) => t.etat === "en_cours");
  if (encours) return encours;
  return restantes.sort((a, b) => a.debut_jour - b.debut_jour)[0];
}

/** Phase affichée d'un cycle, selon l'état de ses tâches (catégories du référentiel). */
export const PHASES = ["Préparer", "Installer", "Conduire", "Récolter et vendre", "Bilan"] as const;
export type Phase = (typeof PHASES)[number];

const PHASE_PAR_CATEGORIE: Record<string, Phase> = {
  preparation: "Préparer",
  irrigation: "Installer",
  mise_en_place: "Installer",
  entretien: "Conduire",
  sanitaire: "Conduire",
  alimentation: "Conduire",
  gestion: "Conduire",
  recolte: "Récolter et vendre",
  post_recolte: "Récolter et vendre",
  commercialisation: "Récolter et vendre",
};

export function phaseDeTache(t: Tache): Phase {
  // Les achats du début de cycle préparent, ceux de la fin préparent la vente.
  if (t.categorie === "approvisionnement") return t.debut_jour <= 0 ? "Préparer" : "Récolter et vendre";
  // Nettoyage et vide sanitaire de fin de cycle.
  if (t.categorie === "sanitaire" && t.debut_jour >= 25) return "Bilan";
  return PHASE_PAR_CATEGORIE[t.categorie] ?? "Conduire";
}

export function phaseCourante(c: Cycle): Phase {
  const t = prochaineTache(c);
  return t ? phaseDeTache(t) : "Bilan";
}

/** Le feu d'un cycle : rouge si le budget dépasse 100 %, orange si retard ou consommation en avance sur le temps. */
export function feuCycle(c: Cycle, jour = 0): { feu: Feu; raison: string } {
  const pct = consommePct(c);
  const retard = Math.max(0, ...(c.taches ?? []).map((t) => retardJours(t, jour)));
  const duree = Math.max(1, c.fin_prevue_jour - c.debut_jour);
  const tempsPct = Math.min(100, Math.max(0, ((jour - c.debut_jour) / duree) * 100));
  if (pct > 100) return { feu: "rouge", raison: "Le budget est dépassé." };
  if (retard > 0) return { feu: "orange", raison: `Une tâche a ${retard} jour${retard > 1 ? "s" : ""} de retard.` };
  if (pct > tempsPct + 20) return { feu: "orange", raison: "Tu dépenses plus vite que le calendrier." };
  return { feu: "vert", raison: "Le cycle suit son calendrier et son budget." };
}

/* ---------- Alertes et stocks ---------- */

export function alertesPour(m: Membre): Alerte[] {
  return DEMO.alertes
    .filter((a) => a.destinataires.includes(m.id))
    .sort((a, b) => Number(b.niveau === "important") - Number(a.niveau === "important"));
}

export function stocksSousSeuil(): Stock[] {
  return DEMO.ressources.stocks.filter(
    (s) => (s.seuil_alerte !== undefined && s.quantite <= s.seuil_alerte) || (s.a_commander ?? 0) > 0,
  );
}

/* ---------- Aujourd'hui : même écran, densité selon le niveau ---------- */

export type AffichageAujourdhui = "complet" | "annonce" | "alerte_retard" | "rappel" | "alerte_seule";

export interface ElementAujourdhui {
  cle: string;
  activite: Activite;
  cycle: Cycle;
  tache?: Tache;
  affichage: AffichageAujourdhui;
  message: string;
}

/** Construit les éléments d'« Aujourd'hui » pour un membre à J0, selon le niveau de chaque activité. */
export function aujourdhuiPour(m: Membre, jour = 0): ElementAujourdhui[] {
  const elements: ElementAujourdhui[] = [];
  for (const act of activitesVisibles(m)) {
    const c = effectives.cycles.find((x) => x.activite_id === act.id && x.statut === "en_cours");
    if (!c) continue;
    const restantes = (c.taches ?? []).filter((t) => t.etat !== "terminee");

    if (act.niveau_accompagnement === "autonome") {
      const alerte = DEMO.alertes.find((a) => a.source === "finances" && a.cible && c.id.includes("labour") && a.message.includes("coopérative"));
      if (alerte) {
        elements.push({ cle: `${act.id}-${alerte.id}`, activite: act, cycle: c, affichage: "alerte_seule", message: alerte.message });
      }
      continue;
    }

    const enCours = restantes.filter((t) => t.etat === "en_cours" || retardJours(t, jour) > 0 || (t.debut_jour <= jour && !t.recurrence));
    if (act.niveau_accompagnement === "guide") {
      const premiere = restantes.find((t) => t.etat === "en_cours") ?? enCours[0];
      if (premiere) {
        elements.push({
          cle: `${act.id}-${premiere.id}`,
          activite: act,
          cycle: c,
          tache: premiere,
          affichage: "complet",
          message: premiere.titre,
        });
      }
      const suivante = restantes.filter((t) => t.id !== premiere?.id && t.debut_jour > jour).sort((a, b) => a.debut_jour - b.debut_jour)[0];
      if (suivante) {
        elements.push({
          cle: `${act.id}-${suivante.id}`,
          activite: act,
          cycle: c,
          tache: suivante,
          affichage: "annonce",
          message: `${suivante.titre} ${jourRelatif(suivante.debut_jour)}.`,
        });
      }
    } else {
      for (const t of enCours.slice(0, 2)) {
        const retard = retardJours(t, jour);
        elements.push({
          cle: `${act.id}-${t.id}`,
          activite: act,
          cycle: c,
          tache: t,
          affichage: retard > 0 ? "alerte_retard" : "rappel",
          message: retard > 0 ? `${t.titre} : en retard de ${retard} jour${retard > 1 ? "s" : ""}.` : `${t.titre} : ${t.etat === "en_cours" ? "en cours" : jourRelatif(t.debut_jour)}.`,
        });
      }
    }
  }
  return elements;
}

/* ---------- Trésorerie et marges (accueil du propriétaire) ---------- */

export function tresorerieTotale(): number {
  return DEMO.finances.comptes.reduce((s, c) => s + c.solde_fcfa, 0);
}

/** Marge prévue d'un cycle en cours : revenus prévus moins charges prévues. */
export function margePrevue(c: Cycle): number {
  return revenuPrevu(c) - budgetPrevu(c);
}

export function margesPrevuesCyclesEnCours(): number {
  return cyclesEnCours().reduce((s, c) => s + margePrevue(c), 0);
}

/* ---------- Indicateurs par type d'activité (ENTREPRISE-DEMO.md §11) ---------- */

export interface Indicateur {
  libelle: string;
  valeur: string;
  detail?: string;
  origine: OrigineChiffre;
}

export function mortalitePct(c: Cycle): number | undefined {
  const lot = DEMO.ressources.animaux.find((l) => l.cycle_id === c.id);
  return lot ? (lot.morts_cumulees / lot.effectif_mis_en_place) * 100 : undefined;
}

export function indicateursActivite(a: Activite): Indicateur[] {
  const c = effectives.cycles.find((x) => x.activite_id === a.id && x.statut === "en_cours");
  if (!c) return [];
  const budget: Indicateur = {
    libelle: "Budget consommé",
    valeur: `${Math.round(consommePct(c))} %`,
    detail: `${formatFcfa(depenseReelle(c))} sur ${formatFcfa(budgetPrevu(c))}`,
    origine: "calcule",
  };
  switch (a.type_activite) {
    case "vegetal": {
      const rev = c.lignes_revenus?.[0];
      return [
        budget,
        { libelle: "Rendement attendu", valeur: rev ? `${formatNombre(rev.quantite)} ${rev.unite}` : "à calculer", origine: "reference" },
      ];
    }
    case "animal": {
      const m = mortalitePct(c);
      return [
        budget,
        { libelle: "Mortalité cumulée", valeur: m === undefined ? "non saisie" : `${m.toFixed(1).replace(".", ",")} %`, detail: "12 morts sur 500 sujets", origine: "saisie" },
        { libelle: "Poids contre courbe", valeur: "pesée dans 8 jours", detail: "La courbe cible est un brouillon à valider.", origine: "estimation" },
      ];
    }
    case "transformation": {
      const produit = c.lignes_revenus?.[0]?.quantite ?? 0;
      const matiere = c.lignes_charges?.find((l) => l.cle === "manioc")?.quantite ?? 0;
      return [
        { libelle: "Rendement du produit fini", valeur: matiere ? `${Math.round((produit / matiere) * 100)} %` : "à calculer", detail: `${produit} kg de gari pour ${matiere} kg de manioc`, origine: "calcule" },
        { libelle: "Marge prévue de la fournée", valeur: formatFcfa(margePrevue(c)), origine: "calcule" },
      ];
    }
    case "services": {
      const missions = c.missions ?? [];
      const faits = missions.filter((m) => m.statut === "terminee").reduce((s, m) => s + m.surface_ha, 0);
      const total = missions.reduce((s, m) => s + m.surface_ha, 0) || (c.taille?.valeur ?? 0);
      const du = 350_000;
      const encaisse = missions.reduce((s, m) => s + m.encaisse_fcfa, 0);
      return [
        { libelle: "Hectares réalisés", valeur: `${faits} sur ${total}`, origine: "saisie" },
        { libelle: "Taux d'encaissement", valeur: `${Math.round((encaisse / du) * 100)} %`, detail: `${formatFcfa(encaisse)} encaissés sur ${formatFcfa(du)} dus`, origine: "saisie" },
      ];
    }
    default:
      return [budget];
  }
}

/* ---------- Bilan d'un cycle clos ---------- */

export interface BilanMarge {
  reel: number;
  prevu: number;
  ecart: number;
  ecartPct: number;
}

/** Marge réelle d'un cycle de poulet clos (survivants × poids × prix, moins les coûts réels) contre la marge prévue de la bande suivante. */
export function bilanMarge(c: Cycle): BilanMarge | undefined {
  const b = c.bilan as (BilanCycle & { couts_reels?: { cle: string; montant: number }[] }) | undefined;
  if (!b || b.effectif_depart === undefined || b.morts === undefined || !b.poids_moyen_vif_kg || !b.prix_vente_reel_fcfa_kg) return undefined;
  const revenus = (b.effectif_depart - b.morts) * b.poids_moyen_vif_kg * b.prix_vente_reel_fcfa_kg;
  const couts = (b.couts_reels ?? []).reduce((s, l) => s + l.montant, 0);
  const reel = Math.round(revenus - couts);
  const modele = effectives.cycles.find((x) => x.activite_id === c.activite_id && x.statut === "en_cours");
  const prevu = modele ? Math.round(margePrevue(modele)) : 0;
  const ecart = reel - prevu;
  return { reel, prevu, ecart, ecartPct: prevu ? Math.round((ecart / prevu) * 100) : 0 };
}
