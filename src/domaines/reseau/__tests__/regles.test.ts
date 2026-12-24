import { avancement, avantRecolte, echeancier, enCsv, plusMois } from "../regles";

describe("échéances", () => {
  it("somme exactement le prêt", () => {
    const e = echeancier(100000, "2027-01-31", 3, 1);
    expect(e.reduce((s, x) => s + x.montant, 0)).toBe(100000);
    expect(e.map((x) => x.date)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  });
  it("refuse un calendrier impossible", () => {
    expect(echeancier(0, "2027-01-01", 3, 1)).toEqual([]);
    expect(echeancier(100, "2027-01-01", 0, 1)).toEqual([]);
  });
  it("passe l'année", () => expect(plusMois("2026-11-15", 3)).toBe("2027-02-15"));
  it("signale ce qui tombe avant la première récolte", () => {
    const e = echeancier(300, "2027-01-15", 3, 1);
    expect(avantRecolte(e, ["2027-03-01", null]).map((x) => x.date)).toEqual(["2027-01-15", "2027-02-15"]);
    expect(avantRecolte(e, [null])).toEqual([]);
  });
});

describe("rapport", () => {
  it("n'invente pas un avancement sans cible", () => {
    expect(avancement(5, null)).toBeNull();
    expect(avancement(null, 10)).toBeNull();
    expect(avancement(15, 10)).toBe(100);
  });
  it("neutralise les formules et protège les séparateurs", () => {
    expect(enCsv([["=SUM(A1)", "a;b", 1.5, null]])).toBe("\ufeff'=SUM(A1);\"a;b\";1,5;");
  });
});
