import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ARTICLES_LIVRES } from "@/contenu/articles";
import { PHOTOS, adressePhoto, type ClePhoto } from "@/contenu/photos";
import sharp from "sharp";
import { taillesReelles } from "@/components/site/Photo";
import { nettete, NETTETE_MIN } from "./nettete";
import { relire } from "./relire";

describe("règles de marque", () => {
  it("signale ce qui gêne", () => {
    const cles = relire("La trésorerie — garantie", "Un résumé.", `Vaccin à 3 doses 🎉. ${"mot ".repeat(30)}fin.\n\n![](/images/x.webp)`).map((c) => c.cle.split("-")[0]);
    expect(cles).toEqual(expect.arrayContaining(["mot", "long", "tiret", "emoji", "promesse", "alt", "source", "dose"]));
    expect(relire("Un titre simple", "Un résumé clair.", "Une phrase courte.")).toEqual([]);
  });
  it.each(ARTICLES_LIVRES.map((a) => [a.slug, a] as const))("l'article %s respecte les règles", (_s, a) => {
    expect(relire(a.titre, a.resume, a.contenu).map((c) => `${c.texte} ${c.extrait ?? ""}`)).toEqual([]);
  });
  it.each(Object.keys(PHOTOS) as ClePhoto[])("la photo %s est décrite, créditée, assez grande et présente", (cle) => {
    const p = PHOTOS[cle];
    expect(p.alt.length).toBeGreaterThan(8);
    expect(p.credit).toBeTruthy();
    expect(p.l).toBeGreaterThanOrEqual(1200);
    for (const l of [640, 1200, 1920] as const) expect(existsSync(join(process.cwd(), "public", adressePhoto(cle, l)))).toBe(true);
  });
  it.each(Object.keys(PHOTOS) as ClePhoto[])("la photo %s est nette", async (cle) => {
    const { data, info } = await sharp(join(process.cwd(), "public", adressePhoto(cle, 1920))).greyscale().raw().toBuffer({ resolveWithObject: true });
    const gris = info.channels === 1 ? data : data.filter((_v, i) => i % info.channels === 0);
    expect(nettete(gris, info.width, info.height)).toBeGreaterThan(NETTETE_MIN);
  });
  it("une photo couchée dans un cadre haut demande une version plus grande", () => {
    expect(taillesReelles("(max-width: 899px) 100vw, 50vw", 1.6, 0.8)).toBe("(max-width: 899px) 200vw, 100vw");
    expect(taillesReelles("300px", 1.5, 1.5)).toBe("300px");
  });
  it("aucune page ne montre une photo retirée", () => {
    const catalogue = readFileSync(join(process.cwd(), "src/lib/demo/marche-catalogue.ts"), "utf8");
    for (const [, chemin] of catalogue.matchAll(/"(\/images\/[^"]+)"/g)) expect([chemin, existsSync(join(process.cwd(), "public", chemin))]).toEqual([chemin, true]);
  });
});
