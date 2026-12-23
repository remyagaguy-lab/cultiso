/**
 * Le profil personnel et la casquette « Moi » (schéma `compte`) : lecture et écriture
 * avec le client de l'utilisateur — la sécurité par ligne ne laisse chacun lire que le sien.
 * Références : migration 20261222130000_socle_commun.sql, ARCHITECTURE-ESPACES.md §4.
 */
import { schema } from "@/core/schema-core";
import type { CodeIntention, ModulePersonnel } from "./intentions";

export interface ProfilPersonnel {
  userId: string;
  nom: string | null;
  pays: string;
  region: string | null;
  ville: string | null;
  quartier: string | null;
  intentions: CodeIntention[];
  configurationLe: string | null;
  modules: ModulePersonnel[];
}

interface LigneProfil {
  user_id: string;
  nom: string | null;
  pays: string;
  region: string | null;
  ville: string | null;
  quartier: string | null;
  intentions: string[] | null;
  configuration_le: string | null;
}

export async function lireProfil(client: object, userId: string): Promise<ProfilPersonnel | null> {
  const compte = schema(client, "compte");
  const [profil, modules] = await Promise.all([
    compte.from("profils").select("user_id, nom, pays, region, ville, quartier, intentions, configuration_le").eq("user_id", userId).maybeSingle(),
    compte.from("modules_personnels").select("module").eq("user_id", userId),
  ]);
  const erreur = profil.error ?? modules.error;
  if (erreur) throw new Error(erreur.message);
  if (!profil.data) return null;
  const p = profil.data as LigneProfil;
  return {
    userId: p.user_id,
    nom: p.nom,
    pays: p.pays,
    region: p.region,
    ville: p.ville,
    quartier: p.quartier,
    intentions: (p.intentions ?? []) as CodeIntention[],
    configurationLe: p.configuration_le,
    modules: ((modules.data ?? []) as { module: ModulePersonnel }[]).map((m) => m.module),
  };
}

export interface MiseAJourProfil {
  nom?: string | null;
  pays?: string;
  region?: string | null;
  ville?: string | null;
  quartier?: string | null;
  intentions?: CodeIntention[];
  configurationLe?: string | null;
}

/** Crée ou met à jour le profil personnel. La date de configuration n'est posée que si on la donne. */
export async function enregistrerProfil(client: object, userId: string, p: MiseAJourProfil): Promise<void> {
  const ligne: Record<string, unknown> = { user_id: userId };
  if (p.nom !== undefined) ligne.nom = p.nom;
  if (p.pays !== undefined) ligne.pays = p.pays;
  if (p.region !== undefined) ligne.region = p.region;
  if (p.ville !== undefined) ligne.ville = p.ville;
  if (p.quartier !== undefined) ligne.quartier = p.quartier;
  if (p.intentions !== undefined) ligne.intentions = p.intentions;
  if (p.configurationLe !== undefined) ligne.configuration_le = p.configurationLe;
  const { error } = await schema(client, "compte").from("profils").upsert(ligne, { onConflict: "user_id" });
  if (error) throw new Error(`Profil personnel : ${error.message}`);
}

/** Allume les modules personnels demandés sans jamais éteindre ceux déjà allumés. */
export async function allumerModules(client: object, userId: string, modules: readonly ModulePersonnel[]): Promise<void> {
  if (modules.length === 0) return;
  const lignes = modules.map((module) => ({ user_id: userId, module }));
  const { error } = await schema(client, "compte").from("modules_personnels").upsert(lignes, {
    onConflict: "user_id,module",
    ignoreDuplicates: true,
  });
  if (error) throw new Error(`Modules personnels : ${error.message}`);
}

/** Termine la configuration : les intentions, les modules allumés et la date. */
export async function terminerConfiguration(
  client: object,
  userId: string,
  intentions: readonly CodeIntention[],
  modules: readonly ModulePersonnel[],
  aujourdhui: Date = new Date(),
): Promise<void> {
  await enregistrerProfil(client, userId, { intentions: [...intentions], configurationLe: aujourdhui.toISOString() });
  await allumerModules(client, userId, modules);
}
