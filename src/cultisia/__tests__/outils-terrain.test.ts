/** @jest-environment node */
import { registreParDefaut } from "../outils";

describe("Outil Cultisia calculer_parametre_terrain", () => {
  const registre = registreParDefaut();

  test("est disponible sur cultisia et cultima, absent de cultiplan", () => {
    expect(registre.pour("cultisia").some((o) => o.nom === "calculer_parametre_terrain")).toBe(true);
    expect(registre.pour("cultima").some((o) => o.nom === "calculer_parametre_terrain")).toBe(true);
    expect(registre.pour("cultiplan").some((o) => o.nom === "calculer_parametre_terrain")).toBe(false);
  });

  test("valide et exécute un calcul engrais et un contrôle HACCP", async () => {
    const outil = registre.pour("cultisia").find((o) => o.nom === "calculer_parametre_terrain");
    expect(outil).toBeDefined();

    const v1 = registre.valider("calculer_parametre_terrain", JSON.stringify({ typeCalcul: "engrais", surfaceHa: 2, doseKgHa: 150 }), "cultisia");
    expect(v1.ok).toBe(true);
    if (v1.ok && outil?.executer) {
      const res = await outil.executer(v1.args as never, {} as never);
      expect(res.contenu).toContain("300 kg");
      expect(res.contenu).toContain("6 sac(s)");
    }

    const v2 = registre.valider("calculer_parametre_terrain", JSON.stringify({ typeCalcul: "haccp_ph", ph: 5.1, tempTraitementC: 85, dureeMin: 10 }), "cultima");
    expect(v2.ok).toBe(true);
    if (v2.ok && outil?.executer) {
      const res = await outil.executer(v2.args as never, {} as never);
      expect(res.contenu).toContain("NON CONFORME");
    }
  });
});
