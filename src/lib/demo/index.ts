// Accès typé à l'entreprise de démonstration et calculs de lecture (aucun calcul financier du moteur ici :
// les résultats viennent d'entreprise-demo.calculs.json, produit par le vrai moteur Cultiplan).
import { DEMO, entrepriseActive } from "./courante";
import calculs from "./donnees/entreprise-demo.calculs.json";
import { membresEffectifs } from "./equipe";
import type {
  Activite,
  BilanCycle,
  CalculsDemo,
  Cycle,
  Feu,
  Membre,
  NiveauAccompagnement,
  Site,
  Stock,
  Tache,
  TypeActivite,
} from "./types";

export type * from "./types";
export { DEMO, definirEntrepriseActive, entrepriseActive } from "./courante";
export { alertesPour } from "./alertes";

export const CALCULS = calculs as unknown as CalculsDemo;

export const ID_ENTREPRISE_DEMO = "ent-kloto";

/* ---------- Données effectives : entreprise active + saisies locales de l'appareil ---------- */

export interface DonneesEffectives {
  activites: Activite[];
  cycles: Cycle[];
  sites?: Site[];
}

let effectives: DonneesEffectives = { activites: DEMO.activites, cycles: DEMO.cycles, sites: DEMO.sites };

/**
 * Remplace les activités, cycles et sites lus par les fonctions ci-dessous (niveau modifié, tâche faite, saisie du journal, lancement, changement d'entreprise).
 * Appelée au rendu par DemoProvider avec une valeur dérivée de l'entreprise active et du stockage local.
 */
export function definirDonneesEffectives(d: DonneesEffectives | null): void {
  const courant = entrepriseActive();
  effectives = d ?? { activites: courant.activites, cycles: courant.cycles, sites: courant.sites };
}

export const sitesActuels = (): Site[] => effectives.sites ?? entrepriseActive().sites;
export const activitesActuelles = (): Activite[] => effectives.activites;
export const cyclesActuels = (): Cycle[] => effectives.cycles;

/* ---------- Formats ---------- */

const NBSP = "\u00A0";

export function formatNombre(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(Math.round(n)).replace(/[\u202F\u00A0 ]/g, NBSP);
}

export function formatFcfa(n: number): string {
  return `${formatNombre(n)}${NBSP}FCFA`;
}

/** Corrige à l'affichage les fautes des messages du moteur (accents, œ) sans toucher à ses données. */
export function lisible(texte: string): string {
  return texte.replace(/deficitaire/g, "déficitaire").replace(/Deficitaire/g, "Déficitaire").replace(/main d'oeuvre/g, "main-d'œuvre").replace(/main d’oeuvre/g, "main-d’œuvre");
}

/** Un projet lancé tourne déjà : le contrôle sur le coût de vie de la famille ne le concerne plus. */
export function controleConcerne(message: string, lance: boolean): boolean {
  return !(lance && /coût de vie/i.test(message));
}

/** Où en est un projet lancé : dépensé, encaissé et prévu sur ses cycles en cours. */
export function ouEnEstLeProjet(cycleIds: string[]): { depense: number; encaisse: number; prevuCharges: number } | undefined {
  const cs = cycleIds.map((id) => effectives.cycles.find((c) => c.id === id)).filter((c): c is Cycle => c !== undefined);
  if (cs.length === 0) return undefined;
  return { depense: cs.reduce((t, c) => t + depenseReelle(c), 0), encaisse: cs.reduce((t, c) => t + recetteReelle(c), 0), prevuCharges: cs.reduce((t, c) => t + budgetPrevu(c), 0) };
}

/** « 4 sacs de 50 kg », « 18 litres », « 15 kg » : la quantité avec son unité accordée. */
export function quantiteAvecUnite(n: number, unite: string): string {
  const [mot, ...reste] = unite.split(" ");
  const pluriel = n > 1 && !["kg", "g", "ha"].includes(mot) && !/s$/.test(mot);
  return `${formatNombre(n)}${NBSP}${pluriel ? `${mot}s` : mot}${reste.length ? ` ${reste.join(" ")}` : ""}`;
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
  return membresEffectifs().find((m) => m.id === id);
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

/** L'état d'une tâche dans l'entreprise d'origine (hors saisies de l'appareil). Une tâche née d'un lancement local n'y est pas : elle part « à faire ». */
export function etatTacheDemo(id: string): Tache["etat"] {
  for (const c of entrepriseActive().cycles) {
    const t = c.taches?.find((x) => x.id === id);
    if (t) return t.etat;
  }
  return "a_faire";
}

export function sitePath(siteId: string): string[] {
  const sites = sitesActuels();
  const chemin: string[] = [];
  let courant = sites.find((s) => s.id === siteId);
  while (courant) {
    chemin.unshift(courant.nom);
    const parentId: string | null = courant.parent_id;
    courant = parentId ? sites.find((s) => s.id === parentId) : undefined;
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

export function stocksSousSeuil(): Stock[] {
  return entrepriseActive().ressources.stocks.filter(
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

/** Une créance : ce qu'un client doit encore sur une mission terminée (dû = hectares faits × prix de la prestation). */
export interface Creance {
  mission: string;
  client: string;
  du: number;
  encaisse: number;
  reste: number;
  /** Jours écoulés depuis l'échéance de paiement (négatif : l'échéance n'est pas encore venue). */
  depuisJours: number;
  /** Vrai quand l'échéance est passée : seules les créances échues déclenchent une alerte. */
  echue: boolean;
  cycleId: string;
  activiteId: string;
}

export const nomSansFictif = (n: string): string => n.replace(/\s*\((fictif|fictive)\)/, "");

/** « La Coopérative des maraîchers » : un nom de client prêt à commencer une phrase. */
export const clientEnPhrase = (n: string): string => (/^coopérative/i.test(n) ? `La ${n}` : n);

export function creancesDuCycle(c: Cycle, jour = 0): Creance[] {
  const prix = c.lignes_revenus?.find((l) => l.unite === "ha")?.prix_unitaire ?? 0;
  return (c.missions ?? [])
    .filter((m) => m.statut === "terminee")
    .map((m) => {
      const du = m.surface_ha * prix;
      return { mission: m.id, client: clientEnPhrase(nomSansFictif(m.client)), du, encaisse: m.encaisse_fcfa, reste: du - m.encaisse_fcfa, depuisJours: jour - (m.echeance_jour ?? m.jour), echue: jour >= (m.echeance_jour ?? m.jour), cycleId: c.id, activiteId: c.activite_id };
    })
    .filter((x) => x.reste > 0);
}

const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? "s" : ""}`;

/**
 * Construit les éléments d'« Aujourd'hui » pour un membre à J0, selon le niveau de chaque activité.
 * Ne compte que ce dont le moment est venu ; un retard et une créance échue restent visibles à tous les niveaux.
 * L'ouvrier ne voit que ses tâches.
 */
export function aujourdhuiPour(m: Membre, jour = 0): ElementAujourdhui[] {
  const elements: ElementAujourdhui[] = [];
  for (const act of activitesVisibles(m)) {
    const c = effectives.cycles.find((x) => x.activite_id === act.id && x.statut === "en_cours");
    if (!c) continue;
    const restantes = (c.taches ?? []).filter((t) => t.etat !== "terminee" && (m.role !== "ouvrier" || t.assigne_a === m.id));

    if (act.niveau_accompagnement === "autonome") {
      for (const t of restantes.filter((x) => retardJours(x, jour) > 0)) {
        const retard = retardJours(t, jour);
        elements.push({ cle: `${act.id}-${t.id}`, activite: act, cycle: c, tache: t, affichage: "alerte_retard", message: `${t.titre} : en retard de ${pluriel(retard, "jour")}.` });
      }
      if (m.finances !== "aucun") {
        for (const cr of creancesDuCycle(c, jour).filter((x) => x.echue)) {
          elements.push({ cle: `${act.id}-${cr.mission}`, activite: act, cycle: c, affichage: "alerte_seule", message: `${cr.client} te doit ${formatFcfa(cr.reste)} depuis ${pluriel(cr.depuisJours, "jour")}.` });
        }
      }
      continue;
    }

    const enCours = restantes.filter((t) => t.etat === "en_cours" || retardJours(t, jour) > 0 || (t.debut_jour <= jour && !t.recurrence));
    if (act.niveau_accompagnement === "guide") {
      const premiere = restantes.find((t) => t.etat === "en_cours") ?? enCours[0];
      if (premiere) {
        elements.push({ cle: `${act.id}-${premiere.id}`, activite: act, cycle: c, tache: premiere, affichage: "complet", message: premiere.titre });
      }
      const suivante = restantes.filter((t) => t.id !== premiere?.id && t.debut_jour > jour).sort((a, b) => a.debut_jour - b.debut_jour)[0];
      if (suivante) {
        elements.push({ cle: `${act.id}-${suivante.id}`, activite: act, cycle: c, tache: suivante, affichage: "annonce", message: `${suivante.titre} ${jourRelatif(suivante.debut_jour)}.` });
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
          message: retard > 0 ? `${t.titre} : en retard de ${pluriel(retard, "jour")}.` : `${t.titre} : ${t.etat === "en_cours" ? "en cours" : jourRelatif(t.debut_jour)}.`,
        });
      }
    }
  }
  return elements;
}

/** Combien de choses sont à faire aujourd'hui (OPE-01) : les tâches dont le moment est venu, sans annonce ni alerte d'argent. */
export function nbAFaireAujourdhui(m: Membre, jour = 0): number {
  return aujourdhuiPour(m, jour).filter((e) => e.tache && e.affichage !== "annonce").length;
}

/* ---------- Trésorerie et marges (accueil du propriétaire) ---------- */

export function tresorerieTotale(): number {
  return entrepriseActive().finances.comptes.reduce((s, c) => s + c.solde_fcfa, 0);
}

/** Marge prévue d'un cycle en cours : revenus prévus moins charges prévues. */
export function margePrevue(c: Cycle): number {
  return revenuPrevu(c) - budgetPrevu(c);
}

export function margesPrevuesCyclesEnCours(): number {
  return cyclesEnCours().reduce((s, c) => s + margePrevue(c), 0);
}

/* ---------- Mortalité ---------- */

export function mortalitePct(c: Cycle): number | undefined {
  const lot = entrepriseActive().ressources.animaux.find((l) => l.cycle_id === c.id);
  return lot ? (lot.morts_cumulees / lot.effectif_mis_en_place) * 100 : undefined;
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
