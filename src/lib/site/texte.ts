/**
 * Le texte des articles : un Markdown réduit, lu en blocs. Aucun HTML n'est accepté, donc rien d'actif ne peut entrer.
 * L'éditeur visuel de l'administration écrit ce format (src/lib/site/document.ts) ; personne n'a besoin de le connaître.
 * Titres (## et ###), listes et sous-listes, tableaux, citations, images, encadrés (:::retenir, :::exemple, :::attention),
 * graphiques (:::graphique), galeries (:::galerie), boutons (:::bouton), vidéos (:::video), textes à déplier (:::deplier).
 * Une barre oblique inverse devant un signe le rend ordinaire ; en fin de ligne, elle passe à la ligne.
 */
import { versSlug } from "./types";

export type Morceau =
  | { t: "texte"; v: string } | { t: "saut" }
  | { t: "gras" | "italique" | "surligne"; v: Morceau[] }
  | { t: "lien"; v: Morceau[]; href: string };
export type Encadre = "retenir" | "exemple" | "attention";
export interface Point { v: Morceau[]; sous: Liste | null }
export interface Liste { t: "liste"; ordonnee: boolean; items: Point[] }
export interface ImageTexte { src: string; alt: string; legende: string }
export type Bloc =
  | { t: "titre"; niveau: 2 | 3; id: string; v: Morceau[]; texte: string }
  | { t: "para"; v: Morceau[] }
  | Liste
  | { t: "citation"; v: Morceau[] }
  | { t: "encadre"; sorte: Encadre; blocs: Bloc[] }
  | { t: "deplier"; titre: string; blocs: Bloc[] }
  | { t: "tableau"; tete: Morceau[][]; lignes: Morceau[][][] }
  | { t: "graphique"; titre: string; unite: string; barres: { label: string; valeur: number }[] }
  | ({ t: "image" } & ImageTexte)
  | { t: "galerie"; images: ImageTexte[] }
  | { t: "bouton"; label: string; href: string }
  | { t: "video"; id: string }
  | { t: "trait" };

/** Adresses permises : page du site, ancre, site sécurisé. Tout le reste (javascript:, data:…) est refusé. */
export const lienSur = (href: string): string | null => (/^(\/(?!\/)|#|https:\/\/)/.test(href.trim()) ? href.trim() : null);
export const imageSure = (src: string): string | null => (/^(\/(?!\/)|https:\/\/)/.test(src.trim()) ? src.trim() : null);

/** Identifiant d'une vidéo YouTube, ou rien : aucune autre provenance n'est acceptée. */
export const idVideo = (adresse: string): string | null => /^https:\/\/(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/]|$)/.exec(adresse.trim())?.[1] ?? null;

/* Les signes protégés prennent une place réservée pendant la lecture, puis reviennent à la fin. */
const SAUT = String.fromCharCode(0xe000 + 10);
const proteger = (s: string) => s.replace(/\\([\\*[\]()=|#>:;!~\-.\n])/g, (_m, c: string) => String.fromCharCode(0xe000 + c.charCodeAt(0)));
const rendre = (s: string) => s.replace(/[\ue000-\ue0ff]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xe000));
const enTexte = (s: string): Morceau[] => s.split(SAUT).flatMap((v, i): Morceau[] => [...(i ? [{ t: "saut" } as const] : []), ...(v ? [{ t: "texte", v: rendre(v) } as const] : [])]);

export function lireMorceaux(brut: string): Morceau[] {
  const source = proteger(brut);
  const sortie: Morceau[] = [];
  const motif = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*((?:[^*]|\*(?!\*))+?\*?)\*\*(?!\*)|\*([^*\s](?:[^*]*[^*\s])?)\*|==(.+?)==/g;
  let dernier = 0;
  for (const m of source.matchAll(motif)) {
    if (m.index > dernier) sortie.push(...enTexte(source.slice(dernier, m.index)));
    if (m[1] !== undefined) {
      const href = lienSur(rendre(m[2]));
      if (href) sortie.push({ t: "lien", href, v: lireMorceaux(m[1]) });
      else sortie.push(...lireMorceaux(m[1]));
    } else if (m[3] !== undefined) sortie.push({ t: "gras", v: lireMorceaux(m[3]) });
    else if (m[4] !== undefined) sortie.push({ t: "italique", v: lireMorceaux(m[4]) });
    else sortie.push({ t: "surligne", v: lireMorceaux(m[5]) });
    dernier = m.index + m[0].length;
  }
  if (dernier < source.length) sortie.push(...enTexte(source.slice(dernier)));
  return sortie;
}

export const texteNu = (v: Morceau[]): string => v.map((m) => (m.t === "texte" ? m.v : m.t === "saut" ? " " : texteNu(m.v))).join("");

/** Une liste et ses sous-listes : deux espaces de retrait par niveau. */
const PUCE = /^( *)([-*]|\d+[.)]) (.*)$/;
function lireListe(lignes: string[]): Liste[] {
  const listes: Liste[] = [];
  let i = 0;
  while (i < lignes.length) {
    const [, retrait, signe, texte] = PUCE.exec(lignes[i]) ?? ["", "", "-", lignes[i]];
    const ordonnee = /\d/.test(signe);
    const dessous: string[] = [];
    i++;
    while (i < lignes.length && (PUCE.exec(lignes[i])?.[1].length ?? 0) > retrait.length) dessous.push(lignes[i++]);
    const point: Point = { v: lireMorceaux(texte.trim()), sous: dessous.length ? lireListe(dessous)[0] : null };
    const courante = listes.at(-1);
    if (courante && courante.ordonnee === ordonnee) courante.items.push(point);
    else listes.push({ t: "liste", ordonnee, items: [point] });
  }
  return listes;
}

const cellules = (ligne: string) => ligne.trim().replace(/^\||\|$/g, "").split("|").map((c) => lireMorceaux(c.trim()));
const DEBUT = /^(#{2,3} |[-*] |\d+[.)] |> |\||:::|!\[|-{3,}\s*$)/;
const IMAGE = /^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\s*$/;
const lireImage = (l: string): ImageTexte | null => {
  const m = IMAGE.exec(l.trim());
  const src = m ? imageSure(rendre(m[2])) : null;
  return m && src ? { src, alt: rendre(m[1]), legende: rendre(m[3] ?? "") } : null;
};

export function lireBlocs(source: string): Bloc[] {
  const vus = new Map<string, number>();
  const ancre = (texte: string) => {
    const base = versSlug(texte) || "section";
    const n = (vus.get(base) ?? 0) + 1;
    vus.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };

  const lire = (lignes: string[]): Bloc[] => {
    const blocs: Bloc[] = [];
    let i = 0;
    const tantQue = (test: RegExp) => {
      const prises: string[] = [];
      while (i < lignes.length && test.test(lignes[i])) prises.push(lignes[i++]);
      return prises;
    };
    while (i < lignes.length) {
      const l = lignes[i];
      if (!l.trim()) { i++; continue; }

      const titre = /^(#{2,3}) (.+)$/.exec(l);
      if (titre) {
        const v = lireMorceaux(titre[2].trim());
        const texte = texteNu(v);
        blocs.push({ t: "titre", niveau: titre[1].length === 2 ? 2 : 3, id: ancre(texte), v, texte });
        i++; continue;
      }
      if (/^-{3,}\s*$/.test(l)) { blocs.push({ t: "trait" }); i++; continue; }

      const special = /^:::\s*(retenir|exemple|attention|graphique|galerie|bouton|video|deplier)\b(.*)$/.exec(l);
      if (special) {
        i++;
        const dedans: string[] = [];
        while (i < lignes.length && !/^:::\s*$/.test(lignes[i])) dedans.push(lignes[i++]);
        i++;
        if (special[1] === "graphique") {
          const [t = "", unite = ""] = special[2].split("|").map((x) => rendre(x.trim()));
          const barres = dedans.flatMap((d) => {
            const [label, brut] = d.split(";").map((x) => x.trim());
            const valeur = brut ? Number(brut.replace(/\s/g, "").replace(",", ".")) : NaN;
            return label && Number.isFinite(valeur) && valeur >= 0 ? [{ label: rendre(label), valeur }] : [];
          });
          if (barres.length) blocs.push({ t: "graphique", titre: t, unite, barres });
        } else if (special[1] === "galerie") {
          const images = dedans.flatMap((d) => lireImage(d) ?? []);
          if (images.length) blocs.push({ t: "galerie", images });
        } else if (special[1] === "bouton") {
          const b = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(dedans.join("").trim());
          const href = b ? lienSur(rendre(b[2])) : null;
          if (b && href) blocs.push({ t: "bouton", label: rendre(b[1]), href });
        } else if (special[1] === "video") {
          const id = idVideo(rendre(dedans.join("").trim()));
          if (id) blocs.push({ t: "video", id });
        } else if (special[1] === "deplier") blocs.push({ t: "deplier", titre: rendre(special[2].trim()) || "En savoir plus", blocs: lire(dedans) });
        else blocs.push({ t: "encadre", sorte: special[1] as Encadre, blocs: lire(dedans) });
        continue;
      }
      if (l.startsWith("> ")) { blocs.push({ t: "citation", v: lireMorceaux(tantQue(/^> ?/).map((x) => x.replace(/^> ?/, "")).join(" ")) }); continue; }
      if (/^([-*]|\d+[.)]) /.test(l)) { blocs.push(...lireListe(tantQue(/^ *([-*]|\d+[.)]) /))); continue; }
      if (l.startsWith("|")) {
        const rangs = tantQue(/^\|/).filter((x) => !/^\|[\s:|-]+$/.test(x)).map(cellules);
        if (rangs.length) blocs.push({ t: "tableau", tete: rangs[0], lignes: rangs.slice(1) });
        continue;
      }
      if (IMAGE.test(l)) {
        const image = lireImage(l);
        if (image) blocs.push({ t: "image", ...image });
        i++; continue;
      }
      const para = [lignes[i++]];
      while (i < lignes.length && lignes[i].trim() && !DEBUT.test(lignes[i])) para.push(lignes[i++]);
      blocs.push({ t: "para", v: lireMorceaux(para.join(" ").trim()) });
    }
    return blocs;
  };
  return lire(proteger(source.replace(/\r\n?/g, "\n")).split("\n"));
}

export const sommaire = (blocs: Bloc[]) => blocs.flatMap((b) => (b.t === "titre" && b.niveau === 2 ? [{ id: b.id, texte: b.texte }] : []));
