/** La casquette « Moi » (schéma `personne`), les missions d'expert et les listes d'achat. */
import { schema } from "@/core/schema-core";
import { demander } from "@/domaines/marche/commerce";
import { FOYER_VIDE, type Foyer, type Ingredient, type MissionFaite, type Plat } from "./regles";

const table = (c: object, t: string) => schema(c, "personne").from(t);
const appel = <T>(c: object, f: string, args: Record<string, unknown> = {}) => demander<T>(schema(c, "personne").rpc(f, args));

// ---------- Cuisine ----------
export interface Cuisine {
  ingredients: Ingredient[];
  plats: Plat[];
  foyer: Foyer;
  foyerRempli: boolean;
  reserves: string[];
  menus: { jour: string; moment: "matin" | "midi" | "soir"; plat: string }[];
  recettes: { id: string; nom: string; texte: string }[];
  producteurs: { entreprise_id: string; nom: string; ville: string | null }[];
}
export async function lireCuisine(c: object, jours: string[]): Promise<Cuisine> {
  const [ingredients, plats, foyer, reserves, menus, recettes, suivis] = await Promise.all([
    demander<Ingredient[]>(schema(c, "ref").from("ingredients").select("code, nom, recherche, famille").order("nom")),
    demander<Plat[]>(schema(c, "ref").from("plats").select("code, nom, description, essentiels, possibles")),
    demander<Foyer | null>(table(c, "foyers").select("adultes, enfants, sans, sans_piment, budget_semaine").maybeSingle()),
    demander<{ ingredient: string }[]>(table(c, "reserves").select("ingredient")),
    demander<Cuisine["menus"]>(table(c, "menus").select("jour, moment, plat").gte("jour", jours[0]).lte("jour", jours[jours.length - 1])),
    demander<Cuisine["recettes"]>(table(c, "recettes").select("id, nom, texte").order("nom")),
    demander<{ entreprise_id: string }[]>(table(c, "producteurs_suivis").select("entreprise_id")),
  ]);
  const boutiques = suivis.length === 0 ? [] : await demander<{ entreprise_id: string; nom: string; ville: string | null }[]>(schema(c, "marche").from("boutiques").select("entreprise_id, nom, ville").in("entreprise_id", suivis.map((s) => s.entreprise_id)));
  return { ingredients, plats, foyer: foyer ?? FOYER_VIDE, foyerRempli: foyer !== null, reserves: reserves.map((r) => r.ingredient), menus, recettes, producteurs: suivis.map((s) => boutiques.find((b) => b.entreprise_id === s.entreprise_id) ?? { entreprise_id: s.entreprise_id, nom: "Boutique fermée", ville: null }) };
}
export const enregistrerFoyer = (c: object, f: Foyer) => demander<void>(table(c, "foyers").upsert({ ...f, maj_le: new Date().toISOString() }));
export const poserReserve = (c: object, ingredient: string, present: boolean) => demander<void>(present ? table(c, "reserves").upsert({ ingredient }) : table(c, "reserves").delete().eq("ingredient", ingredient));
export const poserMenu = (c: object, jour: string, moment: string, plat: string | null) => demander<void>(plat ? table(c, "menus").upsert({ jour, moment, plat }) : table(c, "menus").delete().eq("jour", jour).eq("moment", moment));
export const enregistrerRecette = (c: object, r: { id: string; nom: string; texte: string }) => demander<void>(table(c, "recettes").upsert(r));
export const supprimerRecette = (c: object, id: string) => demander<void>(table(c, "recettes").delete().eq("id", id));
export const suivreProducteur = (c: object, ent: string, suivre: boolean) => demander<void>(suivre ? table(c, "producteurs_suivis").upsert({ entreprise_id: ent }) : table(c, "producteurs_suivis").delete().eq("entreprise_id", ent));
export const suitProducteur = async (c: object, ent: string) => (await demander<unknown[]>(table(c, "producteurs_suivis").select("entreprise_id").eq("entreprise_id", ent))).length > 0;

// ---------- Travail ----------
export interface ProfilTravail {
  nom: string;
  telephone: string;
  ville: string;
  competences: string[];
  presentation: string | null;
  majeur: boolean;
}
export interface MissionOuverte {
  id: string;
  titre: string;
  description: string | null;
  employeur: string;
  ville: string;
  debut: string;
  fin: string;
  places: number;
  prises: number;
  paie: number;
  paie_par: "jour" | "tache";
  repas: boolean;
  transport: boolean;
  deja: boolean;
}
export interface MaMission extends MissionFaite {
  id: string;
  paie: number;
  paie_par: "jour" | "tache";
  statut: "demande" | "retenu" | "refuse" | "retire" | "termine";
  paye_le: string | null;
  note: number | null;
  avis: string | null;
}
export async function lireTravail(c: object, user: string) {
  const [profil, ouvertes, miennes] = await Promise.all([
    demander<ProfilTravail | null>(table(c, "travailleurs").select("nom, telephone, ville, competences, presentation, majeur").eq("user_id", user).maybeSingle()),
    appel<MissionOuverte[]>(c, "missions_ouvertes"),
    appel<MaMission[]>(c, "mes_missions"),
  ]);
  return { profil, ouvertes, miennes };
}
export const enregistrerProfilTravail = (c: object, user: string, p: ProfilTravail) => demander<void>(table(c, "travailleurs").upsert({ ...p, user_id: user }));
export const demanderMission = (c: object, id: string) => appel<string>(c, "demander_mission", { p_mission: id });
export const retirerDemande = (c: object, id: string) => appel<void>(c, "retirer_demande", { p_engagement: id });
export const confirmerPaie = (c: object, id: string) => appel<void>(c, "confirmer_paie", { p_engagement: id });

export interface MissionPubliee {
  id: string;
  titre: string;
  ville: string;
  debut: string;
  fin: string;
  places: number;
  paie: number;
  paie_par: "jour" | "tache";
  statut: "ouverte" | "complete" | "terminee" | "annulee";
}
export interface DemandeRecue {
  id: string;
  mission_id: string;
  nom: string;
  ville: string;
  telephone: string | null;
  competences: string[];
  presentation: string | null;
  statut: MaMission["statut"];
  jours: number;
  presences: Record<string, number>;
  montant_paye: number | null;
  recu_le: string | null;
  missions_faites: number;
  note_moyenne: number | null;
}
export async function lireMissionsEmployeur(c: object, ent: string) {
  const [missions, demandes] = await Promise.all([
    demander<MissionPubliee[]>(table(c, "missions").select("id, titre, ville, debut, fin, places, paie, paie_par, statut").eq("entreprise_id", ent).order("debut", { ascending: false }).limit(100)),
    appel<DemandeRecue[]>(c, "demandes_recues", { p_entreprise: ent }),
  ]);
  return { missions, demandes };
}
export const publierMission = (c: object, ent: string, m: Omit<MissionPubliee, "statut"> & { description: string | null; repas: boolean; transport: boolean }) => demander<void>(table(c, "missions").insert({ ...m, entreprise_id: ent }));
export const changerMission = (c: object, id: string, statut: MissionPubliee["statut"]) => demander<void>(table(c, "missions").update({ statut }).eq("id", id));
export const repondreEngagement = (c: object, id: string, retenir: boolean) => appel<void>(c, "repondre_engagement", { p_engagement: id, p_retenir: retenir });
export const pointer = (c: object, id: string, jour: string, part: number) => appel<void>(c, "pointer", { p_engagement: id, p_jour: jour, p_part: part });
export const noterPaie = (c: object, id: string, montant: number, note: number | null, avis: string | null) => appel<void>(c, "noter_paie", { p_engagement: id, p_montant: montant, p_note: note, p_avis: avis });

// ---------- Formations ----------
export interface ModuleFormation {
  id: string;
  ordre: number;
  titre: string;
  contenu: string;
  devoir: string | null;
  lien: string | null;
}
export interface Devoir {
  module_id: string;
  reponse: string | null;
  statut: "rendu" | "a_reprendre" | "valide";
  retour: string | null;
}
export interface Inscription {
  id: string;
  formation_id: string;
  user_id: string;
  nom: string;
  certificat: string | null;
  certifie_le: string | null;
  devoirs: Devoir[];
}
export interface Formation {
  id: string;
  organisation_id: string;
  titre: string;
  resume: string;
  formateur: string | null;
  debut: string | null;
  ouverte: boolean;
  modules: ModuleFormation[];
  inscriptions: Inscription[];
}
/** Les règles de la base font le tri : l'apprenant ne lit que son inscription, le formateur celles de sa formation. */
export function lireFormations(c: object, orga?: string): Promise<Formation[]> {
  const q = table(c, "formations").select("id, organisation_id, titre, resume, formateur, debut, ouverte, modules:modules_formation(id, ordre, titre, contenu, devoir, lien), inscriptions(id, formation_id, user_id, nom, certificat, certifie_le, devoirs(module_id, reponse, statut, retour))").order("cree_le", { ascending: false });
  return demander<Formation[]>(orga ? q.eq("organisation_id", orga) : q);
}
export const creerFormation = (c: object, orga: string, f: { id: string; titre: string; resume: string; formateur: string | null; debut: string | null }) => demander<void>(table(c, "formations").insert({ ...f, organisation_id: orga }));
export const ouvrirFormation = (c: object, id: string, ouverte: boolean) => demander<void>(table(c, "formations").update({ ouverte }).eq("id", id));
export const ajouterModule = (c: object, m: Omit<ModuleFormation, "lien"> & { formation_id: string; lien: string | null }) => demander<void>(table(c, "modules_formation").insert(m));
export const sInscrire = (c: object, formation: string, nom: string) => demander<void>(table(c, "inscriptions").insert({ formation_id: formation, nom }));
export const rendreDevoir = (c: object, module: string, reponse: string | null) => appel<void>(c, "rendre_devoir", { p_module: module, p_reponse: reponse });
export const corrigerDevoir = (c: object, inscription: string, module: string, valide: boolean, retour: string | null) => appel<void>(c, "corriger_devoir", { p_inscription: inscription, p_module: module, p_valide: valide, p_retour: retour });
export const certifier = (c: object, inscription: string) => appel<string>(c, "certifier", { p_inscription: inscription });

// ---------- Relevés de prix ----------
export interface MissionPrix {
  id: string;
  marche_id: string;
  produit_id: string;
  unite: string;
  jour: string;
  statut: "ouverte" | "prise" | "faite" | "annulee";
  pris_par: string | null;
}
export async function lireReleves(c: object) {
  const [missions, marches] = await Promise.all([
    demander<MissionPrix[]>(table(c, "missions_prix").select("id, marche_id, produit_id, unite, jour, statut, pris_par").order("jour").limit(200)),
    demander<{ id: string; nom: string }[]>(schema(c, "prix").from("marches").select("id, nom").order("nom")),
  ]);
  const ids = [...new Set(missions.map((m) => m.produit_id))];
  const produits = ids.length === 0 ? [] : await demander<{ id: string; nom: string }[]>(schema(c, "ref").from("produits").select("id, nom").in("id", ids));
  return { missions, marches: new Map(marches.map((m) => [m.id, m.nom])), produits: new Map(produits.map((p) => [p.id, p.nom])) };
}
export const prendreReleve = (c: object, id: string) => appel<void>(c, "prendre_releve", { p_mission: id });
export const rendreReleve = (c: object, id: string, prix: number) => appel<void>(c, "rendre_releve", { p_mission: id, p_prix: prix });
export const demanderReleve = (c: object, m: { id: string; marche_id: string; produit_id: string; unite: string; jour: string }) => demander<void>(table(c, "missions_prix").insert(m));

// ---------- Experts ----------
export interface MissionExpert {
  id: string;
  entreprise_id: string;
  entreprise: string;
  ville: string | null;
  objet: string;
  type_expertise: string;
  message: string | null;
  statut: "envoyee" | "acceptee" | "en_cours" | "repondue" | "cloturee";
  reponse: string | null;
  visite_le: string | null;
  honoraires: number | null;
  honoraires_recus_le: string | null;
  note: number | null;
  envoyee_le: string | null;
  pieces: { nature: string; libelle: string | null }[];
}
export interface Installation {
  id: string;
  entreprise_id: string;
  demande_id: string;
  appareil: string;
  reference: string | null;
  pose_le: string;
  entretien_le: string | null;
  etat: "relie" | "muet" | "a_reparer" | "retire";
}
export async function lireExpert(c: object, user: string) {
  const [profil, missions, installations] = await Promise.all([
    demander<{ nom: string; specialites: string[]; ville: string | null; presentation: string | null; disponible: boolean; suspendu_le: string | null } | null>(schema(c, "conseil").from("experts").select("nom, specialites, ville, presentation, disponible, suspendu_le").eq("user_id", user).maybeSingle()),
    demander<MissionExpert[]>(schema(c, "conseil").rpc("mes_missions")),
    demander<Installation[]>(schema(c, "conseil").from("installations").select("id, entreprise_id, demande_id, appareil, reference, pose_le, entretien_le, etat").eq("expert_id", user).order("entretien_le")),
  ]);
  return { profil, missions, installations };
}
export const changerMissionExpert = (c: object, id: string, champs: Partial<Pick<MissionExpert, "statut" | "reponse" | "visite_le" | "honoraires" | "honoraires_recus_le">>) => demander<void>(schema(c, "conseil").from("demandes").update(champs).eq("id", id));
export const poserInstallation = (c: object, i: { id: string; entreprise_id: string; demande_id: string; appareil: string; reference: string | null; entretien_le: string | null }) => demander<void>(schema(c, "conseil").from("installations").insert(i));
export const changerInstallation = (c: object, id: string, champs: Partial<Pick<Installation, "etat" | "entretien_le">>) => demander<void>(schema(c, "conseil").from("installations").update(champs).eq("id", id));
/** Ce que l'entreprise lit de la suite d'une demande : la visite, les honoraires, et l'avis qu'elle donne. */
export interface SuiteExpert {
  id: string;
  visite_le: string | null;
  honoraires: number | null;
  note: number | null;
}
export const lireSuitesExpert = (c: object, ent: string) => demander<SuiteExpert[]>(schema(c, "conseil").from("demandes").select("id, visite_le, honoraires, note").eq("entreprise_id", ent));
export const noterExpert = (c: object, id: string, note: number) => demander<void>(schema(c, "conseil").from("demandes").update({ note }).eq("id", id));
export const changerExpert = (c: object, user: string, disponible: boolean) => demander<void>(schema(c, "conseil").from("experts").update({ disponible }).eq("user_id", user));
export const lireExperts = (c: object) => demander<{ user_id: string; nom: string; specialites: string[]; ville: string | null; disponible: boolean }[]>(schema(c, "conseil").from("experts").select("user_id, nom, specialites, ville, disponible").is("suspendu_le", null).order("nom"));
export const affecterExpert = (c: object, demande: string, expert: string) => demander<void>(schema(c, "conseil").rpc("affecter", { p_demande: demande, p_expert: expert }));

// ---------- Listes d'achat ----------
export interface ListeAchat {
  id: string;
  nom: string;
  lignes: { produit_id: string; produit: string; quantite: number; unite: string }[];
  tous_les_jours: number | null;
  prochaine_le: string | null;
}
export const lireListes = (c: object, ent: string) => demander<ListeAchat[]>(schema(c, "marche").from("listes_achat").select("id, nom, lignes, tous_les_jours, prochaine_le").eq("entreprise_id", ent).order("nom"));
export const enregistrerListe = (c: object, ent: string, l: ListeAchat) => demander<void>(schema(c, "marche").from("listes_achat").upsert({ ...l, entreprise_id: ent }));
export const supprimerListe = (c: object, id: string) => demander<void>(schema(c, "marche").from("listes_achat").delete().eq("id", id));

/** Le producteur mange sa récolte : le stock baisse, sans argent. */
export const consommer = (c: object, x: { id: string; entrepriseId: string; lotId: string; quantite: number; unite: string }) =>
  demander<void>(schema(c, "ops").rpc("consommer", { p_id: x.id, p_entreprise: x.entrepriseId, p_lot: x.lotId, p_quantite: x.quantite, p_unite: x.unite }));
