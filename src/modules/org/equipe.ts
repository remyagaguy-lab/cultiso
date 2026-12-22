/**
 * L'équipe d'une entreprise de la base (schéma `org`) : postes tenus, invitations, et les gestes sur elles.
 * Toujours avec le client de l'utilisateur : ce sont les fonctions de la base qui disent qui peut quoi.
 * Rien n'est envoyé : une invitation rend un lien, que l'entrepreneur transmet lui-même.
 */
import { schema } from "@/core/schema-core";
import type { Attribution, Delegation, PosteId, StatutTravail } from "@/lib/demo/types";

export type PosteBase = "gerant" | "responsable_activite" | "operateur" | "commercial_achats" | "stock_materiel" | "administration" | "observateur";

export const POSTE_ECRAN: Record<PosteBase, PosteId> = {
  gerant: "gerant",
  responsable_activite: "responsable_activite",
  operateur: "operateur",
  commercial_achats: "commercial",
  stock_materiel: "stock",
  administration: "administration",
  observateur: "observateur",
};

/** Un membre ajouté sans poste (avant les invitations) garde l'accès que son rôle lui donne. */
const POSTE_DU_ROLE: Record<string, PosteId | undefined> = {
  proprietaire: "dirigeant",
  gerant: "gerant",
  chef_equipe: "responsable_activite",
  ouvrier: "operateur",
  comptable: "administration",
  observateur: "observateur",
};

export interface LigneMembreEquipe {
  user_id: string;
  role: string;
  statut_travail: string | null;
  delegations: string[] | null;
}

export interface LignePoste {
  id: string;
  poste: PosteBase;
  titulaire_id: string;
  activite_ids: string[];
  delegations: string[];
}

export function attributionsDepuisBase(
  membres: LigneMembreEquipe[],
  postes: LignePoste[],
  acces: { user_id: string; activite_id: string }[],
  nom: (utilisateurId: string) => string,
): Attribution[] {
  const statutDe = (id: string) => (membres.find((m) => m.user_id === id)?.statut_travail ?? "salarie") as StatutTravail;
  const tenus: Attribution[] = postes.map((p) => ({
    id: p.id,
    poste: POSTE_ECRAN[p.poste],
    membreId: p.titulaire_id,
    nom: nom(p.titulaire_id),
    activites: p.poste === "gerant" || p.poste === "administration" ? "toutes" : p.activite_ids,
    statut: "actif",
    statutTravail: statutDe(p.titulaire_id),
    delegations: p.delegations as Delegation[],
  }));
  const sansPoste: Attribution[] = membres.flatMap((m) => {
    const poste = POSTE_DU_ROLE[m.role];
    if (!poste || (m.role !== "proprietaire" && postes.some((p) => p.titulaire_id === m.user_id))) return [];
    const tout = poste === "dirigeant" || poste === "gerant" || poste === "administration";
    return [
      {
        id: `membre-${m.user_id}`,
        poste,
        membreId: m.user_id,
        nom: nom(m.user_id),
        activites: tout ? ("toutes" as const) : acces.filter((a) => a.user_id === m.user_id).map((a) => a.activite_id),
        statut: "actif" as const,
        statutTravail: statutDe(m.user_id),
        delegations: (m.delegations ?? []) as Delegation[],
      },
    ];
  });
  return [...sansPoste, ...tenus];
}

export interface InvitationEnAttente {
  id: string;
  poste: PosteBase;
  contact: string;
  activites: string[];
  lienValide: boolean;
}

export interface SuiviEquipe {
  invitations: InvitationEnAttente[];
  /** Contact d'une personne venue par invitation, pour la nommer. */
  contacts: Record<string, string>;
  gerantInviteOperateurs: boolean;
}

interface LigneInvitation {
  id: string;
  poste: PosteBase;
  email: string | null;
  telephone: string | null;
  activite_ids: string[];
  compte_id: string | null;
  etat: string;
  jeton_expire_le: string | null;
}

export async function lireEquipe(client: object, entrepriseId: string, maintenant = new Date()): Promise<SuiviEquipe> {
  const org = schema(client, "org");
  const [invitations, entreprise] = await Promise.all([
    org
      .from("invitations")
      .select("id, poste, email, telephone, activite_ids, compte_id, etat, jeton_expire_le")
      .eq("entreprise_id", entrepriseId)
      .in("etat", ["en_attente", "acceptee"])
      .order("created_at"),
    org.from("entreprises").select("gerant_invite_operateurs").eq("id", entrepriseId).single(),
  ]);
  const erreur = invitations.error ?? entreprise.error;
  if (erreur) throw new Error(erreur.message);
  const lignes = (invitations.data ?? []) as LigneInvitation[];
  const contact = (l: LigneInvitation) => l.email ?? l.telephone ?? "";
  return {
    invitations: lignes
      .filter((l) => l.etat === "en_attente")
      .map((l) => ({
        id: l.id,
        poste: l.poste,
        contact: contact(l),
        activites: l.activite_ids,
        lienValide: l.jeton_expire_le !== null && new Date(l.jeton_expire_le) > maintenant,
      })),
    contacts: Object.fromEntries(lignes.filter((l) => l.etat === "acceptee" && l.compte_id).map((l) => [l.compte_id as string, contact(l)])),
    gerantInviteOperateurs: Boolean((entreprise.data as { gerant_invite_operateurs: boolean }).gerant_invite_operateurs),
  };
}

/** Les refus de la base sont rédigés pour être lus ; le reste devient un message neutre. */
function refus(erreur: { code?: string; message: string }): Error {
  const lisible = ["42501", "23514", "23505", "23503", "P0002", "no_data_found"].includes(erreur.code ?? "");
  return new Error(lisible ? erreur.message : "L'action n'a pas abouti. Réessaie dans un instant.");
}

async function appeler<T>(client: object, fonction: string, parametres: Record<string, unknown>): Promise<T> {
  const { data, error } = await schema(client, "org").rpc(fonction, parametres);
  if (error) throw refus(error);
  return data as T;
}

export async function inviter(
  client: object,
  d: { entrepriseId: string; poste: PosteBase; contact: string; activites: string[]; statutTravail: StatutTravail },
): Promise<string> {
  const contact = d.contact.trim();
  const courriel = contact.includes("@");
  const lignes = await appeler<{ jeton: string }[]>(client, "inviter", {
    p_entreprise: d.entrepriseId,
    p_poste: d.poste,
    p_email: courriel ? contact : null,
    p_telephone: courriel ? null : contact,
    p_activites: d.activites,
    p_statut_travail: d.statutTravail,
  });
  return lignes[0].jeton;
}

export const renvoyerInvitation = (client: object, id: string) => appeler<string>(client, "renvoyer_invitation", { p_invitation: id });
export const annulerInvitation = (client: object, id: string) => appeler<void>(client, "annuler_invitation", { p_invitation: id });
export const desactiverPoste = (client: object, id: string) => appeler<number>(client, "desactiver_poste", { p_poste_actif: id });

export async function reglerGerantInvite(client: object, entrepriseId: string, oui: boolean): Promise<void> {
  const { error } = await schema(client, "org").from("entreprises").update({ gerant_invite_operateurs: oui }).eq("id", entrepriseId);
  if (error) throw refus(error);
}

export interface InvitationVue {
  entreprise: string;
  poste: PosteBase;
  activites: string[];
  lienValide: boolean;
}

export async function voirInvitation(client: object, jeton: string): Promise<InvitationVue> {
  const lignes = await appeler<{ entreprise_nom: string; poste: PosteBase; activites: string[]; lien_valide: boolean }[]>(client, "voir_invitation", { p_jeton: jeton });
  const l = lignes[0];
  return { entreprise: l.entreprise_nom, poste: l.poste, activites: l.activites, lienValide: l.lien_valide };
}

export const accepterInvitation = (client: object, jeton: string) => appeler<string>(client, "accepter_invitation", { p_jeton: jeton });
export const refuserInvitation = (client: object, jeton: string) => appeler<void>(client, "refuser_invitation", { p_jeton: jeton });
