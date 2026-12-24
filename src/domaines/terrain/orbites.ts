/**
 * Les orbites diffusées par les satellites GPS, Galileo et BeiDou, pour le tour précis de l'application Android.
 * Le fichier public du jour pèse plusieurs mégaoctets ; le téléphone n'en reçoit que les orbites encore valables.
 */
import { ErreurTerrain } from "./service";

/** Même ordre que `Ephemeris.fromJson` sur Android. */
export type Orbite = [string, ...number[]];
const SEMAINE = 604800;
const JOUR = 86400;
const EPOQUE_GPS = Date.UTC(1980, 0, 6) / 1000;
const AGE_MAX_S = 4 * 3600;

const nombre = (l: string, i: number) => Number(l.slice(4 + 19 * i, 23 + 19 * i).trim().replace(/[Dd]/, "E") || 0);

/** Lit un fichier de navigation RINEX 3. [t] : secondes GPS ; ne garde, par satellite, que l'orbite la plus proche. */
export function lireRinexNav(texte: string, t: number): Orbite[] {
  const lignes = texte.slice(texte.indexOf("END OF HEADER")).split("\n");
  const garde = new Map<string, { ecart: number; o: Orbite }>();
  for (let k = 1; k + 7 < lignes.length; k++) {
    const m = /^([GEC])([ \d]\d) (\d{4}) ([ \d]\d) ([ \d]\d) ([ \d]\d) ([ \d]\d) ([ \d]\d)/.exec(lignes[k]);
    if (!m) continue;
    const [systeme, id] = [m[1], Number(m[2])];
    if (systeme === "C" && (id <= 5 || id >= 59)) continue;
    const l = lignes.slice(k, k + 8);
    // L'horloge de BeiDou retarde de 14 secondes sur GPS.
    const decalage = systeme === "C" ? 14 : 0;
    const toc = Date.UTC(Number(m[3]), Number(m[4]) - 1, Number(m[5]), Number(m[6]), Number(m[7]), Number(m[8])) / 1000 - EPOQUE_GPS + decalage;
    const toeSemaine = nombre(l[3], 0);
    const toe = toeSemaine + decalage + SEMAINE * Math.round((toc - toeSemaine - decalage) / SEMAINE);
    const ecart = Math.abs(toe - t);
    if (ecart > AGE_MAX_S || nombre(l[6], 1) !== 0) continue;
    const cle = systeme + id;
    if ((garde.get(cle)?.ecart ?? Infinity) <= ecart) continue;
    const h = (i: number) => Number(l[0].slice(23 + 19 * i, 42 + 19 * i).trim().replace(/[Dd]/, "E"));
    const o: Orbite = [systeme, id, toe, toeSemaine, toc, h(0), h(1), h(2),
      nombre(l[2], 3), nombre(l[2], 1), nombre(l[4], 0), nombre(l[3], 2), nombre(l[4], 2), nombre(l[1], 3), nombre(l[1], 2), nombre(l[4], 3), nombre(l[5], 0),
      nombre(l[2], 0), nombre(l[2], 2), nombre(l[4], 1), nombre(l[1], 1), nombre(l[3], 1), nombre(l[3], 3)];
    if (o.slice(1).every((v) => Number.isFinite(v))) garde.set(cle, { ecart, o });
  }
  return [...garde.values()].map((g) => g.o);
}

/** Le fichier mondial du jour, tenu par l'agence allemande de cartographie (BKG) pour le service international GNSS (IGS). */
export function adresseFichier(jour: Date): string {
  const annee = jour.getUTCFullYear();
  const n = String(Math.floor((jour.getTime() - Date.UTC(annee, 0, 1)) / (JOUR * 1000)) + 1).padStart(3, "0");
  return `https://igs.bkg.bund.de/root_ftp/IGS/BRDC/${annee}/${n}/BRDC00WRD_S_${annee}${n}0000_01D_MN.rnx.gz`;
}

let memoire: { le: number; orbites: Orbite[] } | null = null;

export async function orbites(maintenant = new Date(), chercher: typeof fetch = fetch): Promise<{ orbites: Orbite[] }> {
  if (memoire && Math.abs(maintenant.getTime() - memoire.le) < 1_800_000) return { orbites: memoire.orbites };
  const t = maintenant.getTime() / 1000 - EPOQUE_GPS + 18;
  const lire = async (jour: Date) => {
    const r = await chercher(adresseFichier(jour), { signal: AbortSignal.timeout(20000) });
    if (!r.ok || !r.body) return [];
    return lireRinexNav(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text(), t);
  };
  let lues = await lire(maintenant).catch(() => []);
  // Peu après minuit, le fichier du jour est presque vide : celui de la veille complète.
  if (lues.length < 40) {
    const connus = new Set(lues.map((o) => `${o[0]}${o[1]}`));
    lues = [...lues, ...(await lire(new Date(maintenant.getTime() - JOUR * 1000)).catch(() => [])).filter((o) => !connus.has(`${o[0]}${o[1]}`))];
  }
  if (lues.length === 0) throw new ErreurTerrain("Les orbites des satellites sont introuvables pour l'instant.", "introuvable");
  memoire = { le: maintenant.getTime(), orbites: lues };
  return { orbites: lues };
}
