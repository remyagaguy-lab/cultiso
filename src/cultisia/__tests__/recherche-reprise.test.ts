import type { SupabaseClient } from "@supabase/supabase-js";
import { DonneesSupabase } from "../supabase/donnees";

const ligne = { titre: "Guide oignon", annee: 2020, contexte: "Conservation", texte: "Sécher les bulbes.", score: 0.1 };

function monter(reponses: { data: unknown; error: { code: string } | null }[]) {
  const rpc = jest.fn(async () => reponses.shift());
  const client = { schema: () => ({ rpc }) } as unknown as SupabaseClient;
  return { rpc, donnees: new DonneesSupabase(client, { requete: async () => null }) };
}

describe("recherche documentaire lente", () => {
  it("réessaie une fois quand la base dépasse son délai", async () => {
    const { rpc, donnees } = monter([{ data: null, error: { code: "57014" } }, { data: [ligne], error: null }]);
    expect(await donnees.chercherSavoir("conserver l'oignon")).toHaveLength(1);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("s'arrête après le second dépassement", async () => {
    const { rpc, donnees } = monter([{ data: null, error: { code: "57014" } }, { data: null, error: { code: "57014" } }]);
    await expect(donnees.chercherSavoir("conserver l'oignon")).rejects.toMatchObject({ code: "57014" });
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("ne réessaie pas pour une autre erreur", async () => {
    const { rpc, donnees } = monter([{ data: null, error: { code: "42501" } }]);
    await expect(donnees.chercherSavoir("conserver l'oignon")).rejects.toMatchObject({ code: "42501" });
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
