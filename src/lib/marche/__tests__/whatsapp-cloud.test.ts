/** @jest-environment node */
import { GET as getVerify, POST as postCloud } from "@/app/api/marche/whatsapp-cloud/route";

describe("API WhatsApp Cloud Point A & Cultisia OrderAgent", () => {
  it("valide le challenge Meta webhook et rejette les jetons invalides", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "cultiso-whatsapp-verify-dev";
    const ok = await getVerify(
      new Request(
        "https://cultiso.test/api/marche/whatsapp-cloud?hub.mode=subscribe&hub.verify_token=cultiso-whatsapp-verify-dev&hub.challenge=123456",
      ),
    );
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe("123456");

    const ko = await getVerify(
      new Request(
        "https://cultiso.test/api/marche/whatsapp-cloud?hub.mode=subscribe&hub.verify_token=mauvais&hub.challenge=123456",
      ),
    );
    expect(ko.status).toBe(403);
  });

  it("extrait un message Cloud API entrant via Cultisia OrderAgent", async () => {
    const res = await postCloud(
      new Request("https://cultiso.test/api/marche/whatsapp-cloud", {
        method: "POST",
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    messages: [{ from: "22890123456", text: { body: "120 poulets prêts à Agoè 3500 FCFA" } }],
                  },
                },
              ],
            },
          ],
        }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      traite: boolean;
      ficheExtraite: { categorie: string; prixFcfaKg: number };
    };
    expect(body.ok).toBe(true);
    expect(body.traite).toBe(true);
    expect(body.ficheExtraite.categorie).toBe("elevage");
    expect(body.ficheExtraite.prixFcfaKg).toBe(3500);
  });
});
