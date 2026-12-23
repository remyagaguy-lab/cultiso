import type { ProduitCatalogue } from "@/contenu/catalogue";

/** Un relevé, réduit à ce qui sert au calcul. */
export interface Releve { nom: string; unite: string; ville: string | null; prix: number; date: string }
export interface PrixVille { ville: string; prix: number; date: string; avant?: { prix: number; date: string } }
export interface Cours {
  unite: string;
  /** Date du dernier relevé, toutes villes confondues. */
  date: string;
  /** Prix du milieu : la moitié des villes est au-dessus, l'autre au-dessous. */
  milieu: number; min: number; max: number;
  /** Dernier prix de chaque ville relevée dans les 60 jours avant `date`, du plus haut au plus bas. */
  villes: PrixVille[];
  /** Variation médiane, ville par ville, entre les deux derniers relevés. Absente si aucune ville n'a deux relevés. */
  tendance?: { pct: number; villes: number };
  /** Prix du milieu, mois par mois. */
  histoire: { mois: string; prix: number }[];
  nombre: number;
}

const JOUR = 86_400_000;
const jours = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / JOUR;
export function milieu(valeurs: number[]): number {
  const t = [...valeurs].sort((a, b) => a - b);
  const m = t.length >> 1;
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}
const grouper = <T,>(liste: T[], cle: (x: T) => string) => {
  const g = new Map<string, T[]>();
  for (const x of liste) { const k = cle(x); const l = g.get(k); if (l) l.push(x); else g.set(k, [x]); }
  return g;
};

/** Les relevés d'un même jour et d'une même ville (deux qualités, deux sources) sont ramenés à leur milieu avant toute comparaison. */
export function calculerCours(releves: Releve[], unite: string): Cours | null {
  const bons = releves.filter((r) => r.unite === unite && r.prix > 0);
  if (!bons.length) return null;
  const date = bons.reduce((d, r) => (r.date > d ? r.date : d), bons[0].date);
  const villes: PrixVille[] = [];
  for (const [ville, rs] of grouper(bons.filter((r) => r.ville), (r) => r.ville as string)) {
    const parJour = [...grouper(rs, (r) => r.date)].map(([d, l]) => ({ date: d, prix: milieu(l.map((x) => x.prix)) })).sort((a, b) => (a.date < b.date ? 1 : -1));
    const [der, avant] = parJour;
    if (jours(date, der.date) <= 60) villes.push({ ville, ...der, ...(avant && jours(der.date, avant.date) <= 120 ? { avant } : {}) });
  }
  villes.sort((a, b) => b.prix - a.prix || a.ville.localeCompare(b.ville, "fr"));
  const recents = villes.length ? villes.map((v) => v.prix) : bons.filter((r) => jours(date, r.date) <= 60).map((r) => r.prix);
  const ecarts = villes.flatMap((v) => (v.avant ? [((v.prix - v.avant.prix) / v.avant.prix) * 100] : []));
  return {
    unite, date, milieu: milieu(recents), min: Math.min(...recents), max: Math.max(...recents), villes,
    ...(ecarts.length ? { tendance: { pct: milieu(ecarts), villes: ecarts.length } } : {}),
    histoire: [...grouper(bons, (r) => r.date.slice(0, 7))].map(([mois, l]) => ({ mois, prix: milieu(l.map((r) => r.prix)) })).sort((a, b) => (a.mois < b.mois ? -1 : 1)),
    nombre: bons.length,
  };
}

export interface LigneCours { slug: string; nom: string; rayon: string; image: string; dessin: boolean; annonce?: boolean; cours: Cours }
export function coursDuProduit(p: ProduitCatalogue, releves: Releve[]): Cours | null {
  return calculerCours(releves.filter((r) => p.noms.includes(r.nom)), p.unite);
}

/** Ce que les relevés disent d'une ville : chaque produit et son écart avec le prix du milieu ailleurs. */
export function coursDeLaVille(lignes: LigneCours[], ville: string) {
  return lignes.flatMap((l) => {
    const v = l.cours.villes.find((x) => x.ville === ville);
    if (!v) return [];
    const autres = l.cours.villes.filter((x) => x.ville !== ville).map((x) => x.prix);
    return [{ ligne: l, ville: v, ecart: autres.length ? ((v.prix - milieu(autres)) / milieu(autres)) * 100 : null }];
  });
}
