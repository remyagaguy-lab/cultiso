/** @jest-environment node */
import crypto from "node:crypto";
import {
  choisirAgregateurParPays,
  initialiserLienPaiementUemoa,
  normaliserWebhookPaiement,
  verifierSignatureWebhook,
} from "../paiement-agregateur";

describe("adaptateur paiement UEMOA & webhooks signés", () => {
  it("sélectionne l'agrégateur adapté par pays et fonctionne en sandbox local sans clé secrète", async () => {
    expect(choisirAgregateurParPays("TG")).toBe("fedapay");
    expect(choisirAgregateurParPays("CI")).toBe("paydunya");
    expect(choisirAgregateurParPays("GN")).toBe("cinetpay");

    const rep = await initialiserLienPaiementUemoa({
      referenceCommande: "#CLT-2026-4401",
      montantFcfa: 45000,
      pays: "TG",
      clientNom: "Afi Mensah",
      clientTelephone: "+22890112233",
      description: "Lot poulets + maïs",
      callbackUrl: "https://cultiso.com/marche/suivi",
    });
    expect(rep.mode).toBe("sandbox_local");
    expect(rep.agregateur).toBe("fedapay");
    expect(rep.lienPaiementUrl).toContain("/marche/suivi?");
  });

  it("valide strictement la signature HMAC-SHA256 et normalise le payload webhook", () => {
    const secret = "test-secret-cultiso-webhook";
    const payload = JSON.stringify({
      id: "evt_901",
      status: "approved",
      amount: 45000,
      custom_metadata: { referenceCommande: "#CLT-2026-4401" },
    });
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    expect(verifierSignatureWebhook({ corpsBrut: payload, signatureRecue: sig, secretEnv: secret })).toBe(true);
    expect(
      verifierSignatureWebhook({ corpsBrut: payload, signatureRecue: `sha256=${sig}`, secretEnv: secret }),
    ).toBe(true);
    expect(
      verifierSignatureWebhook({ corpsBrut: payload, signatureRecue: "deadbeef", secretEnv: secret }),
    ).toBe(false);

    const evt = normaliserWebhookPaiement("fedapay", JSON.parse(payload) as Record<string, unknown>);
    expect(evt).toEqual({
      agregateur: "fedapay",
      eventId: "evt_901",
      referenceCommande: "#CLT-2026-4401",
      statutPaiement: "paye_sequestre",
      montantFcfa: 45000,
    });
  });
});
