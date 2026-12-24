import { attestation, coursesPour, platsPour, semaine, type Ingredient, type Plat } from "../regles";

const ing = (code: string, famille: string): Ingredient => ({ code, nom: code, recherche: code, famille });
const ingredients = [ing("riz", "cereale"), ing("tomate", "legume"), ing("porc", "porc"), ing("poulet", "volaille"), ing("piment", "legume"), ing("arachide", "legumineuse")];
const plat = (code: string, essentiels: string[], possibles: string[] = []): Plat => ({ code, nom: code, description: "", essentiels, possibles });
const plats = [plat("riz_porc", ["riz", "porc"]), plat("riz_gras", ["riz", "tomate"], ["poulet", "piment"]), plat("arachide", ["arachide", "riz", "tomate"])];

describe("cuisine", () => {
  it("propose d'abord ce qui demande le moins d'achats", () => {
    const p = platsPour(plats, ingredients, new Set(["riz", "tomate"]), { sans: [], sans_piment: false });
    expect(p[0].plat.code).toBe("riz_gras");
    expect(p[0].manque).toEqual([]);
  });
  it("ne propose jamais un plat dont l'essentiel est interdit, par famille ou par aliment", () => {
    const codes = platsPour(plats, ingredients, new Set(), { sans: ["porc", "arachide"], sans_piment: false }).map((x) => x.plat.code);
    expect(codes).toEqual(["riz_gras"]);
  });
  it("signale les ingrédients facultatifs à laisser de côté", () => {
    expect(platsPour([plats[1]], ingredients, new Set(), { sans: ["volaille"], sans_piment: true })[0].sansCeux).toEqual(["poulet", "piment"]);
  });
  it("fait une liste de courses sans doublon ni ce qu'on a déjà", () => {
    expect(coursesPour(["riz_gras", "arachide"], plats, new Set(["riz"])).sort()).toEqual(["arachide", "tomate"]);
  });
  it("donne sept jours, même au changement d'année", () => {
    const s = semaine(new Date(2026, 11, 29));
    expect(s).toHaveLength(7);
    expect(s[3]).toBe("2027-01-01");
  });
});

describe("attestation", () => {
  const m = { titre: "Récolte", employeur: "Ferme A", ville: "Notsé", debut: "2026-12-01", fin: "2026-12-05", jours: 1.5, montant_paye: 4500, recu_le: null };
  it("dit quand la paie n'est pas confirmée", () => {
    const t = attestation("Ama", m, "2026-12-23");
    expect(t).toContain("1,5 jours");
    expect(t).toContain("pas encore confirmée");
  });
  it("dit quand elle l'est", () => expect(attestation("Ama", { ...m, recu_le: "2026-12-06" }, "2026-12-23")).toContain("confirmée reçue le 6 décembre 2026"));
});
