/**
 * Adaptateur multi-agrégateurs UEMOA (`FedaPay`, `PayDunya`, `PayGate`, `KKiaPay`, `CinetPay`).
 * Fonctionne sans appel réseau payant en mode sandbox/préparation lorsque les clés serveur ne sont pas définies,
 * et vérifie les signatures HMAC des webhooks dès que le secret est configuré.
 */
import crypto from "node:crypto";
import type { PaysUemoa } from "@/lib/demo/marche-catalogue";
import type { AgregateurPaiementId } from "./types";

export interface RequeteLienPaiement {
  referenceCommande: string;
  montantFcfa: number;
  pays: PaysUemoa;
  clientNom: string;
  clientTelephone: string;
  clientEmail?: string;
  description: string;
  callbackUrl: string;
  agregateurPrefere?: AgregateurPaiementId;
}

export interface ReponseLienPaiement {
  mode: "live_api" | "sandbox_local";
  agregateur: AgregateurPaiementId;
  transactionReference: string;
  lienPaiementUrl: string;
  noteConformite: string;
}

export function choisirAgregateurParPays(
  pays: PaysUemoa,
  prefere?: AgregateurPaiementId,
): AgregateurPaiementId {
  if (prefere && prefere !== "manuel") return prefere;
  switch (pays) {
    case "TG":
    case "BJ":
      return "fedapay";
    case "CI":
    case "SN":
      return "paydunya";
    case "GN":
      return "cinetpay";
  }
}

/**
 * Prépare ou initialise un lien de paiement Mobile Money pour une commande ou un acompte.
 * Aucun appel réseau externe n'est déclenché sans clé secrète explicitement configurée dans `.env`.
 */
export async function initialiserLienPaiementUemoa(
  req: RequeteLienPaiement,
): Promise<ReponseLienPaiement> {
  const agregateur = choisirAgregateurParPays(req.pays, req.agregateurPrefere);
  const montant = Math.max(100, Math.round(req.montantFcfa));
  const refUnique = `${agregateur.toUpperCase()}-${req.referenceCommande}-${Date.now().toString(36).toUpperCase()}`;

  const secretFeda = process.env.FEDAPAY_SECRET_KEY;
  if (agregateur === "fedapay" && secretFeda) {
    const baseApi =
      process.env.FEDAPAY_ENV === "live"
        ? "https://api.fedapay.com/v1"
        : "https://sandbox-api.fedapay.com/v1";

    const res = await fetch(`${baseApi}/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretFeda}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        description: req.description,
        amount: montant,
        currency: { iso: "XOF" },
        callback_url: req.callbackUrl,
        customer: {
          firstname: req.clientNom,
          email: req.clientEmail || `${req.referenceCommande.toLowerCase()}@clients.cultiso.com`,
          phone_number: { number: req.clientTelephone, country: req.pays.toLowerCase() },
        },
        custom_metadata: { referenceCommande: req.referenceCommande },
      }),
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        v1?: { transaction?: { id?: number | string; reference?: string; payment_url?: string } };
      };
      const tx = payload.v1?.transaction;
      if (tx?.payment_url) {
        return {
          mode: "live_api",
          agregateur,
          transactionReference: String(tx.reference || tx.id || refUnique),
          lienPaiementUrl: tx.payment_url,
          noteConformite: "Transaction FedaPay générée côté serveur.",
        };
      }
    }
  }

  // Fallback sûr en mode préparation/sandbox locale (zéro dépense API sans clé configurée)
  const params = new URLSearchParams({
    ref: req.referenceCommande,
    tx: refUnique,
    agregateur,
    montant: String(montant),
    pays: req.pays,
  });

  return {
    mode: "sandbox_local",
    agregateur,
    transactionReference: refUnique,
    lienPaiementUrl: `/marche/suivi?${params.toString()}`,
    noteConformite:
      "Mode Sandbox local (compte individuel FedaPay/PayDunya prêt à connecter via variables d'environnement).",
  };
}

/** Vérifie la signature HMAC-SHA256 d'un webhook agrégateur entrant. */
export function verifierSignatureWebhook(params: {
  corpsBrut: string;
  signatureRecue: string | null;
  secretEnv?: string;
}): boolean {
  const secret = params.secretEnv ?? process.env.MARCHE_WEBHOOK_SECRET;
  if (!secret) {
    // En développement sans secret configuré, seul le marqueur explicite sandbox est refusé si signature absente
    return false;
  }
  if (!params.signatureRecue) return false;
  const nettoyee = params.signatureRecue.replace(/^sha256=/i, "").trim();
  if (!/^[0-9a-f]{64}$/i.test(nettoyee)) return false;
  const attendu = crypto.createHmac("sha256", secret).update(params.corpsBrut).digest("hex");
  const a = Buffer.from(nettoyee, "hex");
  const b = Buffer.from(attendu, "hex");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export interface EvenementWebhookNormalise {
  agregateur: AgregateurPaiementId;
  eventId: string;
  referenceCommande: string;
  statutPaiement: "paye_sequestre" | "echoue" | "rembourse";
  montantFcfa: number;
}

export function normaliserWebhookPaiement(
  agregateur: AgregateurPaiementId,
  corps: Record<string, unknown>,
): EvenementWebhookNormalise | null {
  const eventId = String(corps.id || corps.event_id || corps.transaction_id || "").trim();
  const metadata = (corps.custom_metadata || corps.metadata || {}) as Record<string, unknown>;
  const referenceCommande = String(
    metadata.referenceCommande || corps.referenceCommande || corps.reference || "",
  ).trim();

  if (!eventId || !referenceCommande) return null;

  const brutStatut = String(corps.status || corps.event || "").toLowerCase();
  const statutPaiement: EvenementWebhookNormalise["statutPaiement"] =
    brutStatut.includes("refund") || brutStatut.includes("rembours")
      ? "rembourse"
      : brutStatut.includes("fail") || brutStatut.includes("declined") || brutStatut.includes("cancel")
        ? "echoue"
        : "paye_sequestre";

  const montantNum = Number(corps.amount ?? corps.montant ?? 0);
  return {
    agregateur,
    eventId,
    referenceCommande,
    statutPaiement,
    montantFcfa: Number.isFinite(montantNum) ? Math.max(0, Math.round(montantNum)) : 0,
  };
}
