/**
 * Les partages au financeur (rôle Observateur, Phase 2, socle commun).
 * L'entrepreneur seul ouvre, modifie ou retire un partage ; le financeur lit et chaque
 * lecture est journalisée par `partage.noter_consultation` (migration socle_commun).
 */
import { schema } from "@/core/schema-core";

export const PORTEES_PARTAGE = ["plan_reference", "plan_reel", "avancement", "echeances", "alertes", "export_dossier"] as const;
export type PorteePartage = (typeof PORTEES_PARTAGE)[number];

export const LIBELLE_PORTEE: Record<PorteePartage, string> = {
  plan_reference: "Le plan présenté (référence figée)",
  plan_reel: "Le plan contre le réel",
  avancement: "L'avancement des filières et des cycles",
  echeances: "Les échéances et les remboursements",
  alertes: "Les alertes",
  export_dossier: "L'export du dossier",
};

export interface AutorisationPartage {
  id: string;
  entrepriseId: string;
  beneficiaireId: string;
  activiteId: string | null;
  portees: PorteePartage[];
  debut: string;
  fin: string | null;
  retireLe: string | null;
}

interface LigneAutorisation {
  id: string;
  entreprise_id: string;
  beneficiaire_id: string;
  activite_id: string | null;
  portees: PorteePartage[];
  debut: string;
  fin: string | null;
  retire_le: string | null;
}

/** Invite un financeur qui a déjà un compte Cultiso ; renvoie le jeton à transmettre (lien /invitation/[jeton]). */
export async function inviterObservateur(
  client: object,
  p: { entrepriseId: string; email: string; portees: readonly PorteePartage[]; activiteId?: string | null },
): Promise<{ invitationId: string; jeton: string }> {
  const { data, error } = await schema(client, "partage").rpc("inviter_observateur", {
    p_entreprise: p.entrepriseId,
    p_email: p.email.trim(),
    p_portees: [...p.portees],
    p_activite: p.activiteId ?? null,
  });
  if (error) throw new Error(error.message);
  const ligne = ((data ?? []) as { invitation_id: string; jeton: string }[])[0];
  if (!ligne) throw new Error("L'invitation du financeur n'a pas été créée.");
  return { invitationId: ligne.invitation_id, jeton: ligne.jeton };
}

/** Les partages ouverts par l'entreprise (le propriétaire seul les voit tous). */
export async function listerAutorisations(client: object, entrepriseId: string): Promise<AutorisationPartage[]> {
  const { data, error } = await schema(client, "partage")
    .from("autorisations")
    .select("id, entreprise_id, beneficiaire_id, activite_id, portees, debut, fin, retire_le")
    .eq("entreprise_id", entrepriseId)
    .order("cree_le", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as LigneAutorisation[]).map((l) => ({
    id: l.id,
    entrepriseId: l.entreprise_id,
    beneficiaireId: l.beneficiaire_id,
    activiteId: l.activite_id,
    portees: l.portees,
    debut: l.debut,
    fin: l.fin,
    retireLe: l.retire_le,
  }));
}

/** Change les portées d'un partage actif (propriétaire seul). */
export async function modifierPortees(
  client: object,
  p: { entrepriseId: string; beneficiaireId: string; portees: readonly PorteePartage[]; activiteId?: string | null },
): Promise<string> {
  const { data, error } = await schema(client, "partage").rpc("autoriser", {
    p_entreprise: p.entrepriseId,
    p_beneficiaire: p.beneficiaireId,
    p_portees: [...p.portees],
    p_activite: p.activiteId ?? null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Retire un partage : le droit tombe immédiatement, le journal reste. */
export async function retirerPartage(client: object, autorisationId: string): Promise<void> {
  const { error } = await schema(client, "partage").rpc("retirer", { p_autorisation: autorisationId });
  if (error) throw new Error(error.message);
}

/** Appelé par le financeur quand il lit quelque chose de partagé : une ligne de journal par lecture. */
export async function noterConsultation(client: object, autorisationId: string, portee: PorteePartage): Promise<void> {
  const { error } = await schema(client, "partage").rpc("noter_consultation", { p_autorisation: autorisationId, p_portee: portee });
  if (error) throw new Error(error.message);
}
