/** @jest-environment node */
import crypto from "node:crypto";
import { POST as postCommande } from "@/app/api/marche/commandes/route";
import { POST as postSandboxConfirm } from "@/app/api/marche/paiements/sandbox-confirm/route";
import { POST as postWebhook } from "@/app/api/marche/paiements/webhook/route";
import { hasherOtpReception, verifierOtpReception } from "../sequestre";

describe("flux complet paiement UEMOA + séquestre + webhook + OTP", () => {
  const prevSecret = process.env.MARCHE_WEBHOOK_SECRET;
  const prevFedaEnv = process.env.FEDAPAY_ENV;

  const prevSimule = process.env.MARCHE_PAIEMENT_SIMULE;

  beforeEach(() => {
    process.env.MARCHE_PAIEMENT_SIMULE = "1";
  });

  afterEach(() => {
    process.env.MARCHE_WEBHOOK_SECRET = prevSecret;
    process.env.FEDAPAY_ENV = prevFedaEnv;
    process.env.MARCHE_PAIEMENT_SIMULE = prevSimule;
  });

  it("refuse la simulation tant qu'elle n'est pas activée explicitement", async () => {
    delete process.env.MARCHE_PAIEMENT_SIMULE;
    const res = await postSandboxConfirm(
      new Request("https://cultiso.test/api/marche/paiements/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referenceCommande: "#CLT-2026-8801", agregateur: "fedapay", montantFcfa: 32000 }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("crée une commande Côte d'Ivoire (PayDunya) -> confirme en Sandbox -> vérifie l'OTP réception", async () => {
    const resCmd = await postCommande(
      new Request("https://cultiso.test/api/marche/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientNom: "Restaurant Abidjan Plateau",
          clientTelephone: "+225 07 11 22 33 44",
          pays: "CI",
          adresseLivraison: "Abidjan · Cocody",
          modeLogistique: "express_24h",
          modePaiement: "acompte_30_solde",
          operateurMobileMoney: "Wave CI",
          lignes: [
            {
              offreId: "off-tilapia",
              boutiqueId: "ferme-bouake",
              titre: "Tilapia frais calibré",
              quantite: 30,
              poidsTotalKg: 1,
              prixUnitaireFcfa: 2400,
              consigneMontantFcfa: 0,
              chaineFroidRequise: true,
              animauxVifs: false,
            },
          ],
        }),
      }),
    );

    expect(resCmd.status).toBe(201);
    const cmd = (await resCmd.json()) as {
      reference: string;
      acompteFcfa: number;
      paiement: { agregateur: string; mode: string; lienPaiementUrl: string } | null;
      sousCommandes: Array<{ referenceLot: string; codeOtpReception: string }>;
    };
    expect(cmd.paiement?.agregateur).toBe("paydunya");
    expect(cmd.paiement?.mode).toBe("sandbox_local");
    expect(cmd.sousCommandes).toHaveLength(1);

    // Confirmation sandbox Mobile Money
    const resConfirm = await postSandboxConfirm(
      new Request("https://cultiso.test/api/marche/paiements/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCommande: cmd.reference,
          agregateur: cmd.paiement?.agregateur,
          montantFcfa: cmd.acompteFcfa,
        }),
      }),
    );
    expect(resConfirm.status).toBe(200);
    const bodyConfirm = (await resConfirm.json()) as {
      ok: boolean;
      statutPaiement: string;
      agregateur: string;
    };
    expect(bodyConfirm.ok).toBe(true);
    expect(bodyConfirm.statutPaiement).toBe("paye_sequestre");
    expect(bodyConfirm.agregateur).toBe("paydunya");

    // Vérification OTP côté livreur
    const lot = cmd.sousCommandes[0];
    const hash = hasherOtpReception(lot.referenceLot, lot.codeOtpReception);
    expect(
      verifierOtpReception({
        referenceLot: lot.referenceLot,
        codeSaisi: lot.codeOtpReception,
        codeHashAttendu: hash,
      }),
    ).toBe(true);
  });

  it("valide un webhook FedaPay signé HMAC-SHA256 et bloque sandbox-confirm en mode live", async () => {
    process.env.MARCHE_WEBHOOK_SECRET = "secret-test-cultiso-ci-tg";
    const payload = JSON.stringify({
      id: "evt_fedapay_live_1",
      status: "approved",
      amount: 32000,
      custom_metadata: { referenceCommande: "#CLT-2026-8801" },
    });
    const signature = crypto
      .createHmac("sha256", process.env.MARCHE_WEBHOOK_SECRET)
      .update(payload)
      .digest("hex");

    const resHook = await postWebhook(
      new Request("https://cultiso.test/api/marche/paiements/webhook?agregateur=fedapay", {
        method: "POST",
        headers: { "x-fedapay-signature": signature },
        body: payload,
      }),
    );
    expect(resHook.status).toBe(200);
    const bodyHook = (await resHook.json()) as { ok: boolean; statutPaiement: string };
    expect(bodyHook.ok).toBe(true);
    expect(bodyHook.statutPaiement).toBe("paye_sequestre");

    process.env.FEDAPAY_ENV = "live";
    const resBloque = await postSandboxConfirm(
      new Request("https://cultiso.test/api/marche/paiements/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCommande: "#CLT-2026-8801",
          agregateur: "fedapay",
          montantFcfa: 32000,
        }),
      }),
    );
    expect(resBloque.status).toBe(403);
  });
});
