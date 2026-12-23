import { lienSur, lireBlocs, lireMorceaux, sommaire, texteNu } from "./texte";
import { minutesDeLecture, versSlug, formaterJour } from "./types";

describe("texte des articles", () => {
  it("lit chaque sorte de bloc", () => {
    const b = lireBlocs(["## Un titre", "Du **gras**,", "sur deux lignes.", "", "- un", "- deux", "", "1. a", "2. b", "", "> cité", "", "| A | B |", "|---|--:|", "| 1 | 2 |", "", "---", "", '![Maïs](/images/marche/mais.jpg "Champ")', ":::retenir", "Un point.", ":::", ":::graphique Prix | FCFA", "Kara ; 160", "Lomé ; 181,5", "vide", ":::"].join("\n"));
    expect(b.map((x) => x.t)).toEqual(["titre", "para", "liste", "liste", "citation", "tableau", "trait", "image", "encadre", "graphique"]);
    expect(b[9]).toMatchObject({ unite: "FCFA", barres: [{ label: "Kara", valeur: 160 }, { label: "Lomé", valeur: 181.5 }] });
    expect(b[5]).toMatchObject({ lignes: [[expect.anything(), expect.anything()]] });
  });
  it("refuse les adresses dangereuses et garde le HTML comme du texte", () => {
    expect(lienSur("javascript:alert(1)")).toBeNull();
    expect(lienSur("//ailleurs.test")).toBeNull();
    expect(lienSur("data:text/html,x")).toBeNull();
    expect(lireMorceaux("[clic](javascript:alert)")).toEqual([{ t: "texte", v: "clic" }]);
    expect(lireBlocs("![x](javascript:alert)")).toEqual([]);
    expect(lireBlocs("<script>alert(1)</script>")).toEqual([{ t: "para", v: [{ t: "texte", v: "<script>alert(1)</script>" }] }]);
  });
  it("ne boucle jamais sur un encadré ouvert ni une ligne inattendue", () => {
    expect(lireBlocs(":::retenir\nsans fin")).toHaveLength(1);
    expect(lireBlocs(":::inconnu\n:::\n!pas une image\n![cassée](").length).toBeGreaterThan(0);
  });
  it("donne des ancres uniques et un sommaire", () => {
    const s = sommaire(lireBlocs("## Le prix\n\n### Détail\n\n## Le prix"));
    expect(s).toEqual([{ id: "le-prix", texte: "Le prix" }, { id: "le-prix-2", texte: "Le prix" }]);
  });
  it("aplatit, mesure et nomme", () => {
    expect(texteNu(lireMorceaux("a **b** [c *d*](/x)"))).toBe("a b c d");
    expect(minutesDeLecture("mot ".repeat(900))).toBe(5);
    expect(versSlug("Le maïs : « œufs » & Été !")).toBe("le-mais-oeufs-ete");
    expect(formaterJour("2026-12-01T10:00:00Z")).toBe("1er décembre 2026");
  });
});
