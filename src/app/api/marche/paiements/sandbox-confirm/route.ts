// POST /api/marche/paiements/sandbox-confirm : simulation contrôlée de confirmation Mobile Money (uniquement hors mode Live).
import crypto from "node:crypto";
import { z } from "zod";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  normaliserWebhookPaiement,
  verifierSignatureWebhook,
} from "@/lib/marche/paiement-agregateur";
import { creerClientMarcheService } from "@/lib/marche/serveur";
import type { AgregateurPaiementId } from "@/lib/marche/types";

const schemaSandboxConfirm = z.object({
  referenceCommande: z.string().min(4).max(40),
  agregateur: z.enum(["fedapay", "paydunya", "paygate", "kkiapay", "cinetpay", "manuel"]).default("fedapay"),
  montantFcfa: z.number().int().min(100),
});

export async function POST(req: Request): Promise<Response> {
  // Fermée par défaut : la route écrit avec la clé du serveur, sans compte. Elle ne s'ouvre que sur un poste
  // d'essai qui pose MARCHE_PAIEMENT_SIMULE=1, jamais en production ni en mode Live.
  if (process.env.MARCHE_PAIEMENT_SIMULE !== "1" || process.env.FEDAPAY_ENV === "live") {
    return json({ error: "La simulation de paiement est désactivée." }, 403);
  }

  const corps = await lireCorps(req);
  const parsed = schemaSandboxConfirm.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Paramètres de confirmation sandbox invalides.", details: parsed.error.flatten() }, 400);
  }

  const { referenceCommande, agregateur, montantFcfa } = parsed.data;
  const eventId = `sandbox_evt_${Date.now().toString(36)}`;
  const payloadBrut = JSON.stringify({
    id: eventId,
    status: "approved",
    amount: montantFcfa,
    custom_metadata: { referenceCommande },
  });

  // Vérification cryptographique interne avec le même protocole HMAC que le webhook réel
  const secretSandbox = process.env.MARCHE_WEBHOOK_SECRET || "cultiso-sandbox-webhook-dev";
  const sig = crypto.createHmac("sha256", secretSandbox).update(payloadBrut).digest("hex");
  const signatureOk = verifierSignatureWebhook({
    corpsBrut: payloadBrut,
    signatureRecue: `sha256=${sig}`,
    secretEnv: secretSandbox,
  });

  const evt = normaliserWebhookPaiement(
    agregateur as AgregateurPaiementId,
    JSON.parse(payloadBrut) as Record<string, unknown>,
  );
  if (!signatureOk || !evt) {
    return json({ error: "Échec de validation interne du webhook sandbox." }, 500);
  }

  const service = creerClientMarcheService();
  let persiste = false;
  if (service) {
    const { error } = await service
      .schema("marche")
      .from("commandes")
      .update({ statut_paiement: evt.statutPaiement })
      .eq("reference", evt.referenceCommande);
    persiste = !error;
  }

  return json({
    ok: true,
    mode: "sandbox_local",
    agregateur: evt.agregateur,
    eventId: evt.eventId,
    referenceCommande: evt.referenceCommande,
    statutPaiement: evt.statutPaiement,
    montantFcfa: evt.montantFcfa,
    persiste,
  });
}
