import { bilan, bilanMarche, combiner, cotesM, margePerimetreM, enPolygone, lireReleve, margeM2, seCroise, simplifierMarche, surfaceDecametre, surfaceM2, utmVersGeo, type Lecture } from "../mesure";
import { metresParDegre, surfaceHa } from "../geometrie";

const LAT = 6.2, LNG = 1.2;
const M = metresParDegre(LAT);
const pt = (x: number, y: number, precision = 3): Lecture => ({ lng: LNG + x / M.x, lat: LAT + y / M.y, precision });
const carre = (c: number, p = 3) => [pt(0, 0, p), pt(c, 0, p), pt(c, c, p), pt(0, c, p)];
/** Tirages reproductibles. */
function hasard(graine: number) {
  const u = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) + 0.5) / 2147483648;
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
}

test("un coin : les mauvaises lectures sont écartées, sans promettre mieux que l'appareil", () => {
  const p = combiner([pt(0, 0), pt(0.4, 0), pt(-0.4, 0.2), pt(0.1, -0.3), pt(60, 60, 4), pt(5, 5, 45)])!;
  const [a, b] = [(p.lng - LNG) * M.x, (p.lat - LAT) * M.y];
  expect(Math.hypot(a, b)).toBeLessThan(0.5);
  expect(p.lectures).toBe(4);
  expect(p.precision).toBeGreaterThanOrEqual(3);
  expect(combiner([pt(0, 0, 40), pt(1, 1, 800)])).toBeNull();
});

test("surface sur la vraie forme de la Terre", () => {
  expect(surfaceM2(carre(100))).toBeCloseTo(10000, 0);
  expect(surfaceHa(enPolygone(carre(100))!)).toBeCloseTo(1, 4);
});

test("la marge annoncée contient 95 % des erreurs simulées", () => {
  const g = hasard(7);
  const vrai = carre(70);
  const s = 3 / 1.515;
  let dedans = 0;
  for (let i = 0; i < 4000; i++) {
    const mesure = [[0, 0], [70, 0], [70, 70], [0, 70]].map(([x, y]) => pt(x + g() * s, y + g() * s));
    if (Math.abs(surfaceM2(mesure) - 4900) <= margeM2(vrai)) dedans++;
  }
  expect(dedans / 4000).toBeGreaterThan(0.93);
  expect(dedans / 4000).toBeLessThan(0.97);
});

test("une marche tremblante redonne quatre coins et la bonne surface", () => {
  const g = hasard(3);
  const trace: Lecture[] = [];
  const cotes = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 40; i++) {
    const t = i / 40;
    trace.push(pt(cotes[k][0] + (cotes[k + 1][0] - cotes[k][0]) * t + g() * 0.4, cotes[k][1] + (cotes[k + 1][1] - cotes[k][1]) * t + g() * 0.4));
  }
  const coins = simplifierMarche(trace);
  expect(coins).toHaveLength(4);
  expect(Math.abs(surfaceM2(coins) - 10000)).toBeLessThan(200);
});

test("côtés croisés détectés", () => {
  const [a, b, c, d] = carre(50);
  expect(seCroise([a, b, c, d])).toBe(false);
  expect(seCroise([a, c, b, d])).toBe(true);
});

test("décamètre : quatre côtés et une diagonale", () => {
  expect(surfaceDecametre(30, 40, 30, 40, 50)).toBeCloseTo(1200, 6);
  expect(surfaceDecametre(10, 10, 10, 10, 50)).toBeNull();
});

test("UTM fuseau 31 : point de contrôle sur le méridien et retour connu", () => {
  const p = utmVersGeo(500000, 0);
  expect(p.lng).toBeCloseTo(3, 9);
  expect(p.lat).toBeCloseTo(0, 9);
  // Tour Eiffel, coordonnées publiées : 31U 448251 5411932 → 48,8582° N 2,2945° E.
  const t = utmVersGeo(448251, 5411932);
  expect(t.lat).toBeCloseTo(48.8582, 3);
  expect(t.lng).toBeCloseTo(2.2945, 3);
});

test("relevés : GeoJSON, KML, GPX, bornes en UTM avec altitude, degrés", () => {
  const g = enPolygone(carre(100))!;
  expect(lireReleve(JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", geometry: g, properties: {} }] }))).toHaveLength(4);
  expect(lireReleve("<kml><Point><coordinates>9,9</coordinates></Point><Polygon><coordinates>1.2,6.2,0 1.201,6.2,0 1.201,6.201,0 1.2,6.2,0</coordinates></Polygon></kml>")).toHaveLength(3);
  expect(lireReleve('<gpx><trkpt lon="1.2" lat="6.2"/><trkpt lat="6.2" lon="1.201"/><trkpt lat="6.201" lon="1.201"/></gpx>')[1]).toEqual({ lng: 1.201, lat: 6.2 });
  const bornes = lireReleve("Borne;X;Y;Z\nB1;300000,00;685000,00;42,1\nB2;300100,00;685000,00;42,3\nB3;300100,00;685100,00;42,0\nB4;300000,00;685100,00;41,8");
  expect(bornes).toHaveLength(4);
  expect(Math.abs(surfaceM2(bornes) - 10000)).toBeLessThan(5);
  expect(lireReleve("6.2, 1.2\n6.2, 1.201\n6.201, 1.201")[2]).toEqual({ lat: 6.201, lng: 1.201 });
  expect(() => lireReleve("bonjour")).toThrow("trois points");
});

test("l'avis suit la taille : 3 m d'erreur suffisent pour 2 ha, pas pour 500 m²", () => {
  expect(bilan(carre(141))!.margePct).toBeLessThan(5);
  expect(bilan(carre(22))!.avis).toMatch("trop floue");
});

describe("un tour de champ avec un GPS qui dérive", () => {
  const m = metresParDegre(6.4);
  // Hasard rejouable, puis une erreur qui dérive lentement (mémoire 0,95 d'une seconde à l'autre) et un petit tremblement.
  const essai = (graine: number, cote: number, precision: number) => {
    let g = graine;
    const u = () => ((g = (g * 16807) % 2147483647) / 2147483647);
    const normale = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
    const sigma = precision / 1.515;
    let [ex, ey] = [normale() * sigma, normale() * sigma];
    const pas = Math.round(cote);
    const trace: Lecture[] = [];
    for (let k = 0; k <= 4 * pas; k++) {
      const [c, t] = [Math.floor(k / pas) % 4, ((k % pas) / pas) * cote];
      const [x, y] = [[t, 0], [cote, t], [cote - t, cote], [0, cote - t]][c];
      ex = 0.95 * ex + Math.sqrt(1 - 0.95 ** 2) * sigma * normale();
      ey = 0.95 * ey + Math.sqrt(1 - 0.95 ** 2) * sigma * normale();
      trace.push({ lng: 1.2 + (x + ex + 0.2 * normale()) / m.x, lat: 6.4 + (y + ey + 0.2 * normale()) / m.y, precision });
    }
    return trace;
  };
  it("sur un terrain rond, le tour estimé reste à 5 % près en moyenne", () => {
    const tirer = hasard(9);
    let total = 0;
    for (let i = 0; i < 100; i++) {
      let [ex, ey] = [tirer() * 2, tirer() * 2];
      const trace = Array.from({ length: 315 }, (_, k) => {
        [ex, ey] = [0.95 * ex + 0.312 * 2 * tirer(), 0.95 * ey + 0.312 * 2 * tirer()];
        return pt(50 * Math.cos(k / 50) + ex, 50 * Math.sin(k / 50) + ey);
      });
      total += bilanMarche(trace)!.perimetreM;
    }
    expect(Math.abs(total / 100 / (2 * Math.PI * 50) - 1)).toBeLessThan(0.05);
  });
  it.each([[50, 3], [100, 3], [100, 5], [200, 5]])("côté %i m, GPS à %i m : la marge annoncée tient et le contour est accepté", (cote, precision) => {
    const n = 200;
    let [dans, croises, tour] = [0, 0, 0];
    for (let i = 1; i <= n; i++) {
      const trace = essai(i * 7919, cote, precision);
      const b = bilanMarche(trace)!;
      if (Math.abs(b.surfaceHa - cote ** 2 / 1e4) <= b.margeHa) dans++;
      if (seCroise(simplifierMarche(trace))) croises++;
      tour += b.perimetreM / (4 * cote) / n;
    }
    expect(dans / n).toBeGreaterThanOrEqual(0.95);
    expect(Math.abs(tour - 1)).toBeLessThan(0.03);
    expect(croises / n).toBeLessThanOrEqual(0.02);
  });
});

describe("le tour et les côtés", () => {
  it("retrouve les longueurs d'un rectangle", () => {
    const r = [pt(0, 0), pt(80, 0), pt(80, 50), pt(0, 50)];
    expect(cotesM(r).map((c) => Math.round(c.longueur * 100) / 100)).toEqual([80, 50, 80, 50]);
    expect(bilan(r)!.perimetreM).toBeCloseTo(260, 2);
  });
  it("la marge du tour et d'un côté couvre 95 % des mesures", () => {
    const tirer = hasard(5);
    const [vrai, n, s] = [carre(100), 4000, 3 / 1.515];
    let [tour, cote] = [0, 0];
    for (let i = 0; i < n; i++) {
      const lu = vrai.map((p) => ({ ...p, lng: p.lng + (tirer() * s) / M.x, lat: p.lat + (tirer() * s) / M.y }));
      const c = cotesM(lu);
      if (Math.abs(c.reduce((t, x) => t + x.longueur, 0) - 400) <= margePerimetreM(lu)) tour++;
      if (Math.abs(c[0].longueur - 100) <= c[0].marge) cote++;
    }
    expect(tour / n).toBeGreaterThan(0.93);
    expect(tour / n).toBeLessThan(0.97);
    expect(cote / n).toBeGreaterThan(0.93);
    expect(cote / n).toBeLessThan(0.97);
  });
});
