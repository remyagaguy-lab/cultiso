// Postes, titulaires et places de pilotage de l'entreprise de démonstration.
// Code pur : l'équipe de départ vient des membres de la démo, les changements viennent de l'état local de l'appareil.
// Sources : ROLES-ET-POSTES.md §3, §4 bis (activation par invitation) et PLACES-ET-ABONNEMENT.md (règle des places).
import { entrepriseActive } from "./courante";
import type { Attribution, Delegation, EquipeEtat, Membre, PosteId, RoleMembre, StatutTravail, TypeActivite } from "./types";

export const PLACES_INCLUSES = 5;

export const LIBELLE_POSTE: Record<PosteId, string> = {
  dirigeant: "Dirigeant",
  gerant: "Gérant",
  responsable_activite: "Responsable d'activité",
  operateur: "Opérateur",
  commercial: "Commercial et achats",
  stock: "Stock, matériel et logistique",
  administration: "Administration et finances",
  observateur: "Observateur (financeur)",
};

/** Postes qu'un propriétaire peut activer (le dirigeant, lui, n'est pas activable). */
export const POSTES_ACTIVABLES: PosteId[] = ["gerant", "responsable_activite", "operateur", "commercial", "stock", "administration"];

/** Ce que fait le poste, en une phrase pour l'écran « Qui tiendra ce poste ? ». */
export const AIDE_POSTE: Record<PosteId, string> = {
  dirigeant: "Décide, engage l'argent, fixe les objectifs.",
  gerant: "Organise la semaine, commande, répartit le travail.",
  responsable_activite: "Conduit une activité : sa bande, sa parcelle, sa fournée.",
  operateur: "Fait les tâches du jour, pointe ses heures. Aucun accès à l'argent.",
  commercial: "Vend, encaisse, suit les prix. Occupe une place de pilotage.",
  stock: "Tient les stocks et le matériel.",
  administration: "Tient les écritures, les justificatifs et les échéances.",
  observateur: "Suit ce que l'entrepreneur partage : lecture seule, aucune saisie.",
};

/** Libellé du poste selon le type d'activité (ROLES-ET-POSTES.md §6.2). */
export function libellePoste(poste: PosteId, type?: TypeActivite): string {
  if (poste === "responsable_activite") {
    const l: Partial<Record<TypeActivite, string>> = {
      vegetal: "Chef de culture",
      animal: "Responsable d'élevage",
      halieutique: "Responsable de bassin",
      transformation: "Responsable de production",
      services: "Chef de chantier",
      negoce: "Responsable d'achat et de stock",
    };
    return (type && l[type]) || LIBELLE_POSTE[poste];
  }
  if (poste === "operateur") {
    const l: Partial<Record<TypeActivite, string>> = {
      vegetal: "Ouvrier agricole",
      animal: "Aide d'élevage",
      halieutique: "Aide de bassin",
      transformation: "Opérateur de transformation",
      services: "Opérateur de machine",
      negoce: "Manutentionnaire",
    };
    return (type && l[type]) || LIBELLE_POSTE[poste];
  }
  return LIBELLE_POSTE[poste];
}

export const ROLE_DU_POSTE: Record<PosteId, RoleMembre> = {
  dirigeant: "proprietaire",
  gerant: "gerant",
  responsable_activite: "chef_equipe",
  operateur: "ouvrier",
  commercial: "ouvrier",
  stock: "ouvrier",
  administration: "comptable",
  observateur: "observateur",
};

export const DELEGATIONS_DU_POSTE: Record<PosteId, Delegation[]> = {
  dirigeant: [],
  gerant: [],
  responsable_activite: ["pointage"],
  operateur: [],
  commercial: ["ventes"],
  stock: ["stocks"],
  administration: [],
  observateur: [],
};

/** Chaîne de repli : si un poste n'est pas actif, ses tuiles vont au poste suivant (ROLES-ET-POSTES.md §4 bis.3). */
export const CHAINE_DE_REPLI: Record<PosteId, PosteId[]> = {
  operateur: ["operateur", "responsable_activite", "gerant", "dirigeant"],
  responsable_activite: ["responsable_activite", "gerant", "dirigeant"],
  commercial: ["commercial", "gerant", "dirigeant"],
  stock: ["stock", "gerant", "dirigeant"],
  administration: ["administration", "gerant", "dirigeant"],
  gerant: ["gerant", "dirigeant"],
  dirigeant: ["dirigeant"],
  observateur: [],
};

/* ---------- Équipe de départ : celle de la démo ---------- */

const POSTE_DEPUIS_VUE: Record<string, PosteId | undefined> = {
  proprietaire: "dirigeant",
  gerant: "gerant",
  chef_equipe: "responsable_activite",
  ouvrier: "operateur",
  comptable: "administration",
};

const STATUT_DEMO: Record<string, StatutTravail> = {
  "m-akouvi": "famille",
  "m-koffi": "salarie",
  "m-yao": "salarie",
  "m-afi": "salarie",
  "m-mawuli": "saisonnier",
  "m-edem": "externe",
};

/** Les attributions des comptes de la démo « Domaine de Kloto », une par compte (hors conseiller). */
function attributionsKloto(): Attribution[] {
  const out: Attribution[] = [];
  for (const m of entrepriseActive().membres) {
    const poste = POSTE_DEPUIS_VUE[m.vue_accueil ?? ""];
    if (!poste) continue;
    out.push({
      id: `at-${m.id}`,
      poste,
      membreId: m.id,
      nom: m.nom,
      activites: m.activites === "sur demande" ? [] : m.activites,
      statut: "actif",
      statutTravail: STATUT_DEMO[m.id] ?? "salarie",
      delegations: DELEGATIONS_DU_POSTE[poste],
    });
  }
  return out;
}

/**
 * L'équipe de départ de la démo, comme à la création d'une entreprise : la dirigeante est seule et porte tous les postes.
 * Les autres comptes de la démo existent, mais ne tiennent aucun poste tant qu'on ne les a pas invités (voir `etatKloto`).
 */
export function equipeDeBase(): EquipeEtat {
  return { attributions: attributionsKloto().filter((a) => a.poste === "dirigeant"), placesEnPlus: 0, gerantInviteOperateurs: true };
}

/** Les trois états de Kloto (ROLES-ET-POSTES.md §4 bis.3) et l'équipe complète de la démo d'origine. Raccourcis de démo : même résultat que d'inviter et d'accepter à la main. */
export type EtatKloto = "seule" | "gerant" | "elevage" | "complet";

export function etatKloto(etat: EtatKloto): EquipeEtat {
  const tous = attributionsKloto();
  const garde: Record<EtatKloto, string[]> = {
    seule: ["m-akouvi"],
    gerant: ["m-akouvi", "m-koffi"],
    elevage: ["m-akouvi", "m-koffi", "m-yao"],
    complet: tous.map((a) => a.membreId as string),
  };
  return { attributions: tous.filter((a) => garde[etat].includes(a.membreId as string)), placesEnPlus: 0, gerantInviteOperateurs: true };
}

let courante: EquipeEtat = equipeDeBase();

/** Remplace l'équipe lue par les sélecteurs (appelée au rendu par DemoProvider) ; sans appel, c'est l'équipe de la démo. */
export function definirEquipe(e: EquipeEtat | null): void {
  courante = e ?? equipeDeBase();
}
export const equipeActuelle = (): EquipeEtat => courante;

/* ---------- Lectures ---------- */

const cle = (a: Attribution): string => a.membreId ?? `invite-${a.id}`;

export const estActif = (a: Attribution): boolean => a.statut === "actif";

const couvre = (a: Attribution, activiteId?: string): boolean => !activiteId || a.activites === "toutes" || a.activites.includes(activiteId);

export function attributionsDe(membreId: string, e: EquipeEtat = courante): Attribution[] {
  return e.attributions.filter((a) => a.membreId === membreId);
}

/** Les postes qu'une personne tient réellement (invitation acceptée et accès non coupé). */
export function postesActifsDe(membreId: string, e: EquipeEtat = courante): PosteId[] {
  return attributionsDe(membreId, e).filter(estActif).map((a) => a.poste);
}

/** Vrai si la personne a au moins un accès actif à l'entreprise. */
export function aUnAcces(membreId: string, e: EquipeEtat = courante): boolean {
  return postesActifsDe(membreId, e).length > 0;
}

/** Pourquoi une personne n'a pas (ou plus) accès : invitation en attente, pause, ou poste jamais activé. */
export function raisonSansAcces(membreId: string, e: EquipeEtat = courante): { etat: "en_attente" | "en_pause" | "non_active"; message: string } {
  const mes = attributionsDe(membreId, e);
  if (mes.some((a) => a.statut === "en_attente")) {
    return { etat: "en_attente", message: "Ton invitation n'est pas encore acceptée. Tant qu'elle ne l'est pas, tu n'as accès à rien." };
  }
  if (mes.some((a) => a.statut === "en_pause")) {
    return { etat: "en_pause", message: "Le propriétaire a mis ton poste en pause. Ton compte reste, tes saisies passées restent à ton nom." };
  }
  return { etat: "non_active", message: "Ton poste n'est pas activé dans cette entreprise. Le propriétaire doit t'inviter pour qu'il le soit." };
}

/** Qui peut inviter pour un poste : le propriétaire pour tous ; le gérant seulement pour les opérateurs, si le propriétaire l'a autorisé (réglage). */
export function peutInviterPoste(viewer: Membre, poste: PosteId, e: EquipeEtat = courante): boolean {
  if (viewer.role === "proprietaire") return poste !== "dirigeant";
  if (viewer.role === "gerant") return poste === "operateur" && e.gerantInviteOperateurs !== false && aUnAcces(viewer.id, e);
  return false;
}

export function reglerGerantInvite(e: EquipeEtat, autorise: boolean): EquipeEtat {
  return { ...e, gerantInviteOperateurs: autorise };
}

export function titulairesActifs(poste: PosteId, activiteId?: string, e: EquipeEtat = courante): Attribution[] {
  return e.attributions.filter((a) => estActif(a) && a.poste === poste && couvre(a, activiteId));
}

/** Le poste qui porte vraiment un travail : le premier actif de la chaîne de repli (le dirigeant, lui, est toujours là). */
export function posteEffectif(poste: PosteId, activiteId?: string, e: EquipeEtat = courante): PosteId {
  for (const p of CHAINE_DE_REPLI[poste]) {
    if (p === "dirigeant" || titulairesActifs(p, activiteId, e).length > 0) return p;
  }
  return "dirigeant";
}

/** Vrai si cette personne porte ce poste ou, à défaut, celui qui le remplace dans la chaîne de repli. */
export function porteLePoste(membreId: string, poste: PosteId, activiteId?: string, e: EquipeEtat = courante): boolean {
  const effectif = posteEffectif(poste, activiteId, e);
  if (effectif === "dirigeant") return postesActifsDe(membreId, e).includes("dirigeant");
  return titulairesActifs(effectif, activiteId, e).some((a) => a.membreId === membreId);
}

/** Personnes de l'équipe (hors externes et hors dirigeant) : sans elles, il n'y a rien à superviser. */
export function autresPersonnes(e: EquipeEtat = courante): Attribution[] {
  const vues = new Set<string>();
  return e.attributions.filter((a) => {
    if (!estActif(a) || a.poste === "dirigeant" || a.statutTravail === "externe" || vues.has(cle(a))) return false;
    vues.add(cle(a));
    return true;
  });
}

/* ---------- Places de pilotage ---------- */

/** « Qui touche à l'argent ou pilote occupe une place ; qui exécute ne coûte rien. » */
export function occupeUnePlace(a: Attribution): boolean {
  if (a.statut !== "actif" && a.statut !== "en_attente") return false;
  if (a.statutTravail === "externe") return false;
  return a.poste === "dirigeant" || a.poste === "gerant" || a.poste === "responsable_activite" || a.poste === "commercial" || a.poste === "administration" || a.delegations.includes("ventes");
}

export function placesUtilisees(e: EquipeEtat = courante): number {
  return new Set(e.attributions.filter(occupeUnePlace).map(cle)).size;
}

export function placesTotal(e: EquipeEtat = courante): number {
  return PLACES_INCLUSES + e.placesEnPlus;
}

export function equipeTerrain(e: EquipeEtat = courante): Attribution[] {
  const vues = new Set<string>();
  return e.attributions.filter((a) => {
    if ((a.statut !== "actif" && a.statut !== "en_attente") || occupeUnePlace(a) || a.statutTravail === "externe" || vues.has(cle(a))) return false;
    vues.add(cle(a));
    return true;
  });
}

export function externes(e: EquipeEtat = courante): Attribution[] {
  return e.attributions.filter((a) => a.statutTravail === "externe" && (a.statut === "actif" || a.statut === "en_attente"));
}

/* ---------- Invitation d'un poste (règles R1 à R7) ---------- */

export interface DemandeInvitation {
  poste: PosteId;
  /** Compte existant ; absent pour une nouvelle personne (nom et contact). */
  membreId: string | null;
  nom: string;
  contact?: string;
  activites: string[] | "toutes";
  statutTravail: StatutTravail;
}

export type VerdictInvitation =
  | { ok: false; raison: string }
  | { ok: true; occupePlace: boolean; placesApres: number; limiteAtteinte: boolean };

/** Vérifie une invitation avant l'envoi : le poste est-il activable, quelle place prend-elle ? */
export function verifierInvitation(e: EquipeEtat, d: DemandeInvitation): VerdictInvitation {
  if (d.poste === "dirigeant") return { ok: false, raison: "Le poste de dirigeant n'est pas activable : un associé devient un second propriétaire." };
  if (d.nom.trim() === "") return { ok: false, raison: "Choisis une personne ou écris son nom." };
  if (d.membreId === null && (d.contact ?? "").trim() === "") return { ok: false, raison: "Il faut un numéro de téléphone ou une adresse e-mail pour envoyer l'invitation." };
  const enCours = e.attributions.filter((a) => a.statut === "actif" || a.statut === "en_attente");
  if (d.poste === "gerant" && enCours.some((a) => a.poste === "gerant")) return { ok: false, raison: "Ton entreprise a déjà un gérant. Désactive son poste pour en inviter un autre." };
  if (d.poste === "responsable_activite") {
    if (d.activites === "toutes" || d.activites.length === 0) return { ok: false, raison: "Coche l'activité que cette personne conduira." };
    const prise = d.activites.find((id) => enCours.some((a) => a.poste === "responsable_activite" && couvre(a, id)));
    if (prise) return { ok: false, raison: "Cette activité a déjà un responsable (un seul par activité)." };
  }
  if (d.poste === "operateur" && d.activites !== "toutes" && d.activites.length === 0) return { ok: false, raison: "Coche au moins une activité." };
  if (d.membreId && enCours.some((a) => a.membreId === d.membreId && a.poste === d.poste && (d.poste !== "responsable_activite" && d.poste !== "operateur"))) {
    return { ok: false, raison: "Cette personne tient déjà ce poste." };
  }
  const essai = ajouterAttribution(e, d, "essai", "", "en_attente");
  const apres = placesUtilisees(essai);
  const avant = placesUtilisees(e);
  return { ok: true, occupePlace: apres > avant, placesApres: apres, limiteAtteinte: apres > placesTotal(e) };
}

function ajouterAttribution(e: EquipeEtat, d: DemandeInvitation, id: string, creeLe: string, statut: Attribution["statut"]): EquipeEtat {
  const a: Attribution = {
    id,
    poste: d.poste,
    membreId: d.membreId,
    nom: d.nom,
    contact: d.contact,
    activites: d.poste === "gerant" || d.poste === "administration" ? "toutes" : d.activites,
    statut,
    statutTravail: d.statutTravail,
    delegations: DELEGATIONS_DU_POSTE[d.poste],
    invitationLe: creeLe || undefined,
  };
  return { ...e, attributions: [...e.attributions, a] };
}

/** Envoie l'invitation : le poste passe « en attente », l'exploitant le tient encore (R3). `brouillon` : rien n'est envoyé. */
export function inviter(e: EquipeEtat, d: DemandeInvitation, id: string, creeLe: string, brouillon = false): EquipeEtat {
  return ajouterAttribution(e, d, id, creeLe, brouillon ? "brouillon" : "en_attente");
}

/** Une place en plus disparaît dès qu'elle est libérée (PLACES-ET-ABONNEMENT.md §3.4) : on ne garde que celles qui servent. */
export function ajusterPlaces(e: EquipeEtat): EquipeEtat {
  const utiles = Math.max(0, placesUtilisees(e) - PLACES_INCLUSES);
  return e.placesEnPlus > utiles ? { ...e, placesEnPlus: utiles } : e;
}

/** À la limite, l'entrepreneur choisit d'ajouter une place de plus (aucun prix n'existe encore). */
export function ajouterPlace(e: EquipeEtat): EquipeEtat {
  return { ...e, placesEnPlus: e.placesEnPlus + 1 };
}

/** Simule l'acceptation de l'invitation par la personne invitée (bouton de démo). */
export function accepter(e: EquipeEtat, id: string): EquipeEtat {
  return {
    ...e,
    attributions: e.attributions.map((a) => (a.id === id && a.statut === "en_attente" ? { ...a, statut: "actif", membreId: a.membreId ?? `m-inv-${a.id}` } : a)),
  };
}

export function annulerInvitation(e: EquipeEtat, id: string): EquipeEtat {
  return ajusterPlaces({ ...e, attributions: e.attributions.filter((a) => !(a.id === id && (a.statut === "en_attente" || a.statut === "brouillon"))) });
}

/** Rend le poste à l'exploitant (R6) : l'attribution disparaît, ses saisies restent attribuées à son nom. Le dirigeant ne se désactive pas. */
export function desactiver(e: EquipeEtat, id: string): EquipeEtat {
  return ajusterPlaces({ ...e, attributions: e.attributions.filter((a) => !(a.id === id && a.poste !== "dirigeant")) });
}

/** Pause saisonnière : le compte reste, l'accès est coupé, la place est libérée. */
export function mettreEnPause(e: EquipeEtat, id: string): EquipeEtat {
  return ajusterPlaces({ ...e, attributions: e.attributions.map((a) => (a.id === id && a.statut === "actif" && a.poste !== "dirigeant" ? { ...a, statut: "en_pause" } : a)) });
}

/** Fin de campagne : met en pause les saisonniers et les titulaires de postes d'activité, pour les retrouver ensuite. */
export function mettreEquipeEnPause(e: EquipeEtat): EquipeEtat {
  return ajusterPlaces({
    ...e,
    attributions: e.attributions.map((a) => (a.statut === "actif" && a.poste !== "dirigeant" && a.statutTravail !== "externe" ? { ...a, statut: "en_pause" } : a)),
  });
}

export function enPause(e: EquipeEtat = courante): Attribution[] {
  return e.attributions.filter((a) => a.statut === "en_pause");
}

/** Réactive des personnes en pause : leur invitation repart (« en attente »), sans rien d'automatique. */
export function reactiver(e: EquipeEtat, ids: string[], creeLe: string): EquipeEtat {
  return { ...e, attributions: e.attributions.map((a) => (ids.includes(a.id) && a.statut === "en_pause" ? { ...a, statut: "en_attente", invitationLe: creeLe } : a)) };
}

/** Places que prendrait la réactivation de ces personnes. */
export function placesApresReactivation(e: EquipeEtat, ids: string[]): number {
  return placesUtilisees(reactiver(e, ids, ""));
}

/* ---------- Membres, y compris ceux qui viennent d'être invités ---------- */

const FINANCES_DU_ROLE: Record<RoleMembre, Membre["finances"]> = {
  proprietaire: "complet",
  gerant: "par_activite",
  chef_equipe: "aucun",
  ouvrier: "aucun",
  comptable: "lecture",
  conseiller: "aucun",
  observateur: "lecture",
};

const ESPACES_DU_ROLE: Record<RoleMembre, string[]> = {
  proprietaire: ["accueil", "gestion", "cultisia", "projets", "marche"],
  gerant: ["accueil", "gestion", "marche"],
  chef_equipe: ["accueil", "gestion"],
  ouvrier: ["accueil", "gestion"],
  comptable: ["gestion"],
  conseiller: ["cultisia"],
  observateur: ["accueil", "projets", "cultisia"],
};

/** Les membres connus : ceux de la démo, plus les personnes dont une invitation a été acceptée (compte créé pendant l'invitation). */
export function membresEffectifs(e: EquipeEtat = courante): Membre[] {
  const base = [...entrepriseActive().membres];
  const connus = new Set(base.map((m) => m.id));
  for (const a of e.attributions) {
    if (!a.membreId || connus.has(a.membreId)) continue;
    connus.add(a.membreId);
    const roles = e.attributions.filter((x) => x.membreId === a.membreId);
    const principal = roles[0];
    const role = ROLE_DU_POSTE[principal.poste];
    base.push({
      id: a.membreId,
      nom: a.nom,
      role,
      poste: LIBELLE_POSTE[principal.poste],
      espaces: ESPACES_DU_ROLE[role],
      activites: principal.activites,
      finances: FINANCES_DU_ROLE[role],
      vue_accueil: role === "chef_equipe" ? "chef_equipe" : role,
    });
  }
  return base;
}

/* ---------- Visibilité entre membres (PLACES-ET-ABONNEMENT.md §5) ---------- */

/** Heures : le propriétaire et le gérant voient tout, le comptable lit tout, chacun voit les siennes, un responsable voit celles de son équipe. */
export function peutVoirHeures(viewer: Membre, cibleId: string, activitesCible: string[]): boolean {
  if (viewer.id === cibleId) return true;
  if (viewer.role === "proprietaire" || viewer.role === "gerant" || viewer.role === "comptable") return true;
  if (viewer.role === "chef_equipe" && Array.isArray(viewer.activites)) return activitesCible.some((id) => (viewer.activites as string[]).includes(id));
  return false;
}

/** Téléphone et e-mail : seulement le propriétaire et le gérant, par défaut. */
export function peutVoirContact(viewer: Membre): boolean {
  return viewer.role === "proprietaire" || viewer.role === "gerant";
}

/** Qui voit qui : le propriétaire, le gérant et le comptable voient tous les noms ; les autres ceux de leurs activités. */
export function peutVoirMembre(viewer: Membre, cibleId: string, activitesCible: string[] | "toutes"): boolean {
  if (viewer.id === cibleId) return true;
  if (viewer.role === "proprietaire" || viewer.role === "gerant" || viewer.role === "comptable") return true;
  if (!Array.isArray(viewer.activites)) return false;
  if (activitesCible === "toutes") return true;
  return activitesCible.some((id) => (viewer.activites as string[]).includes(id));
}

/** « l'équipe » quand d'autres personnes saisissent aussi ; sinon rien (c'est l'utilisateur seul qui a saisi : « Saisi par toi »). */
export function auteurEquipe(e: EquipeEtat = courante): string | undefined {
  return autresPersonnes(e).length > 0 ? "l'équipe" : undefined;
}
