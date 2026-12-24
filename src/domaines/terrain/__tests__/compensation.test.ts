import { aireXy, compenserXy, ecartRuban, tirage, type Xy } from "../compensation";
import { decouper, decouperXy, partsEgales } from "../decoupage";
import { surfaceM2 } from "../mesure";

const rect = (a: number, b: number): Xy[] => [[0, 0], [a, 0], [a, b], [0, b]];
const irregulier: Xy[] = [[0, 0], [98, -14], [119, 49], [56, 84], [-21, 56]];
const cotes = (p: Xy[]) => p.map((v, i) => Math.hypot(p[(i + 1) % p.length][0] - v[0], p[(i + 1) % p.length][1] - v[1]));
const diag = (n: number, s: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? s * s : 0)));

describe("GPS et ruban ensemble", () => {
  it.each([["50 m × 50 m", rect(50, 50)], ["20 m × 25 m", rect(20, 25)], ["cinq côtés", irregulier]] as [string, Xy[]][])("%s : la marge couvre l'erreur et fond par rapport au GPS seul", (_, vrai) => {
    const [g, s, n, c] = [tirage(3), 3 / 1.515, 60, cotes(vrai)];
    let [dans, avec, seul] = [0, 0, 0];
    for (let k = 0; k < n; k++) {
      const lu = vrai.map(([x, y]) => [x + s * g(), y + s * g()] as Xy);
      const r = compenserXy(lu, diag(vrai.length, s), c.map((l) => l + ecartRuban(l) * g()))!;
      if (Math.abs(r.surfaceM2 - aireXy(vrai)) <= r.margeM2) dans++;
      avec += r.margeM2 / n;
      seul += compenserXy(lu, diag(vrai.length, s), [])!.margeM2 / n;
    }
    expect(dans / n).toBeGreaterThanOrEqual(0.88);
    expect(avec).toBeLessThan(seul / 2);
  });
  it("signale le côté mal mesuré, et lui seul", () => {
    const c = cotes(rect(100, 100));
    expect(compenserXy(rect(100, 100), diag(4, 0.3), c)!.suspects).toEqual([]);
    expect(compenserXy(rect(100, 100), diag(4, 0.3), [c[0], c[1] + 10, c[2], c[3]])!.suspects).toContain(1);
  });
  it("redonne exactement la même marge pour la même mesure", () => {
    const f = () => compenserXy(rect(50, 40), diag(4, 1), [50, null, 50, null])!.margeM2;
    expect(f()).toBe(f());
  });
});

describe("découper en parcelles", () => {
  it("coupe un rectangle en quatre parts égales et place les piquets depuis les vrais coins", () => {
    const r = decouperXy(rect(100, 50), partsEgales(5000, 4));
    expect(r.parts.map((p) => Math.round(p.surfaceM2 * 100) / 100)).toEqual([1250, 1250, 1250, 1250]);
    expect(r.coupes[0].map((q) => [q.cote, Math.round(q.depuisM * 100) / 100, Math.round(q.resteM * 100) / 100])).toEqual([[0, 25, 75], [2, 75, 25]]);
  });
  it("tient les surfaces demandées sur un terrain irrégulier, quel que soit le côté choisi", () => {
    for (let cote = 0; cote < 5; cote++) {
      const r = decouperXy(irregulier, [2000, 1500, 1000], cote);
      expect(r.parts.slice(0, 3).map((p) => Math.round(p.surfaceM2))).toEqual([2000, 1500, 1000]);
      expect(r.parts.reduce((s, p) => s + p.surfaceM2, 0)).toBeCloseTo(aireXy(irregulier), 6);
      expect(r.coupes).toHaveLength(3);
    }
  });
  it("ne laisse aucun carré perdu en longitude et latitude", () => {
    const p = [{ lng: 1.2, lat: 6.2 }, { lng: 1.201, lat: 6.2 }, { lng: 1.2012, lat: 6.2011 }, { lng: 1.2, lat: 6.201 }];
    const r = decouper(p, { egales: 3 });
    expect(r.parts.reduce((s, q) => s + surfaceM2(q.points), 0)).toBeCloseTo(surfaceM2(p), 0);
  });
  it("refuse un terrain à creux dans le mauvais sens, et trop de surface", () => {
    const creux: Xy[] = [[0, 0], [90, 0], [90, 60], [60, 60], [60, 20], [30, 20], [30, 60], [0, 60]];
    expect(() => decouperXy(creux, partsEgales(aireXy(creux), 3), 1)).toThrow("creux");
    expect(decouperXy(creux, partsEgales(aireXy(creux), 3), 0).parts).toHaveLength(3);
    expect(() => decouperXy(rect(10, 10), [80, 40])).toThrow("dépassent");
  });
});
