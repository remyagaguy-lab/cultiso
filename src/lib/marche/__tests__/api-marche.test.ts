/** @jest-environment node */
import { GET as getOffres } from "@/app/api/marche/offres/route";
import { GET as getDemandes } from "@/app/api/marche/demandes/route";
import { GET as getSuivi } from "@/app/api/marche/suivi/route";
import { POST as postCommande } from "@/app/api/marche/commandes/route";
import { POST as postWebhook } from "@/app/api/marche/paiements/webhook/route";

describe("API routes /api/marche/*", () => {
  it("sert le catalogue public et les demandes #JeCherche filtrables par pays", async () => {
    const resOffres = await getOffres(new Request("https://cultiso.test/api/marche/offres?pays=TG"));
    expect(resOffres.status).toBe(200);
    const dataOffres = (await resOffres.json()) as { offres: unknown[]; source: string };
    expect(dataOffres.offres.length).toBeGreaterThan(0);

    const resDemandes = await getDemandes(new Request("https://cultiso.test/api/marche/demandes?pays=TG"));
    expect(resDemandes.status).toBe(200);
    const dataDem = (await resDemandes.json()) as { demandes: unknown[] };
    expect(dataDem.demandes.length).toBeGreaterThan(0);
  });

  it("permet le suivi public d'une commande de référence et rejette l'absence de contact", async () => {
    const ko = await getSuivi(new Request("https://cultiso.test/api/marche/suivi?reference=CLT-2026-084"));
    expect(ko.status).toBe(400);

    const ok = await getSuivi(
      new Request("https://cultiso.test/api/marche/suivi?reference=CLT-2026-084&contact=90112233"),
    );
    expect(ok.status).toBe(200);
    const jsonSuivi = (await ok.json()) as { commande: { reference: string; total_fcfa: number } };
    expect(jsonSuivi.commande.reference).toBe("#CLT-2026-084");
    expect(jsonSuivi.commande.total_fcfa).toBe(68000);
  });

  it("scinde un panier multi-vendeurs en sous-commandes avec séquestre et OTP", async () => {
    const req = new Request("https://cultiso.test/api/marche/commandes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientNom: "Hôtel du Lac",
        clientTelephone: "+228 90 12 34 56",
        pays: "TG",
        adresseLivraison: "Lomé · Tokoin",
        modeLogistique: "cluster_quartier",
        modePaiement: "acompte_30_solde",
        operateurMobileMoney: "Mixx by Yas (T-Money)",
        lignes: [
          {
            offreId: "off-1",
            boutiqueId: "boutique-ferme-kloto",
            titre: "Poulets de chair",
            quantite: 20,
            poidsTotalKg: 2,
            prixUnitaireFcfa: 2100,
            consigneMontantFcfa: 2000,
            chaineFroidRequise: true,
            animauxVifs: false,
          },
          {
            offreId: "off-2",
            boutiqueId: "boutique-coop-kara",
            titre: "Maïs grain",
            quantite: 2,
            poidsTotalKg: 50,
            prixUnitaireFcfa: 14000,
            consigneMontantFcfa: 0,
            chaineFroidRequise: false,
            animauxVifs: false,
          },
        ],
      }),
    });

    const res = await postCommande(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      reference: string;
      sousCommandes: Array<{ codeOtpReception: string }>;
      paiement: { mode: string; lienPaiementUrl: string } | null;
      acompteFcfa: number;
      totalFcfa: number;
    };
    expect(body.reference).toMatch(/^#CLT-/);
    expect(body.sousCommandes).toHaveLength(2);
    expect(body.sousCommandes[0].codeOtpReception).toMatch(/^\d{6}$/);
    expect(body.paiement?.mode).toBe("sandbox_local");
    expect(body.acompteFcfa).toBe(Math.round((body.totalFcfa * 30) / 100));
  });

  it("refuse tout webhook non signé", async () => {
    const res = await postWebhook(
      new Request("https://cultiso.test/api/marche/paiements/webhook", {
        method: "POST",
        body: JSON.stringify({ id: "evt_1", status: "approved" }),
      }),
    );
    expect(res.status).toBe(401);
  });
});
