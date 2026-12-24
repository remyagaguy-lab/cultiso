/** Les règles de la casquette « Moi », sans réseau : ce qu'on peut cuisiner, ce qui manque, l'attestation de travail. */

export interface Ingredient {
  code: string;
  nom: string;
  recherche: string | null;
  famille: string;
}
export interface Plat {
  code: string;
  nom: string;
  description: string;
  essentiels: string[];
  possibles: string[];
}
export interface Foyer {
  adultes: number;
  enfants: number;
  sans: string[];
  sans_piment: boolean;
  budget_semaine: number | null;
}
export const FOYER_VIDE: Foyer = { adultes: 1, enfants: 0, sans: [], sans_piment: false, budget_semaine: null };

/** Les interdits proposés : des aliments, jamais une raison (ni religion, ni maladie). */
export const INTERDITS: { value: string; label: string }[] = [
  { value: "porc", label: "Porc" },
  { value: "viande", label: "Bœuf et mouton" },
  { value: "volaille", label: "Volaille" },
  { value: "poisson", label: "Poisson" },
  { value: "oeuf", label: "Œufs" },
  { value: "lait", label: "Lait et fromage" },
  { value: "arachide", label: "Arachide" },
  { value: "soja", label: "Soja" },
];

export interface Proposition {
  plat: Plat;
  manque: string[];
  /** Ce qu'il vaut mieux laisser de côté pour ce foyer. */
  sansCeux: string[];
}

/** Les plats possibles, ceux qui demandent le moins d'achats d'abord. Un plat dont un ingrédient essentiel est interdit n'est pas proposé. */
export function platsPour(plats: readonly Plat[], ingredients: readonly Ingredient[], reserves: ReadonlySet<string>, foyer: Pick<Foyer, "sans" | "sans_piment">): Proposition[] {
  const famille = new Map(ingredients.map((i) => [i.code, i.famille]));
  const interdit = (code: string) => foyer.sans.includes(code) || foyer.sans.includes(famille.get(code) ?? "") || (foyer.sans_piment && code === "piment");
  return plats
    .filter((p) => !p.essentiels.some(interdit))
    .map((plat) => ({ plat, manque: plat.essentiels.filter((c) => !reserves.has(c)), sansCeux: plat.possibles.filter(interdit) }))
    .sort((a, b) => a.manque.length - b.manque.length || b.plat.essentiels.length - a.plat.essentiels.length || a.plat.nom.localeCompare(b.plat.nom, "fr"));
}

/** La liste de courses d'un menu : chaque ingrédient une fois, moins ce qu'il y a déjà à la maison. */
export function coursesPour(codes: readonly string[], plats: readonly Plat[], reserves: ReadonlySet<string>): string[] {
  const besoins = new Set(plats.filter((p) => codes.includes(p.code)).flatMap((p) => p.essentiels));
  return [...besoins].filter((c) => !reserves.has(c));
}

/** Les sept jours à partir d'aujourd'hui, en date locale. */
export function semaine(depuis: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

export interface MissionFaite {
  titre: string;
  employeur: string;
  ville: string;
  debut: string;
  fin: string;
  jours: number;
  montant_paye: number | null;
  recu_le: string | null;
}
const jourLong = (d: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** L'attestation ne dit que ce qui a été pointé et confirmé des deux côtés. */
export function attestation(nom: string, m: MissionFaite, le: string): string {
  return [
    "ATTESTATION DE TRAVAIL",
    "",
    `${nom} a travaillé pour ${m.employeur}, à ${m.ville}.`,
    `Mission : ${m.titre}, du ${jourLong(m.debut)} au ${jourLong(m.fin)}.`,
    m.jours > 0 ? `Présence pointée par l'employeur : ${m.jours.toLocaleString("fr-FR")} jour${m.jours > 1 ? "s" : ""}.` : "Mission payée à la tâche.",
    m.montant_paye !== null ? `Paie notée par l'employeur : ${m.montant_paye.toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA${m.recu_le ? `, confirmée reçue le ${jourLong(m.recu_le)}` : ", pas encore confirmée par le travailleur"}.` : "",
    "",
    `Document tiré de Cultiso le ${jourLong(le)}, à partir des informations notées par l'employeur et le travailleur.`,
  ]
    .filter((l, i, t) => l !== "" || t[i - 1] !== "")
    .join("\n");
}
