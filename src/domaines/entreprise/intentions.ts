/**
 * La configuration post-inscription (Phase 2, socle commun) : les dix intentions,
 * les modules personnels qu'elles allument et les étapes qu'elles demandent.
 *
 * Références : NAVIGATION-ET-INSCRIPTION-PAR-PROFIL.md §1, §2.1, §6 ;
 * ARCHITECTURE-ESPACES.md §4.2 bis. Fonctions pures : aucun appel réseau ici.
 */

export type CodeIntention = "I1" | "I2" | "I3" | "I4" | "I5" | "I6" | "I7" | "I8" | "I9" | "I10";

export type ModulePersonnel = "acheter" | "cuisine" | "foyer" | "formations" | "missions" | "releves_prix";

export interface Intention {
  code: CodeIntention;
  libelle: string;
  precision?: string;
  groupe: "pour_moi" | "pour_mon_activite" | "me_lancer" | "autres";
}

/** L'ordre est celui de l'écran : « Pour moi », « Pour mon activité », « Me lancer », puis liens discrets. */
export const INTENTIONS: readonly Intention[] = [
  { code: "I1", libelle: "Acheter pour moi et ma famille", groupe: "pour_moi" },
  { code: "I6", libelle: "Me former", groupe: "pour_moi" },
  { code: "I7", libelle: "Trouver du travail saisonnier", groupe: "pour_moi" },
  {
    code: "I2",
    libelle: "Gérer mon activité agricole",
    precision: "Cultiver, élever, pisciculture, transformer, commercer, vendre des intrants ou du matériel, rendre des services",
    groupe: "pour_mon_activite",
  },
  { code: "I3", libelle: "Vendre mes produits", groupe: "pour_mon_activite" },
  { code: "I4", libelle: "Acheter pour mon restaurant, hôtel, cantine ou commerce", groupe: "pour_mon_activite" },
  { code: "I8", libelle: "Livrer : je dirige une société de livraison", groupe: "pour_mon_activite" },
  { code: "I5", libelle: "Me lancer : préparer un projet ou trouver une idée", groupe: "me_lancer" },
  { code: "I9", libelle: "J'ai reçu une invitation", groupe: "autres" },
  { code: "I10", libelle: "Je représente une banque, un bailleur, un projet, ou je suis expert", groupe: "autres" },
] as const;

export const GROUPES_INTENTIONS: ReadonlyArray<{ cle: Intention["groupe"]; titre: string }> = [
  { cle: "pour_moi", titre: "Pour moi" },
  { cle: "pour_mon_activite", titre: "Pour mon activité" },
  { cle: "me_lancer", titre: "Me lancer" },
];

export const LIBELLE_MODULE: Record<ModulePersonnel, string> = {
  acheter: "Acheter",
  cuisine: "Cuisine",
  foyer: "Mon foyer",
  formations: "Formations",
  missions: "Travail saisonnier",
  releves_prix: "Relevés de prix",
};

/** Les modules de la casquette « Moi » que chaque intention allume (règles §4.2 et §2.1). */
export function modulesPourIntentions(intentions: readonly CodeIntention[]): ModulePersonnel[] {
  const modules = new Set<ModulePersonnel>();
  const a = new Set(intentions);
  if (a.has("I1")) {
    modules.add("acheter");
    modules.add("cuisine");
  }
  if (a.has("I6")) modules.add("formations");
  if (a.has("I7")) modules.add("missions");
  return [...modules];
}

/**
 * Ce que la configuration doit demander, dans l'ordre.
 * On crée d'abord le contexte d'activité le plus lourd, puis les modules personnels s'allument sans écran de plus.
 */
export type EtapeConfiguration =
  | "intentions"
  | "entreprise"
  | "filieres"
  | "details"
  | "sites"
  | "boutique"
  | "projet"
  | "pret";

export function planConfiguration(intentions: readonly CodeIntention[]): EtapeConfiguration[] {
  const a = new Set(intentions);
  const etapes: EtapeConfiguration[] = ["intentions"];
  if (a.has("I2")) {
    etapes.push("entreprise", "filieres", "details", "sites");
  } else if (a.has("I3")) {
    etapes.push("boutique");
  } else if (a.has("I5")) {
    etapes.push("projet");
  }
  etapes.push("pret");
  return etapes;
}

/** Une intention pour laquelle le parcours détaillé n'est pas encore ouvert (Phase 3). */
export function intentionEnAttente(code: CodeIntention): boolean {
  return code === "I4" || code === "I8" || code === "I9" || code === "I10";
}

/** Où continue une intention qui a son propre parcours, une fois sa rubrique ouverte. */
export const SUITES: Partial<Record<CodeIntention, readonly string[]>> = {
  I4: ["/moi/evoluer"],
  I8: ["/moi/evoluer"],
  I10: ["/moi/devenir"],
};

/** La première suite ouverte. Une activité déjà créée passe avant : on continue plus tard depuis « Faire plus ». */
export function suiteDesIntentions(intentions: readonly CodeIntention[], ouvert: (adresse: string) => boolean): string | null {
  if (contexteActiviteAConfigurer(intentions)) return null;
  return intentions.flatMap((i) => SUITES[i] ?? []).find(ouvert) ?? null;
}

/** Ce que la configuration crée comme contexte d'activité, s'il y en a un. */
export type ContexteActiviteAConfigurer = "entreprise" | "boutique" | "projet" | null;

export function contexteActiviteAConfigurer(intentions: readonly CodeIntention[]): ContexteActiviteAConfigurer {
  const a = new Set(intentions);
  if (a.has("I2")) return "entreprise";
  if (a.has("I3")) return "boutique";
  if (a.has("I5")) return "projet";
  return null;
}

/** Les types d'activité du schéma `exploitation.activites` (portée actuelle du socle). */
export const TYPES_ACTIVITE = ["vegetal", "animal", "halieutique", "transformation", "services", "negoce"] as const;
export type TypeActivite = (typeof TYPES_ACTIVITE)[number];

export const LIBELLE_TYPE_ACTIVITE: Record<TypeActivite, string> = {
  vegetal: "Cultures végétales",
  animal: "Élevage",
  halieutique: "Pisciculture",
  transformation: "Transformation",
  services: "Services agricoles",
  negoce: "Commerce et revente",
};

export type EtatFiliere = "en_cours" | "en_projet";

export const LIBELLE_ETAT_FILIERE: Record<EtatFiliere, string> = {
  en_cours: "En cours",
  en_projet: "En projet",
};

export const FORMES_ENTREPRISE: ReadonlyArray<{ valeur: string; libelle: string }> = [
  { valeur: "individuelle", libelle: "Entreprise individuelle" },
  { valeur: "familiale", libelle: "Exploitation familiale" },
  { valeur: "cooperative", libelle: "Coopérative" },
  { valeur: "societe", libelle: "Société" },
];

/** Ce que l'écran saisit comme filière avant écriture. */
export interface FiliereSaisie {
  type_activite: TypeActivite;
  libelle: string;
  etat: EtatFiliere;
  /** Taille du premier cycle, sans invention : laissée vide si la personne ne la donne pas. */
  taille?: { valeur: number; unite: string };
}

/** Unités proposées pour la taille d'un premier cycle (codes de `ref.unites`). */
export const UNITES_TAILLE: ReadonlyArray<{ valeur: string; libelle: string }> = [
  { valeur: "ha", libelle: "hectares" },
  { valeur: "tete", libelle: "têtes" },
  { valeur: "kg", libelle: "kilogrammes" },
  { valeur: "t", libelle: "tonnes" },
  { valeur: "l", libelle: "litres" },
  { valeur: "unite", libelle: "unités" },
  { valeur: "sac_50kg", libelle: "sacs de 50 kg" },
  { valeur: "jour_homme", libelle: "journées de travail" },
];

export const UNITE_PAR_DEFAUT: Record<TypeActivite, string> = {
  vegetal: "ha",
  animal: "tete",
  halieutique: "tete",
  transformation: "kg",
  services: "jour_homme",
  negoce: "unite",
};

/** La configuration telle qu'elle part vers la base. */
export interface ConfigurationActivite {
  intentionPrincipale: "I2" | "I3" | "I5";
  nom: string;
  region: string;
  ville: string;
  forme?: string;
  filieres: FiliereSaisie[];
  sites: string[];
}

/** Valide les écrans d'une activité avant d'écrire : messages lisibles, jamais de champs inventés. */
export function erreursConfigurationActivite(c: ConfigurationActivite): string[] {
  const erreurs: string[] = [];
  if (!c.nom.trim()) erreurs.push("Le nom de l'entreprise est obligatoire.");
  if (!c.region.trim()) erreurs.push("La région est obligatoire.");
  if (c.intentionPrincipale === "I2") {
    if (c.filieres.length === 0) erreurs.push("Choisis au moins une filière.");
    if (c.filieres.some((f) => !f.libelle.trim())) erreurs.push("Chaque filière a besoin d'un nom.");
    if (c.filieres.some((f) => f.etat === "en_cours") && c.sites.filter((s) => s.trim()).length === 0) {
      erreurs.push("Indique au moins un site pour une filière en cours.");
    }
  }
  return erreurs;
}
