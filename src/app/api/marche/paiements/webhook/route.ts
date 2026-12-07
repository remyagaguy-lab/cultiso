// POST /api/marche/paiements/webhook : réception sécurisée et idempotente des webhooks FedaPay / PayDunya.
import { json } from "@/modules/cultiplan/http";
import {
  normaliserWebhookPaiement,
  verifierSignatureWebhook,
} from "@/lib/marche/paiement-agregateur";
import { creerClientMarcheService } from "@/lib/marche/serveur";
import type { AgregateurPaiementId } from "@/lib/marche/types";

export async function POST(req: Request): Promise<Response> {
  const corpsBrut = await req.text();
  const signature =
    req.headers.get("x-fedapay-signature") ??
    req.headers.get("x-cultiso-signature") ??
    req.headers.get("x-paydunya-signature");

  if (!verifierSignatureWebhook({ corpsBrut, signatureRecue: signature })) {
    return json({ error: "Signature webhook invalide ou secret absent." }, 401);
  }

  let corps: Record<string, unknown>;
  try {
    corps = JSON.parse(corpsBrut) as Record<string, unknown>;
  } catch {
    return json({ error: "Payload JSON invalide." }, 400);
  }

  const agregateurBrut = new URL(req.url).searchParams.get("agregateur") ?? "fedapay";
  const agregateur = (
    ["fedapay", "paydunya", "paygate", "kkiapay", "cinetpay"].includes(agregateurBrut)
      ? agregateurBrut
      : "fedapay"
  ) as AgregateurPaiementId;

  const evt = normaliserWebhookPaiement(agregateur, corps);
  if (!evt) {
    return json({ error: "Événement webhook incomplet (id ou référence manquant)." }, 400);
  }

  const service = creerClientMarcheService();
  if (service) {
    const { data: existant } = await service
      .schema("marche")
      .from("paiements_webhooks_log")
      .select("id")
      .eq("agregateur", evt.agregateur)
      .eq("event_id", evt.eventId)
      .maybeSingle();

    if (existant) {
      return json({ ok: true, doublon: true, eventId: evt.eventId });
    }

    await service.schema("marche").from("paiements_webhooks_log").insert({
      agregateur: evt.agregateur,
      event_id: evt.eventId,
      type_evenement: evt.statutPaiement,
      statut_traitement: "traite",
      payload: corps,
    });

    await service
      .schema("marche")
      .from("commandes")
      .update({ statut_paiement: evt.statutPaiement })
      .eq("reference", evt.referenceCommande);
  }

  return json({
    ok: true,
    doublon: false,
    agregateur: evt.agregateur,
    referenceCommande: evt.referenceCommande,
    statutPaiement: evt.statutPaiement,
  });
}
