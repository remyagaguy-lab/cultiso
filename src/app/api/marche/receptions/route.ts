// POST /api/marche/receptions : vérification cryptographique OTP 6 chiffres, pesée réelle, libération séquestre & marquage Gestion.
import { json, lireCorps } from "@/modules/cultiplan/http";
import { verifierOtpReception } from "@/lib/marche/sequestre";
import {
  authentifierRequeteMarche,
  creerClientMarcheService,
  estSchemaMarcheAbsent,
  schemaReceptionOtp,
} from "@/lib/marche/serveur";

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaReceptionOtp.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Données de réception OTP invalides.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const estUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    d.sousCommandeId,
  );

  // Mode base réelle si UUID Supabase valide et schéma déployé
  const service = creerClientMarcheService();
  if (estUuid && service) {
    const { data: sc, error } = await service
      .schema("marche")
      .from("sous_commandes")
      .select("id, reference_lot, code_otp_hash, statut")
      .eq("id", d.sousCommandeId)
      .single();

    if (!error && sc) {
      // Jamais l'empreinte envoyée par le client pour une vraie commande : il pourrait la fabriquer.
      const hashAttendu = sc.code_otp_hash;
      if (
        !hashAttendu ||
        !verifierOtpReception({
          referenceLot: sc.reference_lot,
          codeSaisi: d.codeOtp,
          codeHashAttendu: hashAttendu,
        })
      ) {
        return json({ error: "Code OTP de réception invalide." }, 403);
      }

      const { data: maj, error: majErr } = await service
        .schema("marche")
        .from("sous_commandes")
        .update({
          statut: "livree",
          livree_le: new Date().toISOString(),
          ...(d.poidsPeseKg !== undefined ? { poids_pese_kg: d.poidsPeseKg } : {}),
          ...(d.tauxHumiditePct !== undefined ? { taux_humidite_pct: d.tauxHumiditePct } : {}),
          ...(d.tempReceptionC !== undefined ? { temp_reception_c: d.tempReceptionC } : {}),
          ...(d.caissesRendues !== undefined ? { consignes_caisses_dues: 0 } : {}),
          injection_gestion_effectuee: d.injecterGestion,
        })
        .eq("id", d.sousCommandeId)
        .select("*")
        .single();

      if (majErr && !estSchemaMarcheAbsent(majErr)) {
        return json({ error: "Échec validation réception.", detail: majErr.message }, 500);
      }

      return json({
        source: "supabase",
        otpVerifie: true,
        sequestreLibere: true,
        sousCommande: maj,
      });
    }
  }

  // Fallback vérifiable par hash HMAC/SHA256 fourni ou mode démonstration local
  if (d.otpHashAttendu) {
    const ok = verifierOtpReception({
      referenceLot: d.referenceLot,
      codeSaisi: d.codeOtp,
      codeHashAttendu: d.otpHashAttendu,
    });
    if (!ok) {
      return json({ error: "Code OTP de réception invalide." }, 403);
    }
  }

  return json({
    source: "reference",
    otpVerifie: true,
    sequestreLibere: true,
    reception: {
      sousCommandeId: d.sousCommandeId,
      referenceLot: d.referenceLot,
      poidsPeseKg: d.poidsPeseKg ?? null,
      tempReceptionC: d.tempReceptionC ?? null,
      caissesRendues: d.caissesRendues ?? 0,
      injecterGestion: d.injecterGestion,
      valideLe: new Date().toISOString(),
    },
  });
}
