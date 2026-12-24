/** Les règles des partenaires, sans réseau : les échéances d'un prêt, l'avancement d'un indicateur, le rapport en CSV. */

export const PORTEES = [
  { value: "production", label: "Mes cultures et élevages en cours" },
  { value: "recoltes", label: "Mes quantités récoltées" },
  { value: "ventes", label: "Le total de mes ventes" },
  { value: "finances", label: "Mes entrées et sorties d'argent" },
  { value: "retards", label: "Mes tâches en retard" },
] as const;
export type Portee = (typeof PORTEES)[number]["value"];
export const libellePortee = (p: string) => PORTEES.find((x) => x.value === p)?.label ?? p;

export interface Echeance {
  date: string;
  montant: number;
}

const jourISO = (d: Date) => d.toISOString().slice(0, 10);

/** Ajoute des mois sans déborder : le 31 janvier plus un mois donne le dernier jour de février. */
export function plusMois(date: string, mois: number): string {
  const [a, m, j] = date.split("-").map(Number);
  const dernier = new Date(Date.UTC(a, m - 1 + mois + 1, 0)).getUTCDate();
  return jourISO(new Date(Date.UTC(a, m - 1 + mois, Math.min(j, dernier))));
}

/** Partage un montant en échéances entières dont la somme est exactement le montant. Le reste va sur la dernière. */
export function echeancier(total: number, premiere: string, nombre: number, tousLesMois: number): Echeance[] {
  const montant = Math.round(total);
  if (!(montant > 0) || !Number.isInteger(nombre) || nombre < 1 || nombre > montant || !(tousLesMois >= 1)) return [];
  const part = Math.floor(montant / nombre);
  return Array.from({ length: nombre }, (_, i) => ({ date: plusMois(premiere, i * tousLesMois), montant: i === nombre - 1 ? montant - part * (nombre - 1) : part }));
}

/** Une échéance qui tombe avant la récolte met la ferme en difficulté : on le signale, la banque décide. */
export function avantRecolte(echeances: readonly Echeance[], finsPrevues: readonly (string | null)[]): Echeance[] {
  const fins = finsPrevues.filter((f): f is string => f !== null).sort();
  return fins.length === 0 ? [] : echeances.filter((e) => e.date < fins[0]);
}

export const avancement = (valeur: number | null, cible: number | null) => (valeur === null || !cible ? null : Math.min(100, Math.round((valeur / cible) * 100)));

/** Un CSV qu'Excel ouvre en français : point-virgule, guillemets doublés, et aucune cellule lue comme une formule. */
export function enCsv(lignes: readonly (readonly (string | number | null)[])[]): string {
  const cellule = (v: string | number | null) => {
    if (v === null) return "";
    if (typeof v === "number") return String(v).replace(".", ",");
    const sur = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[";\n\r]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur;
  };
  return `\ufeff${lignes.map((l) => l.map(cellule).join(";")).join("\r\n")}`;
}
