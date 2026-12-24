/** @jest-environment node */
import { gzipSync } from "node:zlib";
import { adresseFichier, lireRinexNav, orbites } from "../orbites";

const n = (v: number) => {
  const [m, e] = v.toExponential(12).split("e");
  return `${m}D${Number(e) < 0 ? "-" : "+"}${String(Math.abs(Number(e))).padStart(2, "0")}`.padStart(19);
};
/** 24 décembre 2026, 12 h 00 en heure GPS : semaine 2450, jeudi. */
const T = Date.UTC(2026, 11, 24, 12) / 1000 - Date.UTC(1980, 0, 6) / 1000;
const TOE = T % 604800;
const bloc = (sat: string, h: string, toe: number, sante = 0) =>
  [
    `${sat} 2026 12 24 ${h} 00 00${[1e-5, 2e-12, 0].map(n).join("")}`,
    ...[[77, 20, 4.5e-9, 1.25], [1e-6, 0.0123, 5e-6, 5153.6], [toe, 5e-8, -2.5, -7e-8], [0.96, 220, 0.4, -8e-9], [2e-10, 1, 2450, 0], [2, sante, 0, 77], [toe - 7200, 4, 0, 0]].map((l) => `    ${l.map(n).join("")}`),
  ].join("\n");
const entete = "     3.04           N: GNSS NAV DATA    M: MIXED            RINEX VERSION / TYPE\n                                                            END OF HEADER\n";
const fichier = entete + [bloc("G07", "12", TOE), bloc("G07", "08", TOE - 14400), bloc("G09", "12", TOE, 1), bloc("E11", "12", TOE), bloc("C03", "12", TOE), bloc("C21", "12", TOE - 0)].join("\n") + "\n";

it("garde l'orbite la plus fraîche, écarte un satellite en panne et les BeiDou fixes", () => {
  const o = lireRinexNav(fichier, T);
  expect(o.map((x) => `${x[0]}${x[1]}`)).toEqual(["G7", "E11", "C21"]);
  // système, numéro, toe, toe dans la semaine, toc, af0…, racine de a, e, i0, Ω0, ω, M0, Δn, Ω point, i point, Cuc, Cus, Crc, Crs, Cic, Cis
  expect(o[0]).toEqual(["G", 7, T, TOE, T, 1e-5, 2e-12, 0, 5153.6, 0.0123, 0.96, -2.5, 0.4, 1.25, 4.5e-9, -8e-9, 2e-10, 1e-6, 5e-6, 220, 20, 5e-8, -7e-8]);
  expect(o[2][2]).toBe(T + 14);
  expect(lireRinexNav(fichier, T + 5 * 3600)).toEqual([]);
});

it("va chercher la veille quand le fichier du jour est presque vide", async () => {
  expect(adresseFichier(new Date("2026-12-24T01:00:00Z"))).toContain("/2026/358/BRDC00WRD_S_20263580000_01D_MN.rnx.gz");
  const appels: string[] = [];
  const chercher = (async (u: string) => {
    appels.push(u);
    return u.includes("358") ? new Response(null, { status: 404 }) : new Response(gzipSync(fichier));
  }) as unknown as typeof fetch;
  const r = await orbites(new Date("2026-12-24T12:00:00Z"), chercher);
  expect(appels).toHaveLength(2);
  expect(r.orbites).toHaveLength(3);
});
