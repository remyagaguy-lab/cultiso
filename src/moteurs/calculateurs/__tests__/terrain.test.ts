import {
  calculerBilanMatiere,
  calculerDureeGoutteAGoutte,
  calculerRationTilapia,
  calculerSacsEngrais,
  detecterOutilTache,
  diagnostiquerPoussiniere,
  verifierSecuriteAlimentaireLot,
} from "../terrain";

describe("Calculateurs contextuels terrain (moteurs purs)", () => {
  test("detecterOutilTache identifie uniquement les tâches pertinentes", () => {
    expect(detecterOutilTache("Démariage J15 + apport NPK", "entretien")).toBe("engrais");
    expect(detecterOutilTache("Nourrissage quotidien & contrôle T° / O₂ eau", "alimentation")).toBe("tilapia");
    expect(detecterOutilTache("Démarrage poussins (S0-S4) & chauffage poussinière", "installation")).toBe("poussiniere");
    expect(detecterOutilTache("Râpage & pressage manioc (gari)", "transformation")).toBe("bilan_matiere");
    expect(detecterOutilTache("Récolte des tomates", "recolte")).toBeNull();
  });

  test("calculerSacsEngrais arrondit au nombre entier de sacs supérieur", () => {
    const res = calculerSacsEngrais(0.5, 150, 50); // 75 kg -> 2 sacs de 50 kg
    expect(res.quantiteTotaleKg).toBe(75);
    expect(res.nbSacs).toBe(2);
  });

  test("calculerRationTilapia bloque l'aliment si T° > 33 °C ou O₂ < 4 mg/L", () => {
    const chaud = calculerRationTilapia(100, 100, 34, 6);
    expect(chaud.rationJourG).toBe(0);
    expect(chaud.alerteCritique).toContain("33 °C");

    const hypoxie = calculerRationTilapia(100, 100, 28, 3.2);
    expect(hypoxie.rationJourG).toBe(0);
    expect(hypoxie.alerteCritique).toContain("4 mg/L");

    const normal = calculerRationTilapia(100, 200, 28, 6);
    expect(normal.rationJourG).toBe(3000); // 100 kg * 3 %
    expect(normal.alerteCritique).toBeNull();
  });

  test("diagnostiquerPoussiniere retourne le bon conseil", () => {
    expect(diagnostiquerPoussiniere("sous_eleveuse").statut).toBe("alerte");
    expect(diagnostiquerPoussiniere("repartis").statut).toBe("ok");
  });

  test("calculerBilanMatiere calcule rendement et pertes", () => {
    const res = calculerBilanMatiere(1000, 250, 150);
    expect(res.rendementPct).toBe(25);
    expect(res.pertesKg).toBe(600);
    expect(res.pertesPct).toBe(60);
  });

  test("calculerDureeGoutteAGoutte calcule ETc et alerte > 20h", () => {
    const ok = calculerDureeGoutteAGoutte(5, 0.8, 80, 2.7, 2);
    expect(ok.besoinNetMmJ).toBe(4);
    expect(ok.besoinBrutMmJ).toBe(5);
    expect(ok.volumeM3HaJ).toBe(50);
    expect(ok.dureeMinutes).toBe(81);
    expect(ok.alerte).toBeNull();

    const tropLong = calculerDureeGoutteAGoutte(5, 0.8, 80, 45, 2);
    expect(tropLong.alerte).toContain("20 h/j");
  });

  test("verifierSecuriteAlimentaireLot bloque pH >= 4.6 sans autoclave", () => {
    expect(verifierSecuriteAlimentaireLot(5.2, 85, 10).conforme).toBe(false);
    expect(verifierSecuriteAlimentaireLot(5.2, 121, 30).conforme).toBe(true);
    expect(verifierSecuriteAlimentaireLot(3.9, 82, 5).conforme).toBe(true);
  });
});
