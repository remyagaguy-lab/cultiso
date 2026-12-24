/**
 * La livraison réelle (schéma `livraison`) : la société, ses livreurs, la course et ses preuves.
 * La base choisit la société, propose la course à un livreur à la fois et garde les codes ; l'écran ne fait que demander.
 */
import { schema } from "@/core/schema-core";
import { demander, type AdressePrecise } from "@/domaines/marche/commerce";

export type StatutCourse = "a_attribuer" | "proposee" | "acceptee" | "enlevee" | "livree" | "echec" | "annulee";
export type TypeVehicule = "moto" | "tricycle" | "pickup" | "camion" | "betaillere" | "camion_froid";
export type Service = "en_service" | "pause" | "hors_service";
export type MotifIncident = "absent" | "refus" | "adresse_introuvable" | "avarie" | "panne" | "accident" | "retard" | "autre";

export const LIBELLE_STATUT_COURSE: Record<StatutCourse, string> = {
  a_attribuer: "À attribuer",
  proposee: "Proposée",
  acceptee: "Va chercher le produit",
  enlevee: "En route vers le client",
  livree: "Livrée",
  echec: "Échec",
  annulee: "Annulée",
};
export const LIBELLE_VEHICULE: Record<TypeVehicule, string> = {
  moto: "Moto",
  tricycle: "Tricycle",
  pickup: "Pick-up",
  camion: "Camion",
  betaillere: "Bétaillère",
  camion_froid: "Camion frigorifique",
};
export const LIBELLE_MOTIF: Record<MotifIncident, string> = {
  absent: "Client absent",
  refus: "Client refuse",
  adresse_introuvable: "Adresse introuvable",
  avarie: "Produit abîmé",
  panne: "Panne",
  accident: "Accident",
  retard: "Retard",
  autre: "Autre",
};

export interface Livreur {
  id: string;
  entreprise_id: string;
  user_id: string;
  nom: string;
  vehicule_id: string | null;
  peut_encaisser: boolean;
  verifie_societe_le: string | null;
  verifie_cultiso_le: string | null;
  suspendu_le: string | null;
  service: Service;
}
export interface Course {
  id: string;
  commande_id: string;
  societe_id: string;
  livreur_id: string | null;
  statut: StatutCourse;
  distance_km: number;
  poids_kg: number | null;
  prix: number;
  a_encaisser: number;
  encaisse: number;
  reverse_le: string | null;
  cree_le: string;
}
export interface FeuilleDeRoute {
  id: string;
  statut: StatutCourse;
  distance_km: number;
  poids_kg: number | null;
  froid: boolean;
  vivant: boolean;
  prix: number;
  a_encaisser: number;
  expire_le: string | null;
  enlevement: AdressePrecise;
  remise: AdressePrecise;
}
export interface Suivi {
  course: string;
  statut: StatutCourse;
  livreur: string | null;
  vehicule: TypeVehicule | null;
  enlevee_le: string | null;
  livree_le: string | null;
  position: { lat: number; lng: number; le: string } | null;
}
export interface Societe {
  entreprise_id: string;
  statut: "candidature" | "en_verification" | "active" | "suspendue" | "fermee";
  attribution: "automatique" | "manuelle";
  froid: boolean;
  vivant: boolean;
  horaires: string | null;
  tarif_base: number;
  tarif_km: number;
  supplement_froid: number;
  supplement_vivant: number;
}
export interface Vehicule {
  id: string;
  type: TypeVehicule;
  immatriculation: string | null;
  charge_max_kg: number;
  froid: boolean;
  vivant: boolean;
  actif: boolean;
}
export type ReponsePreuve = { ok: true; deja?: boolean } | { ok: false; restant: number };

const livraison = (client: object) => schema(client, "livraison");
const COLONNES_LIVREUR = "id, entreprise_id, user_id, nom, vehicule_id, peut_encaisser, verifie_societe_le, verifie_cultiso_le, suspendu_le, service";
const COLONNES_COURSE = "id, commande_id, societe_id, livreur_id, statut, distance_km, poids_kg, prix, a_encaisser, encaisse, reverse_le, cree_le";

// ---------- Acheteur et vendeur ----------

export async function estimerFrais(client: object, d: { vendeurId: string; lieuId: string; poidsKg: number | null; froid: boolean; vivant: boolean }): Promise<{ distance_km: number; prix: number } | null> {
  const lignes = await demander<{ distance_km: number; prix: number }[]>(
    livraison(client).rpc("estimer", { p_vendeur: d.vendeurId, p_lieu: d.lieuId, p_poids_kg: d.poidsKg, p_froid: d.froid, p_vivant: d.vivant }),
  );
  return lignes[0] ?? null;
}
export const suivre = (client: object, commandeId: string) => demander<Suivi | null>(livraison(client).rpc("suivre", { p_commande: commandeId }));
export const monCode = (client: object, courseId: string) => demander<string | null>(livraison(client).rpc("mon_code", { p_course: courseId }));
export const relancerLivraison = (client: object, commandeId: string) => demander<void>(livraison(client).rpc("relancer", { p_commande: commandeId }));

// ---------- Livreur ----------

export const lireMesInscriptions = (client: object, userId: string) =>
  demander<Livreur[]>(livraison(client).from("livreurs").select(COLONNES_LIVREUR).eq("user_id", userId));

export const changerService = (client: object, livreurId: string, service: Service, position?: { lat: number; lng: number }) =>
  demander<void>(livraison(client).rpc("changer_service", { p_livreur: livreurId, p_service: service, p_lat: position?.lat ?? null, p_lng: position?.lng ?? null }));

/** La course proposée et la course en cours, avec ce que le livreur a le droit de voir à cet instant. */
export async function lireMesCourses(client: object, livreurIds: string[]): Promise<{ proposees: FeuilleDeRoute[]; enCours: FeuilleDeRoute[]; faites: Course[] }> {
  if (livreurIds.length === 0) return { proposees: [], enCours: [], faites: [] };
  const [propositions, courses] = await Promise.all([
    demander<{ course_id: string }[]>(livraison(client).from("propositions").select("course_id").in("livreur_id", livreurIds).is("reponse", null).gt("expire_le", new Date().toISOString())),
    demander<Course[]>(livraison(client).from("courses").select(COLONNES_COURSE).in("livreur_id", livreurIds).order("cree_le", { ascending: false }).limit(40)),
  ]);
  const feuille = (id: string) => demander<FeuilleDeRoute>(livraison(client).rpc("feuille_de_route", { p_course: id }));
  const actives = courses.filter((c) => c.statut === "acceptee" || c.statut === "enlevee");
  const [proposees, enCours] = await Promise.all([
    // Une proposition peut expirer entre les deux lectures : elle disparaît simplement de la liste.
    Promise.all(propositions.map((p) => feuille(p.course_id).catch(() => null))).then((l) => l.filter((x): x is FeuilleDeRoute => x !== null)),
    Promise.all(actives.map((c) => feuille(c.id))),
  ]);
  return { proposees, enCours, faites: courses.filter((c) => c.statut === "livree") };
}
export const repondre = (client: object, courseId: string, accepte: boolean) =>
  demander<"acceptee" | "refusee" | "trop_tard">(livraison(client).rpc("repondre", { p_course: courseId, p_accepte: accepte }));

export interface Preuve {
  poids_kg?: number;
  lat?: number;
  lng?: number;
  terrain_le: string;
  encaisse?: number;
}
export const prouver = (client: object, courseId: string, moment: "enlevement" | "remise", code: string, preuve: Preuve) =>
  demander<ReponsePreuve>(livraison(client).rpc("prouver", { p_course: courseId, p_moment: moment, p_code: code, p: preuve }));
export const signaler = (client: object, courseId: string, motif: MotifIncident, echec: boolean, note: string) =>
  demander<void>(livraison(client).rpc("signaler", { p_course: courseId, p_motif: motif, p_echec: echec, p_note: note.trim() || null }));
export const signalerChemin = (client: object, position: { lat: number; lng: number }, motif: "pont" | "inondation" | "boue" | "arbre" | "travaux" | "autre") =>
  demander<string>(livraison(client).rpc("signaler_chemin", { p_lat: position.lat, p_lng: position.lng, p_motif: motif }));

// ---------- Société ----------

export interface TableauSociete {
  societe: Societe | null;
  zones: { id: string; nom: string; rayon_km: number }[];
  vehicules: Vehicule[];
  livreurs: Livreur[];
  courses: Course[];
}
export async function lireSociete(client: object, entrepriseId: string): Promise<TableauSociete> {
  const l = livraison(client);
  const [societe, zones, vehicules, livreurs, courses] = await Promise.all([
    demander<Societe | null>(
      l.from("societes").select("entreprise_id, statut, attribution, froid, vivant, horaires, tarif_base, tarif_km, supplement_froid, supplement_vivant").eq("entreprise_id", entrepriseId).maybeSingle(),
    ),
    demander<TableauSociete["zones"]>(l.from("zones").select("id, nom, rayon_km").eq("entreprise_id", entrepriseId).order("nom")),
    demander<Vehicule[]>(l.from("vehicules").select("id, type, immatriculation, charge_max_kg, froid, vivant, actif").eq("entreprise_id", entrepriseId)),
    demander<Livreur[]>(l.from("livreurs").select(COLONNES_LIVREUR).eq("entreprise_id", entrepriseId).order("nom")),
    demander<Course[]>(l.from("courses").select(COLONNES_COURSE).eq("societe_id", entrepriseId).order("cree_le", { ascending: false }).limit(100)),
  ]);
  return { societe, zones, vehicules, livreurs, courses };
}
export type SocieteAEcrire = Omit<Societe, "entreprise_id" | "statut">;
export const enregistrerSociete = (client: object, entrepriseId: string, s: SocieteAEcrire, existe: boolean) =>
  demander<void>(existe ? livraison(client).from("societes").update(s).eq("entreprise_id", entrepriseId) : livraison(client).from("societes").insert({ ...s, entreprise_id: entrepriseId }));
export const ajouterZone = (client: object, entrepriseId: string, z: { nom: string; lat: number; lng: number; rayonKm: number }) =>
  demander<string>(livraison(client).rpc("ajouter_zone", { p_entreprise: entrepriseId, p_nom: z.nom, p_lat: z.lat, p_lng: z.lng, p_rayon_km: z.rayonKm }));
export const retirerZone = (client: object, id: string) => demander<void>(livraison(client).from("zones").delete().eq("id", id));
export const ajouterVehicule = (client: object, entrepriseId: string, v: Omit<Vehicule, "id" | "actif">) =>
  demander<void>(livraison(client).from("vehicules").insert({ ...v, entreprise_id: entrepriseId }));
export const inscrireLivreur = (client: object, l: { entrepriseId: string; userId: string; nom: string; vehiculeId: string | null; encaisse: boolean }) =>
  demander<string>(livraison(client).rpc("inscrire_livreur", { p_entreprise: l.entrepriseId, p_user: l.userId, p_nom: l.nom, p_vehicule: l.vehiculeId, p_encaisse: l.encaisse }));
export const suspendreLivreur = (client: object, livreurId: string, suspendre: boolean) =>
  demander<void>(livraison(client).rpc("suspendre_livreur", { p_livreur: livreurId, p_suspendre: suspendre }));
export const attribuer = (client: object, courseId: string, livreurId: string) =>
  demander<void>(livraison(client).rpc("attribuer", { p_course: courseId, p_livreur: livreurId }));

/** Lien d'itinéraire vers l'application de cartes du téléphone, en attendant le guidage dans Cultiso. */
export function lienItineraire(a: AdressePrecise): string | null {
  return typeof a.lat === "number" && typeof a.lng === "number" ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}` : null;
}
