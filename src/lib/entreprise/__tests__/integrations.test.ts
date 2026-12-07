import {
  CATALOGUE_CONNECTEURS,
  formulerSyncEnFrancais,
  trouverConnecteur,
  type RegleSyncIntegration,
} from "../integrations";
import { fusionnerOptionsEntreprise } from "../options";

describe("Centre d'applications & intégrations multi-outils", () => {
  test("le catalogue couvre Google Calendar et d'autres outils métier quotidiens", () => {
    const codes = CATALOGUE_CONNECTEURS.map((c) => c.code);
    expect(codes).toContain("google_calendar");
    expect(codes).toContain("google_sheets");
    expect(codes).toContain("whatsapp_business");
    expect(codes).toContain("webhooks_n8n");
    expect(CATALOGUE_CONNECTEURS.length).toBeGreaterThanOrEqual(8);
  });

  test("trouverConnecteur et formulerSyncEnFrancais décrivent la synchro ciblée", () => {
    const gcal = trouverConnecteur("google_calendar");
    expect(gcal?.bidirectionnelPossible).toBe(true);

    const regle: RegleSyncIntegration = {
      id: "sync-1",
      connecteurCode: "google_calendar",
      emplacementType: "activite",
      emplacementId: "act-poulet",
      emplacementLibelle: "Poulet de chair",
      compteExterne: "remyaga@gmail.com",
      uniquementMesTaches: true,
      conserverTerminees: true,
      bidirectionnel: true,
      parametres: {},
      actif: true,
      creeLe: "2026-12-01T17:00:00Z",
    };

    const texte = formulerSyncEnFrancais(regle);
    expect(texte).toContain("Google Calendar");
    expect(texte).toContain("Poulet de chair");
    expect(texte).toContain("Synchronisation bidirectionnelle");
    expect(texte).toContain("Mes tâches uniquement");
  });

  test("fusionnerOptionsEntreprise préserve les intégrations configurées", () => {
    const merged = fusionnerOptionsEntreprise({
      integrations: [
        {
          id: "sync-2",
          connecteurCode: "whatsapp_business",
          emplacementType: "entreprise",
          emplacementLibelle: "Domaine de Kloto",
          compteExterne: "+22890000000",
          uniquementMesTaches: false,
          conserverTerminees: false,
          bidirectionnel: true,
          parametres: {},
          actif: true,
          creeLe: "2026-12-01T17:00:00Z",
        },
      ],
    });
    expect(merged.integrations).toHaveLength(1);
    expect(merged.integrations?.[0].connecteurCode).toBe("whatsapp_business");
  });
});
