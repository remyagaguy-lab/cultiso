/** @jest-environment node */
let mockAuthentifie = false;

jest.mock("@/lib/marche/serveur", () => {
  const actual = jest.requireActual<typeof import("@/lib/marche/serveur")>("@/lib/marche/serveur");
  return {
    ...actual,
    authentifierRequeteMarche: async (req: Request) => {
      if (mockAuthentifie) {
        return {
          client: {} as never,
          userId: "00000000-0000-4000-8000-000000000001",
        };
      }
      return actual.authentifierRequeteMarche(req);
    },
  };
});

import { GET as getBoutiques } from "@/app/api/marche/boutiques/route";
import { GET as getStockage, POST as postStockage } from "@/app/api/marche/stockage/route";
import { POST as postDevisB2b } from "@/app/api/marche/devis-b2b/route";
import { PATCH as patchLivraisons } from "@/app/api/marche/livraisons/route";
import { POST as postReceptions } from "@/app/api/marche/receptions/route";
import { PATCH as patchAdmin } from "@/app/api/marche/admin/route";
import {
  ETAT_VIDE,
  ajouterReservationCapaciteLocal,
  majDecisionAdminLocal,
} from "@/lib/local/etat";
import { hasherOtpReception } from "@/lib/marche/sequestre";

describe("Lot G — Routes API restantes, Réceptions OTP & Flux Écosystème", () => {
  afterEach(() => {
    mockAuthentifie = false;
  });

  it("sert la liste publique des boutiques et des entrepôts Cultistock en repli référence", async () => {
    const resB = await getBoutiques(new Request("https://cultiso.test/api/marche/boutiques?pays=TG"));
    expect(resB.status).toBe(200);
    const jsonB = (await resB.json()) as { boutiques: Array<{ slug: string }> };
    expect(jsonB.boutiques.length).toBeGreaterThan(0);

    const resS = await getStockage();
    expect(resS.status).toBe(200);
    const jsonS = (await resS.json()) as { entrepots: Array<{ nom: string; warrantage_eligible: boolean }> };
    expect(jsonS.entrepots.length).toBeGreaterThanOrEqual(2);
    expect(jsonS.entrepots.some((e) => e.warrantage_eligible)).toBe(true);
  });

  it("rejette (401) toute écriture protégée sans jeton Bearer", async () => {
    const reqInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    };
    expect((await postDevisB2b(new Request("https://cultiso.test/api/marche/devis-b2b", reqInit))).status).toBe(401);
    expect((await postStockage(new Request("https://cultiso.test/api/marche/stockage", reqInit))).status).toBe(401);
    expect((await postReceptions(new Request("https://cultiso.test/api/marche/receptions", reqInit))).status).toBe(401);
    expect(
      (await patchLivraisons(new Request("https://cultiso.test/api/marche/livraisons", { ...reqInit, method: "PATCH" }))).status,
    ).toBe(401);
    expect(
      (await patchAdmin(new Request("https://cultiso.test/api/marche/admin", { ...reqInit, method: "PATCH" }))).status,
    ).toBe(401);
  });

  it("valide un OTP cryptographique en temps constant et rejette un code erroné sur /api/marche/receptions", async () => {
    mockAuthentifie = true;
    const refLot = "#CLT-2026-084-1";
    const codeValide = "482910";
    const hashAttendu = hasherOtpReception(refLot, codeValide);

    const resBad = await postReceptions(
      new Request("https://cultiso.test/api/marche/receptions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer test" },
        body: JSON.stringify({
          sousCommandeId: "cmd-demo-84",
          referenceLot: refLot,
          codeOtp: "000000",
          otpHashAttendu: hashAttendu,
        }),
      }),
    );
    expect(resBad.status).toBe(403);

    const resOk = await postReceptions(
      new Request("https://cultiso.test/api/marche/receptions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer test" },
        body: JSON.stringify({
          sousCommandeId: "cmd-demo-84",
          referenceLot: refLot,
          codeOtp: codeValide,
          otpHashAttendu: hashAttendu,
          poidsPeseKg: 49.5,
          caissesRendues: 2,
        }),
      }),
    );
    expect(resOk.status).toBe(200);
    const bodyOk = (await resOk.json()) as { otpVerifie: boolean; sequestreLibere: boolean };
    expect(bodyOk.otpVerifie).toBe(true);
    expect(bodyOk.sequestreLibere).toBe(true);
  });

  it("persiste la modération des prix Admin et les réservations de capacités machines/drones", () => {
    let etat = ETAT_VIDE;
    etat = majDecisionAdminLocal(etat, {
      prixId: "ref-prix-0",
      decisionPrix: "approuve",
    });
    expect(etat.marketplace?.adminPrixStatuts?.["ref-prix-0"]).toBe("approuve");

    etat = ajouterReservationCapaciteLocal(etat, {
      id: "cap-1",
      type: "drone_traitement",
      titre: "Drone NDVI Kloto",
      dateDebut: "2026-12-05",
      dateFin: "2026-12-07",
      quantite: 4,
      unite: "ha",
      montantFcfa: 50000,
      statut: "confirmee",
      creeLe: "2026-12-04T02:00:00Z",
    });
    expect(etat.marketplace?.capacitesReservations).toHaveLength(1);
    expect(etat.marketplace?.capacitesReservations?.[0].montantFcfa).toBe(50000);
  });
});
