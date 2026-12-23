import fs from "node:fs";
import path from "node:path";
import { CATALOGUE, RAYONS } from "@/contenu/catalogue";
import { FILIERES } from "@/contenu/filieres";
import { calculerCours, coursDeLaVille, milieu, type LigneCours, type Releve } from "./cours";

const r = (ville: string | null, prix: number, date: string, unite = "bol"): Releve => ({ nom: "Maïs", unite, ville, prix, date });

describe("cours d'un produit", () => {
  it("prend le milieu, pas la moyenne", () => { expect(milieu([100, 5000, 200])).toBe(200); expect(milieu([100, 200])).toBe(150); });
  it("ne garde que le dernier prix récent de chaque ville", () => {
    const c = calculerCours([r("Lomé", 500, "2026-08-31"), r("Lomé", 400, "2026-07-31"), r("Kara", 300, "2026-08-20"), r("Badou", 900, "2025-01-01")], "bol");
    expect(c?.villes.map((v) => v.ville)).toEqual(["Lomé", "Kara"]);
    expect([c?.min, c?.max, c?.milieu, c?.date]).toEqual([300, 500, 400, "2026-08-31"]);
    expect(c?.tendance).toEqual({ pct: 25, villes: 1 });
  });
  it("ne mélange jamais deux unités", () => { expect(calculerCours([r("Lomé", 500, "2026-08-31"), r("Lomé", 30000, "2026-08-31", "sac")], "bol")?.max).toBe(500); });
  it("ramène deux qualités du même jour à un seul prix, sans inventer de hausse", () => {
    const c = calculerCours([r("Lomé", 500, "2026-08-31"), r("Lomé", 700, "2026-08-31")], "bol");
    expect(c?.villes[0].prix).toBe(600); expect(c?.tendance).toBeUndefined();
  });
  it("ne compare pas avec un relevé trop ancien", () => { expect(calculerCours([r("Lomé", 500, "2026-08-31"), r("Lomé", 100, "2025-08-31")], "bol")?.tendance).toBeUndefined(); });
  it("dit rien quand il n'y a rien", () => { expect(calculerCours([], "bol")).toBeNull(); });
  it("garde un prix sans ville sans lui inventer un lieu", () => { const c = calculerCours([r(null, 500, "2026-08-31")], "bol"); expect(c?.villes).toEqual([]); expect(c?.milieu).toBe(500); });
  it("compare une ville aux autres", () => {
    const cours = calculerCours([r("Lomé", 600, "2026-08-31"), r("Kara", 400, "2026-08-31")], "bol")!;
    expect(coursDeLaVille([{ slug: "m", nom: "M", rayon: "", image: "", dessin: false, cours } as LigneCours], "Lomé")[0].ecart).toBe(50);
  });
});

describe("catalogue", () => {
  it("chaque produit a une image, trois conseils et un rayon connu", () => {
    for (const p of CATALOGUE) {
      expect(RAYONS).toContain(p.rayon); expect(p.choisir).toHaveLength(3);
      if (!p.photo) expect({ slug: p.slug, existe: fs.existsSync(path.join(process.cwd(), "public/images/produits", `${p.slug}.svg`)) }).toEqual({ slug: p.slug, existe: true });
      if (p.fiche) expect(FILIERES.map((f) => f.slug)).toContain(p.fiche);
    }
    expect(new Set(CATALOGUE.map((p) => p.slug)).size).toBe(CATALOGUE.length);
  });
  it("un nom de relevé n'appartient qu'à un produit", () => { const n = CATALOGUE.flatMap((p) => p.noms); expect(new Set(n).size).toBe(n.length); });
});
