/** Les organisations et ce qui les relie (schéma `reseau`). Toujours avec le client de la personne : la base tient les droits. */
import { schema } from "@/core/schema-core";
import { demander } from "@/domaines/marche/commerce";
import type { Portee } from "./regles";

const table = (c: object, t: string) => schema(c, "reseau").from(t);
const appel = <T>(c: object, f: string, args: Record<string, unknown> = {}) => demander<T>(schema(c, "reseau").rpc(f, args));
const org = <T>(c: object, f: string, args: Record<string, unknown> = {}) => demander<T>(schema(c, "org").rpc(f, args));

// ---------- Casquettes et activités ----------
export type ModuleEntreprise = "boutique" | "restauration" | "livraison" | "groupement" | "agrofourniture" | "conservation";
export interface EtatModule {
  entreprise_id: string;
  module: ModuleEntreprise;
  etat: "actif" | "en_attente" | "eteint";
}
export const lireModules = (c: object, ent: string) => demander<EtatModule[]>(schema(c, "org").from("modules_entreprise").select("entreprise_id, module, etat").eq("entreprise_id", ent));
export const reglerModule = (c: object, ent: string, module: ModuleEntreprise, allumer: boolean) => org<string>(c, "regler_module", { p_entreprise: ent, p_module: module, p_allumer: allumer });
export const ouvrirEntreprise = (c: object, e: { id: string; nom: string; ville: string; enProjet: boolean; module: ModuleEntreprise | null }) =>
  org<string>(c, "ouvrir_entreprise", { p_id: e.id, p_nom: e.nom, p_ville: e.ville, p_en_projet: e.enProjet, p_module: e.module });
export const lancerEntreprise = (c: object, ent: string) => demander<void>(schema(c, "org").from("entreprises").update({ statut: "active" }).eq("id", ent).eq("statut", "en_projet"));
export const quitterEntreprise = (c: object, ent: string) => org<void>(c, "quitter", { p_entreprise: ent });
export const transmettreEntreprise = (c: object, ent: string, nouveau: string) => org<void>(c, "transmettre", { p_entreprise: ent, p_nouveau: nouveau });

export interface Suivi {
  entreprise_id: string;
  nom: string;
  ville: string | null;
  role: string;
  a_confirmer: number | null;
  taches_en_retard: number | null;
  derniere_ecriture: string | null;
}
export const lireSuivis = (c: object) => org<Suivi[]>(c, "mes_suivis");

// ---------- Candidatures ----------
export interface Candidature {
  id: string;
  genre: "financeur" | "programme" | "expert";
  nom: string;
  statut: "envoyee" | "acceptee" | "refusee";
  motif: string | null;
  cree_le: string;
}
export const lireCandidatures = (c: object, user: string) => demander<Candidature[]>(table(c, "candidatures").select("id, genre, nom, statut, motif, cree_le").eq("user_id", user).order("cree_le", { ascending: false }));
export const candidater = (c: object, x: { genre: string; nom: string; ville: string | null; specialites: string[]; message: string }) => demander<void>(table(c, "candidatures").insert(x));

// ---------- Liens ----------
export type NatureLien = "adhesion" | "programme" | "financement";
export interface Lien {
  id: string;
  cote: "organisation" | "entreprise";
  autre: string;
  ville: string | null;
  nature: NatureLien;
  programme: string | null;
  portees: Portee[];
  statut: "demande" | "actif";
  a_repondre: boolean;
  depuis: string;
  derniere_lecture: string | null;
}
export const lireLiens = (c: object, ent: string) => appel<Lien[]>(c, "mes_liens", { p_entreprise: ent });
export const lireCode = (c: object, ent: string) => appel<string>(c, "mon_code", { p_entreprise: ent });
export const demanderLien = (c: object, ent: string, code: string, nature: NatureLien, programme: string | null, portees: string[]) =>
  appel<string>(c, "demander_lien", { p_moi: ent, p_code: code, p_nature: nature, p_programme: programme, p_portees: portees });
export const repondreLien = (c: object, lien: string, accepter: boolean, portees: string[] | null) => appel<void>(c, "repondre_lien", { p_lien: lien, p_accepter: accepter, p_portees: portees });
export const reglerPortees = (c: object, lien: string, portees: string[]) => appel<void>(c, "regler_portees", { p_lien: lien, p_portees: portees });
export const rompreLien = (c: object, lien: string) => appel<void>(c, "rompre_lien", { p_lien: lien });

export interface LigneTableau {
  lien_id: string;
  entreprise: string;
  ville: string | null;
  portees: Portee[];
  cycles: { nom: string; campagne: string; statut: string; fin_prevue: string | null; taille: number | null; unite: string | null }[] | null;
  recoltes: { produit: string; quantite: number; unite: string }[] | null;
  ventes: number | null;
  entrees: number | null;
  sorties: number | null;
  retards: number | null;
}
export const lireTableau = (c: object, orga: string, nature: NatureLien, programme: string | null = null) => appel<LigneTableau[]>(c, "tableau", { p_organisation: orga, p_nature: nature, p_programme: programme });

// ---------- Coopérative ----------
export interface MembreCoop {
  id: string;
  nom: string;
  telephone: string | null;
  village: string | null;
  lien_id: string | null;
  parti_le: string | null;
}
export interface Apport {
  id: string;
  membre_id: string;
  produit_id: string;
  campagne: string;
  quantite: number;
  unite: string;
  quantite_base: number;
  unite_base: string;
  qualite: string | null;
  recu: number;
  vente_id: string | null;
  annule_le: string | null;
  pese_le: string;
  produit: { nom: string } | null;
}
export interface VenteCoop {
  id: string;
  campagne: string;
  montant_net: number;
  frais: number;
  faite_le: string;
  parts: { membre_id: string; quantite_base: number; montant: number; verse_le: string | null }[];
}
export interface AchatGroupe {
  id: string;
  titre: string;
  unite: string;
  jusqu_au: string;
  statut: "ouvert" | "commande" | "distribue" | "annule";
  besoins: { membre_id: string; quantite: number; recu_le: string | null }[];
}
export async function lireCooperative(c: object, coop: string) {
  const [membres, apports, ventes, achats] = await Promise.all([
    demander<MembreCoop[]>(table(c, "coop_membres").select("id, nom, telephone, village, lien_id, parti_le").eq("cooperative_id", coop).order("nom")),
    demander<Omit<Apport, "produit">[]>(table(c, "coop_apports").select("id, membre_id, produit_id, campagne, quantite, unite, quantite_base, unite_base, qualite, recu, vente_id, annule_le, pese_le").eq("cooperative_id", coop).order("recu", { ascending: false }).limit(500)),
    demander<VenteCoop[]>(table(c, "coop_ventes").select("id, campagne, montant_net, frais, faite_le, parts:coop_parts(membre_id, quantite_base, montant, verse_le)").eq("cooperative_id", coop).order("faite_le", { ascending: false })),
    demander<AchatGroupe[]>(table(c, "coop_achats").select("id, titre, unite, jusqu_au, statut, besoins:coop_besoins(membre_id, quantite, recu_le)").eq("cooperative_id", coop).order("cree_le", { ascending: false })),
  ]);
  const noms = await lireNomsProduits(c, apports.map((a) => a.produit_id));
  return { membres, apports: apports.map((a): Apport => ({ ...a, produit: noms.has(a.produit_id) ? { nom: noms.get(a.produit_id)! } : null })), ventes, achats };
}
export async function lireNomsProduits(c: object, ids: string[]): Promise<Map<string, string>> {
  const uniques = [...new Set(ids)];
  if (uniques.length === 0) return new Map();
  return new Map((await demander<{ id: string; nom: string }[]>(schema(c, "ref").from("produits").select("id, nom").in("id", uniques))).map((p) => [p.id, p.nom]));
}
export const ajouterMembre = (c: object, coop: string, m: { nom: string; telephone: string | null; village: string | null }) => demander<void>(table(c, "coop_membres").insert({ ...m, cooperative_id: coop }));
export const peserApport = (c: object, a: { id: string; coop: string; membre: string; produit: string; campagne: string; quantite: number; unite: string; qualite: string | null }) =>
  appel<number>(c, "peser_apport", { p_id: a.id, p_cooperative: a.coop, p_membre: a.membre, p_produit: a.produit, p_campagne: a.campagne, p_quantite: a.quantite, p_unite: a.unite, p_qualite: a.qualite });
export const annulerApport = (c: object, id: string) => appel<void>(c, "annuler_apport", { p_apport: id });
export const partagerVente = (c: object, v: { id: string; coop: string; produit: string; campagne: string; montant: number; frais: number }) =>
  appel<number>(c, "partager_vente", { p_id: v.id, p_cooperative: v.coop, p_produit: v.produit, p_campagne: v.campagne, p_montant: v.montant, p_frais: v.frais });
export const noterVersement = (c: object, vente: string, membre: string) => appel<void>(c, "noter_versement", { p_vente: vente, p_membre: membre });
export const ouvrirAchat = (c: object, coop: string, a: { id: string; titre: string; unite: string; jusqu_au: string }) => demander<void>(table(c, "coop_achats").insert({ ...a, cooperative_id: coop }));
export const avancerAchat = (c: object, id: string, statut: AchatGroupe["statut"]) => demander<void>(table(c, "coop_achats").update({ statut }).eq("id", id));
export const poserBesoin = (c: object, achat: string, membre: string, quantite: number) => demander<void>(table(c, "coop_besoins").upsert({ achat_id: achat, membre_id: membre, quantite }));
/** Ce que l'adhérent voit de sa coopérative : ses reçus et ses parts, jamais ceux des autres. */
export async function lireMesApports(c: object) {
  const [apports, parts] = await Promise.all([
    demander<{ id: string; recu: number; quantite: number; unite: string; produit_id: string; campagne: string; pese_le: string; annule_le: string | null }[]>(table(c, "coop_apports").select("id, recu, quantite, unite, produit_id, campagne, pese_le, annule_le, coop_membres!inner(lien_id)").not("coop_membres.lien_id", "is", null).order("pese_le", { ascending: false }).limit(100)),
    demander<{ vente_id: string; montant: number; quantite_base: number; verse_le: string | null }[]>(table(c, "coop_parts").select("vente_id, montant, quantite_base, verse_le, coop_membres!inner(lien_id)").not("coop_membres.lien_id", "is", null)),
  ]);
  return { apports, parts, produits: await lireNomsProduits(c, apports.map((a) => a.produit_id)) };
}

// ---------- Financement ----------
export interface Dossier {
  id: string;
  lien_id: string;
  cote: "organisation" | "entreprise";
  autre: string;
  ville: string | null;
  objet: string;
  montant_demande: number;
  montant_accorde: number | null;
  statut: "envoye" | "a_completer" | "accorde" | "refuse" | "retire" | "solde";
  reponse: string | null;
  cree_le: string;
  projet: string | null;
  resultats: Record<string, unknown> | null;
  financement: Record<string, unknown> | null;
  echeances: { id: string; date: string; montant: number; recue_le: string | null }[];
  en_retard: boolean;
  conflit: boolean;
}
export const lireDossiers = (c: object, ent: string) => appel<Dossier[]>(c, "lire_dossiers", { p_entreprise: ent });
export const envoyerDossier = (c: object, d: { id: string; lien: string; objet: string; montant: number; version: string | null }) =>
  appel<string>(c, "envoyer_dossier", { p_id: d.id, p_lien: d.lien, p_objet: d.objet, p_montant: d.montant, p_version: d.version });
export const repondreDossier = (c: object, id: string, statut: Dossier["statut"], reponse: string | null, montant: number | null = null) =>
  appel<void>(c, "repondre_dossier", { p_dossier: id, p_statut: statut, p_reponse: reponse, p_montant: montant });
export const poserEcheances = (c: object, id: string, echeances: { date: string; montant: number }[]) => appel<number>(c, "poser_echeances", { p_dossier: id, p_echeances: echeances });
export const noterEcheance = (c: object, id: string) => appel<void>(c, "noter_echeance", { p_echeance: id });
export const lireVersionsPlan = (c: object, ent: string) => demander<{ id: string; libelle: string }[]>(schema(c, "plan").from("versions").select("id, libelle").eq("entreprise_id", ent).order("cree_le", { ascending: false }).limit(50));

// ---------- Programmes ----------
export interface Programme {
  id: string;
  nom: string;
  objectif: string | null;
  debut: string | null;
  fin: string | null;
  statut: "en_preparation" | "en_cours" | "termine";
}
export interface Indicateur {
  id: string;
  libelle: string;
  unite: string | null;
  cible: number | null;
  calcul: "saisie" | "beneficiaires" | "recolte_kg" | "ventes_fcfa" | "cycles_en_cours";
  valeur: number | null;
  origine: "declare" | "constate" | "estime" | "calcule" | null;
  au: string | null;
  partagent: number;
  beneficiaires: number;
}
export const lireProgrammes = (c: object, orga: string) => demander<Programme[]>(table(c, "programmes").select("id, nom, objectif, debut, fin, statut").eq("organisation_id", orga).order("cree_le", { ascending: false }));
export const creerProgramme = (c: object, orga: string, p: Omit<Programme, "statut">) => demander<void>(table(c, "programmes").insert({ ...p, organisation_id: orga }));
export const lireIndicateurs = (c: object, programme: string) => appel<Indicateur[]>(c, "lire_indicateurs", { p_programme: programme });
export const creerIndicateur = (c: object, i: { id: string; programme_id: string; libelle: string; unite: string | null; cible: number | null; calcul: string }) => demander<void>(table(c, "indicateurs").insert(i));
export const releverIndicateur = (c: object, r: { indicateur_id: string; valeur: number; origine: string; note: string | null; releve_le: string }) => demander<void>(table(c, "releves_indicateur").insert(r));

// ---------- Conservation ----------
export interface Chambre {
  id: string;
  organisation_id: string;
  nom: string;
  genre: "chambre_froide" | "magasin" | "sechoir";
  capacite_kg: number;
  temperature_min: number | null;
  temperature_max: number | null;
  prix_kg_jour: number | null;
  ouverte: boolean;
  ville: string | null;
}
export interface Reservation {
  id: string;
  cote: "tenant" | "client";
  chambre_id: string;
  chambre: string;
  autre: string;
  produit: string;
  quantite_kg: number;
  entre_kg: number | null;
  sorti_kg: number | null;
  debut: string;
  fin: string;
  statut: "demandee" | "confirmee" | "entree" | "sortie" | "refusee" | "annulee";
  recepisse: string | null;
}
export const lireChambres = (c: object) => demander<Chambre[]>(table(c, "chambres").select("*").order("nom"));
export const creerChambre = (c: object, x: Omit<Chambre, "ouverte">) => demander<void>(table(c, "chambres").insert(x));
export const lireReservations = (c: object, ent: string) => appel<Reservation[]>(c, "lire_reservations", { p_entreprise: ent });
export const lirePlaceLibre = (c: object, chambre: string, debut: string, fin: string) => appel<number>(c, "place_libre", { p_chambre: chambre, p_debut: debut, p_fin: fin });
export const reserver = (c: object, r: { id: string; chambre: string; client: string; produit: string; kg: number; debut: string; fin: string }) =>
  appel<void>(c, "reserver", { p_id: r.id, p_chambre: r.chambre, p_client: r.client, p_produit: r.produit, p_kg: r.kg, p_debut: r.debut, p_fin: r.fin });
export const avancerReservation = (c: object, id: string, statut: string, kg: number | null = null) => appel<string | null>(c, "avancer_reservation", { p_reservation: id, p_statut: statut, p_kg: kg });
export const releverChambre = (c: object, r: { chambre_id: string; temperature: number | null; humidite: number | null }) => demander<void>(table(c, "releves_chambre").insert(r));
export const lireRelevesChambre = (c: object, chambres: string[]) =>
  chambres.length === 0 ? Promise.resolve([]) : demander<{ chambre_id: string; temperature: number | null; humidite: number | null; releve_le: string }[]>(table(c, "releves_chambre").select("chambre_id, temperature, humidite, releve_le").in("chambre_id", chambres).order("releve_le", { ascending: false }).limit(200));

// ---------- Équipe Cultiso ----------
export interface AVerifier {
  genre: "boutique" | "societe" | "livreur" | "candidature" | "module" | "demande_expert";
  id: string;
  nom: string;
  detail: string;
  depuis: string | null;
  conflit: boolean;
}
export const lireAVerifier = (c: object) => appel<AVerifier[]>(c, "a_verifier");
export const verifier = (c: object, v: AVerifier, accepter: boolean, motif: string | null) => appel<void>(c, "verifier", { p_genre: v.genre, p_id: v.id, p_accepter: accepter, p_motif: motif });
export const lireRecoltesAVenir = (c: object) => appel<{ region: string; activite: string; mois: string; fermes: number }[]>(c, "recoltes_a_venir");
export const estAdmin = (c: object) => demander<boolean>(schema(c, "site").rpc("est_admin"));
