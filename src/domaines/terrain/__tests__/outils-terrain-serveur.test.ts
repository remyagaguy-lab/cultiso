/** @jest-environment node */
import { carre, centre, emprise, schemaGeometrieParcelle, surfaceHa } from "../geometrie";
import { adresseClient, autoriser, viderLimites } from "../limite";
import { ClientPerception, ErreurPerception } from "../perception";
import { mesuresChirpStack } from "../service";

describe("géométrie", () => {
  test("un carré de 100 m fait 1 ha à 0,5 % près, centre et emprise cohérents", () => {
    const g = carre(0.655, 6.875, 100);
    expect(surfaceHa(g)).toBeCloseTo(1, 1);
    expect(Math.abs(surfaceHa(g) - 1)).toBeLessThan(0.005);
    const [o, s, e, n] = emprise(g);
    expect(o).toBeLessThan(e);
    expect(s).toBeLessThan(n);
    const [lon, lat] = centre(g);
    expect(lon).toBeCloseTo(0.655, 5);
    expect(lat).toBeCloseTo(6.875, 5);
  });

  test("un trou se retranche, un multipolygone s'additionne", () => {
    const grand = carre(0.655, 6.875, 200);
    const petit = carre(0.655, 6.875, 100);
    const troue = { type: "Polygon" as const, coordinates: [grand.coordinates[0] as number[][], petit.coordinates[0] as number[][]] };
    expect(surfaceHa(troue)).toBeCloseTo(3, 1);
    const multi = { type: "MultiPolygon" as const, coordinates: [grand.coordinates as number[][][], carre(0.7, 6.9, 100).coordinates as number[][][]] };
    expect(surfaceHa(multi)).toBeCloseTo(5, 1);
  });

  test("le schéma refuse un anneau trop court ou des coordonnées hors bornes", () => {
    expect(schemaGeometrieParcelle.safeParse({ type: "Polygon", coordinates: [[[0, 0], [1, 1], [0, 0]]] }).success).toBe(false);
    expect(schemaGeometrieParcelle.safeParse({ type: "Polygon", coordinates: [[[200, 0], [1, 1], [1, 0], [200, 0]]] }).success).toBe(false);
    expect(schemaGeometrieParcelle.safeParse(carre(1, 6, 50)).success).toBe(true);
  });
});

describe("limite d'usage des routes ouvertes", () => {
  beforeEach(() => viderLimites());

  test("autorise jusqu'au plafond par heure, puis refuse, puis rouvre une heure plus tard", () => {
    const t0 = 1_000_000_000;
    expect(autoriser("ip:a", 2, t0)).toBe(true);
    expect(autoriser("ip:a", 2, t0 + 1)).toBe(true);
    expect(autoriser("ip:a", 2, t0 + 2)).toBe(false);
    expect(autoriser("ip:b", 2, t0 + 2)).toBe(true);
    expect(autoriser("ip:a", 2, t0 + 3_600_002)).toBe(true);
  });

  test("lit l'adresse du client derrière un proxy", () => {
    expect(adresseClient(new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } }))).toBe("1.2.3.4");
    expect(adresseClient(new Request("http://x", { headers: { "x-real-ip": "5.6.7.8" } }))).toBe("5.6.7.8");
    expect(adresseClient(new Request("http://x"))).toBe("inconnue");
  });
});

describe("mesures ChirpStack", () => {
  test("garde les valeurs numériques aux noms valides, la date et la batterie bornée", () => {
    const lu = mesuresChirpStack({
      time: "2026-12-06T05:00:00Z",
      batteryLevel: 140,
      object: { humidite_sol_pct: 23.5, temperature_c: 28, Nom: 3, texte: "x", infini: Number.POSITIVE_INFINITY },
    });
    expect(lu?.mesures).toEqual([
      { grandeur: "humidite_sol_pct", valeur: 23.5, observe_le: "2026-12-06T05:00:00.000Z" },
      { grandeur: "temperature_c", valeur: 28, observe_le: "2026-12-06T05:00:00.000Z" },
    ]);
    expect(lu?.batterie).toBe(100);
  });

  test("rien d'exploitable : null", () => {
    expect(mesuresChirpStack({})).toBeNull();
    expect(mesuresChirpStack({ object: { texte: "x" } })).toBeNull();
    expect(mesuresChirpStack("n'importe quoi")).toBeNull();
  });
});

describe("client du service de perception", () => {
  const reponseMeteo = {
    jours: [{ date: "2026-12-07", pluie_mm: 4, probabilite_pluie_pct: null, temperature_max_c: 32, temperature_min_c: 22, eto_mm: 4.1, vent_max_ms: 3, humidite_relative_pct: 70 }],
    source: { nom: "MET Norway" },
  };

  test("sans adresse configurée : erreur claire", () => {
    const avant = process.env.PERCEPTION_URL;
    delete process.env.PERCEPTION_URL;
    expect(() => new ClientPerception()).toThrow(ErreurPerception);
    if (avant !== undefined) process.env.PERCEPTION_URL = avant;
  });

  test("envoie la clé et valide la réponse", async () => {
    const appels: Array<{ url: string; init?: RequestInit }> = [];
    const fetcher = (async (url: string, init?: RequestInit) => {
      appels.push({ url, init });
      return new Response(JSON.stringify(reponseMeteo), { status: 200 });
    }) as unknown as typeof fetch;
    const client = new ClientPerception({ url: "http://perception/", cle: "cle-de-test", fetch: fetcher });
    const m = await client.meteo({ type: "Point", coordinates: [0.65, 6.87] });
    expect(m.jours[0].pluie_mm).toBe(4);
    expect(appels[0].url).toBe("http://perception/meteo");
    expect((appels[0].init?.headers as Record<string, string>)["x-cle-perception"]).toBe("cle-de-test");
  });

  test("traduit les erreurs du service et rejette une réponse mal formée", async () => {
    const avec = (status: number, corps: unknown) =>
      new ClientPerception({ url: "http://p", fetch: (async () => new Response(JSON.stringify(corps), { status })) as unknown as typeof fetch });
    await expect(avec(422, { detail: "La parcelle dépasse 2000 ha." }).sol(carre(0, 0, 10))).rejects.toMatchObject({ code: "invalide", message: "La parcelle dépasse 2000 ha." });
    await expect(avec(503, {}).sol(carre(0, 0, 10))).rejects.toMatchObject({ code: "indisponible" });
    const erreur = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(avec(200, { jours: "non" }).meteo({ type: "Point", coordinates: [0, 0] })).rejects.toMatchObject({ code: "indisponible" });
    erreur.mockRestore();
  });

  test("service injoignable : message simple", async () => {
    const client = new ClientPerception({ url: "http://p", fetch: (async () => Promise.reject(new TypeError("fetch failed"))) as unknown as typeof fetch });
    await expect(client.climat(carre(0, 0, 10))).rejects.toMatchObject({ code: "indisponible", message: "Le service des données du terrain ne répond pas." });
  });
});
