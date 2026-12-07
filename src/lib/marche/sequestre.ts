/**
 * Moteur serveur Séquestre & Preuve de Réception OTP (avec `node:crypto`).
 * Ré-exporte les calculs purs depuis `./calculs`.
 */
import crypto from "node:crypto";

export {
  calculerComparatifBordChamp,
  calculerFraisLivraison,
  calculerRepartitionSequestre,
  recalculerMontantPeseeReelle,
} from "./calculs";

export function genererOtpReception(referenceLot: string): { codeClair: string; codeHash: string } {
  const nombre = crypto.randomInt(100000, 999999);
  const codeClair = String(nombre);
  return { codeClair, codeHash: hasherOtpReception(referenceLot, codeClair) };
}

export function hasherOtpReception(referenceLot: string, codeClair: string): string {
  const sel = process.env.MARCHE_OTP_SALT || "cultiso-marche-otp-v1";
  return crypto
    .createHash("sha256")
    .update(`${sel}:${referenceLot.trim().toUpperCase()}:${codeClair.trim()}`)
    .digest("hex");
}

export function verifierOtpReception(params: {
  referenceLot: string;
  codeSaisi: string;
  codeHashAttendu: string;
}): boolean {
  const calcule = hasherOtpReception(params.referenceLot, params.codeSaisi);
  const a = Buffer.from(calcule, "hex");
  const b = Buffer.from(params.codeHashAttendu, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
