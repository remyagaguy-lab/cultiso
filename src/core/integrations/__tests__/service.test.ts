import {
  construirePayloadWebhook,
  construireUrlOAuthGoogle,
  formaterEvenementGoogleCalendar,
  schemaCreationSync,
} from "../service";

describe("Service Centre d'applications (integrations/service.ts)", () => {
  test("formaterEvenementGoogleCalendar produit un événement daté depuis J0", () => {
    const evt = formaterEvenementGoogleCalendar(
      {
        id: "t-14",
        titre: "Vaccination J+14",
        categorie: "sanitaire",
        debut_jour: 14,
        duree_jours: 1,
        note: "Eau sans chlore",
        fiche: {
          statut_contenu: "validee",
          produit_et_dose_bloques: false,
          action: "Administrer vaccin dans l'eau de boisson",
          interet: "Immunité bande",
          erreurs: "Chlore",
          indicateur: "100 % bu",
        },
      },
      "Bande 2",
      "2027-02-01",
    );

    expect(evt.summary).toBe("[Cultiso] Vaccination J+14");
    expect(evt.start.date).toBe("2027-02-15");
    expect(evt.end.date).toBe("2027-02-16");
    expect(evt.description).toContain("Bande 2");
    expect(evt.description).toContain("Administrer vaccin");
  });

  test("formaterEvenementGoogleCalendar masque l'action si produit_et_dose_bloques", () => {
    const evt = formaterEvenementGoogleCalendar(
      {
        id: "t-sec",
        titre: "Traitement fongicide",
        categorie: "sanitaire",
        debut_jour: 5,
        duree_jours: 1,
        fiche: {
          statut_contenu: "brouillon_ia",
          produit_et_dose_bloques: true,
          action: "Contenu bloqué",
          interet: "Protection",
          erreurs: "Surdose",
          indicateur: "OK",
        },
      },
      "Tomate 1",
      "2027-02-01",
    );
    expect(evt.description).not.toContain("Contenu bloqué");
  });

  test("construirePayloadWebhook et schemaCreationSync valident correctement", () => {
    const parsed = schemaCreationSync.safeParse({
      entrepriseId: "ent-1",
      connecteurCode: "webhooks_n8n",
      emplacementType: "activite",
      emplacementId: "act-1",
      compteExterne: "https://n8n.example.com/webhook/abc",
    });
    expect(parsed.success).toBe(true);

    const payload = construirePayloadWebhook("tache.terminee", "ent-1", { tacheId: "t-1" }, "2026-12-01T18:00:00Z");
    expect(payload.source).toBe("cultiso");
    expect(payload.event).toBe("tache.terminee");
  });

  test("construireUrlOAuthGoogle retourne null sans GOOGLE_CLIENT_ID", () => {
    const prev = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;
    expect(construireUrlOAuthGoogle("google_calendar", "https://cultiso.com/cb", "s1")).toBeNull();
    if (prev) process.env.GOOGLE_CLIENT_ID = prev;
  });
});
