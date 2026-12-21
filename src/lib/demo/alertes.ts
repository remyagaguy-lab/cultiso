// Moteur d'alertes calculé (constat C3, décision 9 de METRIQUES-ET-INDICATEURS.md).
// Les alertes se déduisent des données (retards, stocks, créances, demandes d'expert, prix, crédit, entretien, météo) :
// plus d'alerte écrite pour des destinataires fixes. Un retard, un stock à zéro ou une créance échue sont visibles à tous les niveaux d'accompagnement.
import { entrepriseActive } from "./courante";
import { activite, creancesDuCycle, cyclesEnCours, formatFcfa, jourRelatif, retardJours, type Alerte, type Feu, type Membre, type PosteId } from "./index";
import { attributionsDe, estActif, titulairesActifs } from "./equipe";
import { besoinsAchat, creditEnCours, feuRetard, formatPct, margeSecurite, pireFeu, prixPayeMatiere } from "./metriques";

export type SourceAlerte = "tache" | "stock" | "finances" | "expert" | "prix" | "budget" | "meteo" | "materiel" | "credit";

export interface AlerteCalculee extends Alerte {
  source: SourceAlerte;
  feu?: Feu;
  action: { libelle: string; href: string };
  activiteId?: string;
  /** Les postes qui traitent cette alerte, du plus proche au plus lointain. */
  postes: PosteId[];
  /** Personne à qui est assignée la tâche (alerte de retard). */
  assigneA?: string;
  /** L'alerte demande une décision de l'entrepreneur (argent, expert, retard). Elle alimente « À décider maintenant ». */
  aDecider: boolean;
  /** Plus petit = plus urgent. Sert au tri à feu égal. */
  urgence: number;
}

const NBSP = " ";
const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? "s" : ""}`;

/** « d'aliment de finition », « de carburant » : le libellé précédé de son article. */
function deLibelle(libelle: string): string {
  const l = libelle.charAt(0).toLowerCase() + libelle.slice(1);
  return /^[aeiouyéèêh]/i.test(l) ? `d'${l}` : `de ${l}`;
}

/** « 15 sacs » à partir de 15 et « sac de 50 kg ». */
function quantiteUnite(n: number, unite: string): string {
  const mot = unite.split(" de ")[0];
  if (mot === "kg" || mot === "g") return `${n} ${mot}`;
  return pluriel(n, mot);
}

/** Toutes les alertes de l'entreprise à J0, calculées. Chaque rôle en voit une partie (voir `alertesPour`). */
export function toutesLesAlertes(jour = 0): AlerteCalculee[] {
  const out: AlerteCalculee[] = [];
  const cycles = cyclesEnCours();

  // Retards de tâches (OPE-02).
  for (const c of cycles) {
    for (const t of c.taches ?? []) {
      const n = retardJours(t, jour);
      const feu = feuRetard(t.criticite, n);
      if (!feu) continue;
      out.push({
        id: `retard-${t.id}`,
        jour,
        niveau: "important",
        source: "tache",
        cible: t.id,
        message: `${t.titre} : ${pluriel(n, "jour")} de retard.`,
        destinataires: [],
        feu,
        action: { libelle: "Ouvrir la tâche", href: `/gestion/taches/${t.id}` },
        activiteId: c.activite_id,
        postes: ["operateur", "responsable_activite", "gerant"],
        assigneA: t.assigne_a,
        aDecider: true,
        urgence: -n,
      });
    }
  }

  // Stocks à zéro, à commander ou sous le seuil (RES-01, RES-03).
  const besoins = besoinsAchat(jour);
  for (const s of entrepriseActive().ressources.stocks) {
    const b = besoins.find((x) => x.stockId === s.id);
    const sousSeuil = s.seuil_alerte !== undefined && s.quantite <= s.seuil_alerte;
    if (!b && !sousSeuil) continue;
    const aZero = s.quantite <= 0;
    const feu: Feu = aZero ? "rouge" : "orange";
    const fournisseur = entrepriseActive().marche.annuaire.find((x) => x.type === "fournisseur_aliments");
    let message: string;
    if (b) {
      const echeance = b.dansJours !== undefined ? ` : il t'en faut ${b.dansJours <= 0 ? "maintenant" : `dans ${pluriel(b.dansJours, "jour")}`}` : "";
      message = `Commande ${quantiteUnite(b.quantite, s.unite)} ${deLibelle(s.libelle)}${echeance}${b.montant > 0 ? `, environ ${formatFcfa(b.montant)}` : ""}.`;
    } else {
      message = `${s.libelle} est sous le seuil : ${s.quantite} ${s.unite.split(" de ")[0]}${s.quantite > 1 && s.unite !== "kg" ? "s" : ""} en stock.`;
    }
    out.push({
      id: `stock-${s.id}`,
      jour,
      niveau: aZero || b ? "important" : "info",
      source: "stock",
      cible: s.id,
      message,
      destinataires: [],
      feu,
      action: b && s.categorie === "intrants" && /aliment/i.test(s.libelle) && fournisseur ? { libelle: "Voir la provenderie", href: "/marche/annuaire" } : { libelle: "Voir le stock", href: "/gestion/ressources" },
      activiteId: s.activite_id,
      postes: ["stock", "responsable_activite", "gerant"],
      aDecider: Boolean(b),
      urgence: b?.dansJours ?? 999,
    });
  }

  // Créances échues (MAR-05) : rien d'échu vert, moins de 15 jours orange, 15 jours ou plus rouge.
  for (const c of cycles) {
    for (const cr of creancesDuCycle(c, jour).filter((x) => x.echue)) {
      const tacheRelance = c.taches?.find((t) => t.etat !== "terminee" && /relancer|encaiss/i.test(t.titre));
      out.push({
        id: `creance-${cr.mission}`,
        jour,
        niveau: "important",
        source: "finances",
        cible: cr.mission,
        message: `${cr.client} te doit ${formatFcfa(cr.reste)} depuis ${pluriel(cr.depuisJours, "jour")}.`,
        destinataires: [],
        feu: cr.depuisJours >= 15 ? "rouge" : "orange",
        action: { libelle: "Relancer", href: tacheRelance ? `/gestion/taches/${tacheRelance.id}` : "/gestion/finances" },
        activiteId: cr.activiteId,
        postes: ["commercial", "administration", "gerant"],
        aDecider: true,
        urgence: -cr.depuisJours,
      });
    }
  }

  // Demandes d'expert sans réponse (OPE-05) : tâche dans plus de 7 jours vert, dans 7 jours ou moins orange, dans 2 jours ou moins rouge.
  for (const d of entrepriseActive().experts.demandes) {
    if (d.statut !== "en_attente_conseiller" || !d.lie_a) continue;
    const c = cycles.find((x) => x.taches?.some((t) => t.id === d.lie_a));
    const t = c?.taches?.find((x) => x.id === d.lie_a);
    if (!c || !t) continue;
    const dans = t.debut_jour - jour;
    if (dans > 7) continue;
    out.push({
      id: `expert-${d.id}`,
      jour,
      niveau: "important",
      source: "expert",
      cible: d.id,
      message: `L'expert n'a pas répondu sur « ${t.titre.charAt(0).toLowerCase() + t.titre.slice(1)} », prévu ${jourRelatif(t.debut_jour)}.`,
      destinataires: [],
      feu: dans <= 2 ? "rouge" : "orange",
      action: { libelle: "Voir la demande", href: "/cultisia/experts" },
      lien: d.id,
      activiteId: c.activite_id,
      postes: ["gerant"],
      aDecider: true,
      urgence: dans,
    });
  }

  // Marge de sécurité rouge (FIN-04) : le prix peut baisser de moins de 10 % avant de ne plus rien gagner.
  for (const c of cycles) {
    const m = margeSecurite(c);
    if (!m || m.feu !== "rouge") continue;
    out.push({
      id: `marge-${c.id}`,
      jour,
      niveau: "important",
      source: "budget",
      cible: c.id,
      message: `Marge faible sur ${activite(c.activite_id)?.nom.toLowerCase()} : si ton prix baisse de ${Math.round(m.pct)}${NBSP}%, tu ne gagnes plus rien (${formatPct(m.pct)}).`,
      destinataires: [],
      feu: "rouge",
      action: { libelle: "Voir le cycle", href: `/gestion/cycles/${c.id}` },
      activiteId: c.activite_id,
      postes: ["gerant"],
      aDecider: false,
      urgence: 100,
    });
  }

  // Prix payé au-dessus de la référence (MAR-03).
  for (const c of cycles) {
    const p = prixPayeMatiere(c);
    if (!p || p.feu === "vert") continue;
    out.push({
      id: `prix-${c.id}`,
      jour,
      niveau: "info",
      source: "prix",
      cible: c.id,
      message: `${p.libelle} payé ${Math.round(p.paye)} FCFA le kg, soit ${Math.round(p.ecartPct)}${NBSP}% au-dessus de la référence.`,
      destinataires: [],
      feu: p.feu,
      action: { libelle: "Voir les prix", href: "/marche/prix" },
      activiteId: c.activite_id,
      postes: ["commercial", "responsable_activite", "gerant"],
      aDecider: false,
      urgence: 200,
    });
  }

  // Échéance de crédit dans 7 jours ou moins (FIN-07).
  const cr = creditEnCours(jour);
  if (cr && cr.dansJours <= 7) {
    out.push({
      id: "credit",
      jour,
      niveau: "info",
      source: "credit",
      cible: "cr-motoculteur",
      message: `Échéance du crédit dans ${pluriel(Math.max(0, cr.dansJours), "jour")} : ${formatFcfa(cr.mensualite)}.`,
      destinataires: [],
      feu: "orange",
      action: { libelle: "Voir les finances", href: "/gestion/finances" },
      postes: ["administration", "gerant"],
      aDecider: false,
      urgence: cr.dansJours,
    });
  }

  // Entretien du matériel dans 7 jours ou moins (RES-04).
  for (const m of entrepriseActive().ressources.materiel) {
    if (m.prochain_entretien_jour === undefined) continue;
    const dans = m.prochain_entretien_jour - jour;
    if (dans > 7) continue;
    out.push({
      id: `entretien-${m.id}`,
      jour,
      niveau: "info",
      source: "materiel",
      cible: m.id,
      message: `Entretien à prévoir ${jourRelatif(m.prochain_entretien_jour)} : ${m.libelle.toLowerCase()}.`,
      destinataires: [],
      feu: dans < 0 ? "rouge" : "orange",
      action: { libelle: "Voir le matériel", href: "/gestion/ressources" },
      postes: ["stock", "gerant"],
      aDecider: false,
      urgence: dans,
    });
  }

  // Pluie prévue (TER-01) : une prévision, rattachée à la première tâche sanitaire qu'elle touche.
  const pluie = entrepriseActive().terrain.observations.find((o) => o.grandeur === "pluie_prevue_mm" && o.jour > jour && o.jour <= jour + 3);
  if (pluie) {
    const c = cycles.find((x) => x.taches?.some((t) => t.categorie === "sanitaire" && t.etat !== "terminee" && t.debut_jour > jour));
    const t = c?.taches?.find((x) => x.categorie === "sanitaire" && x.etat !== "terminee" && x.debut_jour > jour);
    out.push({
      id: "meteo-pluie",
      jour,
      niveau: "info",
      source: "meteo",
      cible: pluie.site_id,
      message: `Pluie prévue ${jourRelatif(pluie.jour)} (${pluie.valeur} mm)${t ? `, et ton traitement est prévu ${jourRelatif(t.debut_jour)}` : ""}.`,
      destinataires: [],
      action: { libelle: "Voir le terrain", href: "/gestion/terrain" },
      activiteId: c?.activite_id,
      postes: ["responsable_activite", "gerant"],
      aDecider: false,
      urgence: pluie.jour,
    });
  }

  return out.sort(comparerUrgence);
}

const ORDRE: Record<string, number> = { rouge: 0, orange: 1, vert: 2, aucun: 3 };

function comparerUrgence(a: AlerteCalculee, b: AlerteCalculee): number {
  const d = ORDRE[a.feu ?? "aucun"] - ORDRE[b.feu ?? "aucun"];
  return d !== 0 ? d : a.urgence - b.urgence;
}

/* ---------- Qui voit quoi ---------- */

/** Une alerte est-elle déjà portée par quelqu'un d'autre que le dirigeant (un titulaire actif d'un des postes de la chaîne) ? */
function estTraitee(a: AlerteCalculee): boolean {
  return a.postes.some((p) => {
    if (p === "operateur") return Boolean(a.assigneA) && attributionsDe(a.assigneA ?? "").some((x) => estActif(x) && x.poste === "operateur");
    return titulairesActifs(p, a.activiteId).length > 0;
  });
}

/**
 * L'alerte est-elle pour ce membre ? Le niveau d'accompagnement n'y change rien (retards, stocks à zéro et créances restent visibles).
 * Le dirigeant voit ce qui demande une décision, ce qui est rouge, et ce qu'aucun autre poste ne porte. Les autres voient ce que leur poste traite.
 */
export function visiblePour(a: AlerteCalculee, m: Membre): boolean {
  const mes = attributionsDe(m.id).filter(estActif);
  if (mes.length === 0) return false;
  if (mes.some((x) => x.poste === "dirigeant")) {
    // Un retard est l'affaire de celui qui tient la tâche : le dirigeant ne le voit que s'il est rouge ou si personne ne le porte.
    if (a.source === "tache") return a.feu === "rouge" || !estTraitee(a);
    return a.aDecider || a.feu === "rouge" || !estTraitee(a);
  }
  return a.postes.some((p) => {
    if (p === "operateur") return a.assigneA === m.id && mes.some((x) => x.poste === "operateur");
    return mes.some((x) => x.poste === p && (!a.activiteId || x.activites === "toutes" || x.activites.includes(a.activiteId)));
  });
}

/** Les alertes d'un membre, les plus graves d'abord. */
export function alertesPour(m: Membre, jour = 0): AlerteCalculee[] {
  return toutesLesAlertes(jour)
    .filter((a) => visiblePour(a, m))
    .map((a) => ({ ...a, destinataires: [m.id] }));
}

/** Le bloc « À décider maintenant » : trois lignes au plus, triées, chacune avec son action. */
export function aDeciderPour(m: Membre, limite = 3, jour = 0): AlerteCalculee[] {
  return alertesPour(m, jour)
    .filter((a) => a.aDecider)
    .slice(0, limite);
}

/** Pire feu des alertes d'un membre (pour la phrase d'état). */
export function pireFeuAlertes(m: Membre): Feu | undefined {
  return pireFeu(alertesPour(m).map((a) => a.feu));
}
