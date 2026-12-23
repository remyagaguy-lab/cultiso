/**
 * Passage entre le texte enregistré (Markdown réduit, texte.ts) et le document de l'éditeur visuel (JSON de Tiptap).
 * Sans dépendance à l'éditeur : ces fonctions se testent seules. Règle tenue par les tests : écrire puis relire redonne les mêmes blocs.
 */
import type { JSONContent } from "@tiptap/react";
import { idVideo, imageSure, lienSur, lireBlocs, type Bloc, type ImageTexte, type Liste, type Morceau } from "./texte";

type Marque = NonNullable<JSONContent["marks"]>[number];
const MARQUES = { gras: "bold", italique: "italic", surligne: "highlight" } as const;

function enLigne(v: Morceau[], marques: Marque[] = []): JSONContent[] {
  return v.flatMap((m): JSONContent[] => {
    if (m.t === "saut") return [{ type: "hardBreak" }];
    if (m.t === "texte") return m.v ? [{ type: "text", text: m.v, ...(marques.length ? { marks: marques } : {}) }] : [];
    if (m.t === "lien") return enLigne(m.v, [...marques, { type: "link", attrs: { href: m.href } }]);
    return enLigne(m.v, [...marques, { type: MARQUES[m.t] }]);
  });
}
const para = (v: Morceau[]): JSONContent => { const content = enLigne(v); return content.length ? { type: "paragraph", content } : { type: "paragraph" }; };
const liste = (l: Liste): JSONContent => ({ type: l.ordonnee ? "orderedList" : "bulletList", content: l.items.map((p) => ({ type: "listItem", content: [para(p.v), ...(p.sous ? [liste(p.sous)] : [])] })) });

function enNoeud(b: Bloc): JSONContent {
  switch (b.t) {
    case "titre": return { type: "heading", attrs: { level: b.niveau }, content: enLigne(b.v) };
    case "para": return para(b.v);
    case "liste": return liste(b);
    case "citation": return { type: "blockquote", content: [para(b.v)] };
    case "trait": return { type: "horizontalRule" };
    case "encadre": return { type: "encadre", attrs: { sorte: b.sorte }, content: b.blocs.length ? b.blocs.map(enNoeud) : [{ type: "paragraph" }] };
    case "deplier": return { type: "deplier", attrs: { titre: b.titre }, content: b.blocs.length ? b.blocs.map(enNoeud) : [{ type: "paragraph" }] };
    case "tableau": {
      const large = Math.max(b.tete.length, ...b.lignes.map((l) => l.length));
      const rang = (l: Morceau[][], type: string): JSONContent => ({ type: "tableRow", content: Array.from({ length: large }, (_, i) => ({ type, content: [para(l[i] ?? [])] })) });
      return { type: "table", content: [rang(b.tete, "tableHeader"), ...b.lignes.map((l) => rang(l, "tableCell"))] };
    }
    case "graphique": return { type: "graphique", attrs: { titre: b.titre, unite: b.unite, barres: b.barres } };
    case "image": return { type: "photo", attrs: { src: b.src, alt: b.alt, legende: b.legende } };
    case "galerie": return { type: "galerie", attrs: { images: b.images } };
    case "bouton": return { type: "bouton", attrs: { label: b.label, href: b.href } };
    case "video": return { type: "video", attrs: { id: b.id } };
  }
}
export const versDocument = (texte: string): JSONContent => { const content = lireBlocs(texte).map(enNoeud); return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] }; };

/* ----- Du document vers le texte ----- */
const proteger = (s: string) => s.replace(/[\ue000-\ue0ff]/g, "").replace(/\\/g, "\\\\").replace(/([*[\]|])/g, "\\$1").replace(/==/g, "\\=\\=");
/** Un paragraphe qui commence comme un titre, une liste ou un encadré doit rester un paragraphe. */
const debut = (s: string) => s.replace(/^(#{2,3} |[-*] |> |:::|!\[|-{3,})/, "\\$1").replace(/^(\d+)([.)] )/, "$1\\$2");
const champ = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const adresse = (s: string) => s.replace(/\s/g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");

const ORDRE = ["link", "bold", "italic", "highlight"];
const SIGNES: Record<string, string> = { bold: "**", italic: "*", highlight: "==" };
/** Regroupe les morceaux voisins qui portent la même marque, de l'extérieur vers l'intérieur. */
function ecrireLigne(noeuds: JSONContent[], reste = ORDRE): string {
  if (!reste.length) return noeuds.map((n) => (n.type === "hardBreak" ? "\\\n" : proteger(n.text ?? ""))).join("");
  const [marque, ...suite] = reste;
  const cle = (n: JSONContent) => { const m = n.marks?.find((x) => x.type === marque); return m ? `${marque}:${String(m.attrs?.href ?? "")}` : ""; };
  let sortie = "";
  for (let i = 0; i < noeuds.length;) {
    const k = cle(noeuds[i]);
    const groupe = [noeuds[i++]];
    while (i < noeuds.length && cle(noeuds[i]) === k) groupe.push(noeuds[i++]);
    const dedans = ecrireLigne(groupe, suite);
    if (!k || !dedans.trim()) { sortie += dedans; continue; }
    // Les espaces au bord d'un mot en gras restent dehors : « **mot ** » ne se lirait pas.
    const [, avant, coeur, apres] = /^(\s*)([\s\S]*?)(\s*)$/.exec(dedans) ?? ["", "", dedans, ""];
    if (marque === "link") {
      const href = lienSur(k.slice(5));
      sortie += href ? `${avant}[${coeur}](${adresse(href)})${apres}` : dedans;
    } else sortie += `${avant}${SIGNES[marque]}${coeur}${SIGNES[marque]}${apres}`;
  }
  return sortie;
}
const ligneDe = (n: JSONContent): string => ecrireLigne(n.content ?? []).trim();
const plate = (n: JSONContent): string => (n.content ?? []).map(ligneDe).filter(Boolean).join("\\\n");

function ecrireListe(n: JSONContent, retrait = ""): string {
  return (n.content ?? []).map((li, i) => {
    const signe = n.type === "orderedList" ? `${i + 1}. ` : "- ";
    const lignes = (li.content ?? []).filter((x) => x.type === "paragraph").map(ligneDe).filter(Boolean).join("\\\n");
    const sous = (li.content ?? []).filter((x) => x.type === "bulletList" || x.type === "orderedList").map((x) => `\n${ecrireListe(x, `${retrait}  `)}`).join("");
    return `${retrait}${signe}${lignes}${sous}`;
  }).join("\n");
}
const ecrireImage = (x: Partial<ImageTexte>): string => {
  const src = imageSure(x.src ?? "");
  const legende = champ(x.legende).replace(/"/g, "”");
  return src ? `![${champ(x.alt).replace(/[[\]]/g, "")}](${adresse(src)}${legende ? ` "${legende}"` : ""})` : "";
};

function ecrireNoeud(n: JSONContent): string {
  const a = n.attrs ?? {};
  switch (n.type) {
    case "heading": { const t = ligneDe(n).replace(/\\\n/g, " "); return t ? `${a.level === 3 ? "###" : "##"} ${t}` : ""; }
    case "paragraph": return debut(ligneDe(n));
    case "bulletList": case "orderedList": return ecrireListe(n);
    case "blockquote": { const t = plate(n); return t ? `> ${t.replace(/\\\n/g, "\\\n> ").replace(/\\\n> /g, "\\\n")}` : ""; }
    case "horizontalRule": return "---";
    case "encadre": case "deplier": {
      const dedans = ecrireBlocs(n.content ?? []);
      if (!dedans) return "";
      return n.type === "deplier" ? `:::deplier ${champ(a.titre) || "En savoir plus"}\n${dedans}\n:::` : `:::${a.sorte}\n${dedans}\n:::`;
    }
    case "table": {
      const rangs = (n.content ?? []).map((r) => `| ${(r.content ?? []).map((c) => plate(c) || " ").join(" | ")} |`);
      return rangs.length ? [rangs[0], `|${"---|".repeat(n.content?.[0]?.content?.length ?? 1)}`, ...rangs.slice(1)].join("\n") : "";
    }
    case "graphique": {
      const net = (x: unknown) => champ(x).replace(/\\/g, "").replace(/([;|])/g, "\\$1");
      const barres = (a.barres as { label: string; valeur: number }[]).filter((x) => champ(x.label) && Number.isFinite(x.valeur) && x.valeur >= 0);
      return barres.length ? `:::graphique ${net(a.titre)} | ${net(a.unite)}\n${barres.map((x) => `${net(x.label)} ; ${x.valeur}`).join("\n")}\n:::` : "";
    }
    case "photo": return ecrireImage(a);
    case "galerie": { const l = (a.images as ImageTexte[]).map(ecrireImage).filter(Boolean); return l.length ? `:::galerie\n${l.join("\n")}\n:::` : ""; }
    case "bouton": { const href = lienSur(String(a.href ?? "")); const label = champ(a.label).replace(/[[\]]/g, ""); return href && label ? `:::bouton\n[${label}](${adresse(href)})\n:::` : ""; }
    case "video": return idVideo(`https://youtu.be/${String(a.id)}`) ? `:::video\nhttps://youtu.be/${String(a.id)}\n:::` : "";
    default: return "";
  }
}
const ecrireBlocs = (noeuds: JSONContent[]): string => noeuds.map(ecrireNoeud).filter(Boolean).join("\n\n");
export const versTexte = (doc: JSONContent): string => ecrireBlocs(doc.content ?? []);
