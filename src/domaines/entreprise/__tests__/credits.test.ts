import {
  ACTIONS_CREDIT,
  CLE_PARAMETRE_CREDIT,
  COUT_INDICATIF,
  LIBELLE_ACTION_CREDIT,
  phraseCoutIndicatif,
} from "../credits";

describe("crédits simples — barème indicatif (Phase 2)", () => {
  it("couvre les trois actions et leurs clés de paramètres", () => {
    expect(ACTIONS_CREDIT).toEqual(["question", "analyse", "photo"]);
    expect(Object.values(CLE_PARAMETRE_CREDIT)).toEqual(["credit_question", "credit_analyse", "credit_photo"]);
    expect(COUT_INDICATIF).toEqual({ question: 1, analyse: 5, photo: 3 });
  });

  it("formule le coût avec le pluriel et la mention « indicatif »", () => {
    expect(phraseCoutIndicatif("question", COUT_INDICATIF)).toBe("Une question : environ 1 crédit (indicatif)");
    expect(phraseCoutIndicatif("analyse", COUT_INDICATIF)).toBe("Une analyse ou une simulation : environ 5 crédits (indicatif)");
    expect(phraseCoutIndicatif("photo", { question: 1, analyse: 5, photo: 0 })).toContain("environ 0 crédit");
  });

  it("donne un libellé lisible à chaque action", () => {
    for (const action of ACTIONS_CREDIT) expect(LIBELLE_ACTION_CREDIT[action].length).toBeGreaterThan(3);
  });
});
