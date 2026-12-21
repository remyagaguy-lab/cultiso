/**
 * Les contextes d'une personne (Phase 2, socle commun) : la casquette « Moi » et ses appartenances.
 *
 * Règles (CASQUETTES-ET-PASSAGES.md §3, NAVIGATION-ET-INSCRIPTION-PAR-PROFIL.md §2.1, §4) :
 *  - « Moi » existe toujours mais ne compte qu'à partir de son premier usage (un module allumé) ;
 *  - le sélecteur n'apparaît qu'à partir de deux contextes ;
 *  - l'ordre est : Moi, Mes entreprises, Mes postes, Partenaires, Cultiso ;
 *  - on rouvre le dernier contexte utilisé, jamais un autre de sa propre initiative.
 *
 * Fonctions pures : aucun appel réseau ici.
 */
import type { ModulePersonnel } from "./intentions";

export type FamilleOrganisation = "entreprise" | "partenaire" | "cultiso";

export type RoleOrganisation =
  | "proprietaire"
  | "gerant"
  | "chef_equipe"
  | "ouvrier"
  | "comptable"
  | "conseiller"
  | "observateur";

export interface Appartenance {
  entrepriseId: string;
  nom: string;
  famille: FamilleOrganisation;
  role: RoleOrganisation;
  ville?: string | null;
}

export type GenreContexte = "moi" | "entreprise";

export interface Contexte {
  id: string;
  genre: GenreContexte;
  nom: string;
  famille: FamilleOrganisation | null;
  role: RoleOrganisation | null;
  ville: string | null;
  modules: ModulePersonnel[];
}

export type SectionContexte = "moi" | "mes_entreprises" | "mes_postes" | "partenaires" | "cultiso";

/** Identifiant réservé de la casquette personnelle : jamais un identifiant d'entreprise (UUID). */
export const ID_CONTEXTE_MOI = "moi";

export const LIBELLE_SECTION: Record<SectionContexte, string> = {
  moi: "Moi",
  mes_entreprises: "Mes entreprises",
  mes_postes: "Mes postes",
  partenaires: "Partenaires",
  cultiso: "Cultiso",
};

export const ORDRE_SECTIONS: readonly SectionContexte[] = ["moi", "mes_entreprises", "mes_postes", "partenaires", "cultiso"];

export function sectionDuContexte(c: Contexte): SectionContexte {
  if (c.genre === "moi") return "moi";
  if (c.famille === "partenaire") return "partenaires";
  if (c.famille === "cultiso") return "cultiso";
  // Un propriétaire voit ses entreprises ; les autres postes sont des postes rejoints.
  return c.role === "proprietaire" ? "mes_entreprises" : "mes_postes";
}

/** Construit la liste des contextes visibles, dans l'ordre des sections. */
export function construireContextes(
  modulesMoi: readonly ModulePersonnel[],
  appartenances: readonly Appartenance[],
): Contexte[] {
  const liste: Contexte[] = [];
  // « Moi » n'apparaît qu'à partir de son premier usage : ici, un module personnel allumé.
  if (modulesMoi.length > 0) {
    liste.push({
      id: ID_CONTEXTE_MOI,
      genre: "moi",
      nom: "Moi",
      famille: null,
      role: null,
      ville: null,
      modules: [...modulesMoi],
    });
  }
  for (const a of appartenances) {
    liste.push({
      id: a.entrepriseId,
      genre: "entreprise",
      nom: a.nom,
      famille: a.famille,
      role: a.role,
      ville: a.ville ?? null,
      modules: [],
    });
  }
  const rang = (c: Contexte) => ORDRE_SECTIONS.indexOf(sectionDuContexte(c));
  return liste
    .map((c, i) => ({ c, i }))
    .sort((x, y) => rang(x.c) - rang(y.c) || x.i - y.i)
    .map(({ c }) => c);
}

/** Le sélecteur de contexte n'apparaît qu'à partir de deux contextes (règle la plus importante de fluidité). */
export function selecteurVisible(contextes: readonly Contexte[]): boolean {
  return contextes.length >= 2;
}

/**
 * Le contexte à ouvrir au démarrage : celui qui était sauvegardé s'il existe encore ;
 * sinon le premier contexte d'activité (une entreprise avant Moi : la règle « le plus lourd d'abord »).
 */
export function resoudreContexteActif(contextes: readonly Contexte[], idSauvegarde: string | null | undefined): Contexte | null {
  if (contextes.length === 0) return null;
  const sauvegarde = contextes.find((c) => c.id === idSauvegarde);
  if (sauvegarde) return sauvegarde;
  return contextes.find((c) => c.genre === "entreprise") ?? contextes[0];
}
