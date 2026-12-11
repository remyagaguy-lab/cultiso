/** @jest-environment node */
import "@/lib/demo/test-support";
import { DEMO, membre, tresorerieTotale } from "..";
import {
  cyclesVisibles,
  dernieresOperations,
  depensesSurJours,
  fcfa,
  friseCycles,
  kpiAlertes,
  kpiBudget,
  kpiTaches,
  kpiTresorerie,
  margesParCycle,
  montantCompact,
  prevuReelParCycle,
  repartitionCharges,
  serieTresorerie,
} from "../accueil";

const akouvi = membre("m-akouvi")!;
const yao = membre("m-yao")!;
const mawuli = membre("m-mawuli")!;

describe("séries de l'Accueil", () => {
  it("la série de trésorerie finit sur le solde d'aujourd'hui et couvre 40 jours", () => {
    const s = serieTresorerie();
    expect(s).toHaveLength(40);
    expect(s[s.length - 1]).toEqual({ jour: 0, valeur: tresorerieTotale() });
    expect(s[0].jour).toBe(-39);
  });

  it("remonter les opérations redonne les flux : le solde du 20e jour passé est plus haut qu'aujourd'hui", () => {
    const s = serieTresorerie();
    const avant = s.find((p) => p.jour === -21)!.valeur;
    // 567 000 FCFA de dépenses le jour -20 : le solde de la veille est plus haut.
    expect(avant - s.find((p) => p.jour === -20)!.valeur).toBe(567_000);
  });

  it("la variation sur 7 jours est la différence de soldes", () => {
    const k = kpiTresorerie();
    const s = k.serie;
    expect(k.delta7).toBe(s[s.length - 1].valeur - s.find((p) => p.jour === -7)!.valeur);
  });

  it("le budget consommé global agrège les cycles visibles", () => {
    const k = kpiBudget(cyclesVisibles(akouvi));
    const attendu = 241_000 + 875_000 + 42_500 + 85_500;
    expect(k.reel).toBe(attendu);
    expect(k.prevu).toBe(671_000 + 1_437_500 + 61_300 + 144_900);
    expect(k.serie[k.serie.length - 1].valeur).toBeCloseTo(k.pct, 5);
  });

  it("les cycles sont classés par budget prévu décroissant", () => {
    const l = prevuReelParCycle(cyclesVisibles(akouvi));
    expect(l.map((x) => x.activite)[0]).toBe("Poulet de chair");
    expect(l.map((x) => x.prevu)).toEqual([...l.map((x) => x.prevu)].sort((a, b) => b - a));
  });

  it("la répartition des charges somme à 100 % et classe les intrants en tête", () => {
    const r = repartitionCharges(cyclesVisibles(akouvi));
    expect(r[0].cle).toBe("intrants");
    expect(r.reduce((s, p) => s + p.part, 0)).toBeCloseTo(1, 6);
  });

  it("les marges par cycle somment à 1 487 675 FCFA", () => {
    expect(margesParCycle(cyclesVisibles(akouvi)).reduce((s, m) => s + m.marge, 0)).toBe(1_487_675);
  });

  it("la frise repère J0 et englobe tous les cycles", () => {
    const f = friseCycles(cyclesVisibles(akouvi));
    expect(f.debut).toBeLessThan(0);
    expect(f.fin).toBeGreaterThan(0);
    expect(f.barres).toHaveLength(4);
    expect(f.barres.every((b) => b.debut >= f.debut && b.fin <= f.fin)).toBe(true);
  });
});

describe("indicateurs par rôle", () => {
  it("un chef d'équipe ne voit que son cycle", () => {
    expect(cyclesVisibles(yao).map((c) => c.id)).toEqual(["cy-poulet-2"]);
  });

  it("les tâches du jour comptent les retards", () => {
    expect(kpiTaches(yao).aujourdhui).toBeGreaterThan(0);
    expect(kpiTaches(mawuli).enRetard).toBe(1);
  });

  it("les alertes se répartissent entre importantes et infos", () => {
    const k = kpiAlertes(akouvi);
    expect(k.total).toBe(k.importantes + k.infos);
    expect(k.total).toBeGreaterThan(0);
  });

  it("les dernières opérations sont triées de la plus récente à la plus ancienne", () => {
    const o = dernieresOperations(5);
    expect(o).toHaveLength(5);
    expect(o.map((x) => x.jour)).toEqual([...o.map((x) => x.jour)].sort((a, b) => b - a));
    expect(DEMO.cycles.length).toBeGreaterThan(0);
  });

  it("les dépenses des 7 derniers jours additionnent les dépenses saisies", () => {
    // Jours -6 à 0 : 30 000 + 10 500 + 25 000 + 33 600 + 168 000 + 30 000 + 5 000 + 7 500 + 40 000
    expect(depensesSurJours(7)).toBe(349_600);
  });
});

describe("fcfa", () => {
  it("sépare les milliers par une espace insécable ordinaire", () => {
    expect(fcfa(1_850_000)).toBe("1\u00a0850\u00a0000\u00a0FCFA");
  });
});

describe("montantCompact", () => {
  it("abrège les grands montants", () => {
    expect(montantCompact(1_850_000)).toBe("1,85 M");
    expect(montantCompact(2_000_000)).toBe("2 M");
    expect(montantCompact(960_106)).toBe("960 k");
    expect(montantCompact(-45_000)).toBe("−45 k");
    expect(montantCompact(800)).toBe("800");
  });
});
