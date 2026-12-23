import { ARTICLES_LIVRES } from "@/contenu/articles";
import { versDocument, versTexte } from "./document";
import { idVideo, lireBlocs } from "./texte";

const tour = (t: string) => versTexte(versDocument(t));

describe("document de l'éditeur", () => {
  it.each(ARTICLES_LIVRES.map((a) => [a.slug, a.contenu]))("garde tout le texte de %s", (_s, contenu) => {
    expect(lireBlocs(tour(contenu))).toEqual(lireBlocs(contenu));
    expect(tour(tour(contenu))).toBe(tour(contenu));
  });
  it("garde chaque sorte de bloc", () => {
    const t = ["## Titre *fin*", "Un **gras avec *nuance*** et ==marque==, [un **lien**](/x).", "- un\n  - sous\n  - sous 2\n- deux", "1. a\n2. b", "> cité\\\nsuite", "| A | B |\n|---|---|\n| 1 \\| 2 | **3** |", ':::galerie\n![a](/a.webp "L")\n![b](https://x.test/b.webp)\n:::', ":::bouton\n[Voir](/cours-des-prix)\n:::", ":::video\nhttps://youtu.be/abcdefghijk\n:::", ":::deplier Et si ?\nOui.\n\n- a\n:::", ":::attention\nNon.\n:::", ":::graphique Prix | FCFA\nKara ; 160.5\n:::", "---"].join("\n\n");
    const b = lireBlocs(t);
    expect(b.map((x) => x.t)).toEqual(["titre", "para", "liste", "liste", "citation", "tableau", "galerie", "bouton", "video", "deplier", "encadre", "graphique", "trait"]);
    expect(lireBlocs(tour(t))).toEqual(b);
  });
  it("garde les signes écrits par une personne comme du texte", () => {
    for (const texte of ["2 * 3 * 4 = 24", "- pas une liste", "1. pas un numéro", "## pas un titre", "a | b [c](d) \\ fin", "a == b == c", ":::retenir", "---", "> non", "![x](y)", "\\*"]) {
      const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: texte }] }] };
      expect(lireBlocs(versTexte(doc))).toEqual([{ t: "para", v: [{ t: "texte", v: texte }] }]);
    }
  });
  it("sort les espaces du gras et refuse les adresses dangereuses", () => {
    const p = (content: object[]) => versTexte({ type: "doc", content: [{ type: "paragraph", content }] } as never);
    expect(p([{ type: "text", text: "mot ", marks: [{ type: "bold" }] }, { type: "text", text: "suite" }])).toBe("**mot** suite");
    expect(p([{ type: "text", text: "clic", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }])).toBe("clic");
    expect(versTexte({ type: "doc", content: [{ type: "photo", attrs: { src: "data:image/png;base64,x", alt: "" } }, { type: "bouton", attrs: { label: "x", href: "javascript:1" } }] })).toBe("");
    expect(idVideo("https://evil.test/watch?v=abcdefghijk")).toBeNull();
    expect(idVideo("https://www.youtube.com/watch?t=3&v=abcdefghijk")).toBe("abcdefghijk");
  });
});
