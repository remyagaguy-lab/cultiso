/** @jest-environment node */
import type { ModeleLangage, MorceauModele, RequeteModele } from "../llm/client";
import { ModeleAvecSecours, ModeleCompatibleOpenAI } from "../llm/compatible-openai";
import { CATALOGUE, configurationAvecSecours, configurationModele } from "../llm/fournisseurs";

describe("choix du fournisseur de modèle", () => {
  it("garde OpenRouter par défaut", () => {
    const c = configurationModele({ OPENROUTER_API_KEY: "k" });
    expect(c.fournisseur.nom).toBe("openrouter");
    expect(c.modele).toBe("google/gemini-2.5-flash");
  });

  it("bascule sur Gemini, Groq ou xAI, avec le modèle réglable", () => {
    expect(configurationModele({ CULTISIA_FOURNISSEUR: "gemini", GEMINI_API_KEY: "k" })).toMatchObject({
      modele: "gemini-3.5-flash-lite",
      fournisseur: { urlBase: "https://generativelanguage.googleapis.com/v1beta/openai/" },
    });
    expect(configurationModele({ CULTISIA_FOURNISSEUR: "groq", GROQ_API_KEY: "k" })).toMatchObject({
      modele: "openai/gpt-oss-120b",
      fournisseur: { urlBase: "https://api.groq.com/openai/v1" },
    });
    expect(configurationModele({ CULTISIA_FOURNISSEUR: "XAI", XAI_API_KEY: "k", CULTISIA_MODEL: "grok-4" })).toMatchObject({
      modele: "grok-4",
      fournisseur: { urlBase: "https://api.x.ai/v1" },
    });
  });

  it("lit le fournisseur principal et le fournisseur de secours", () => {
    const conf = configurationAvecSecours({
      CULTISIA_FOURNISSEUR: "gemini",
      GEMINI_API_KEY: "g-key",
      CULTISIA_FOURNISSEUR_SECOURS: "groq",
      CULTISIA_MODEL_SECOURS: "openai/gpt-oss-120b",
      GROQ_API_KEY: "groq-key",
    });
    expect(conf.principal).toMatchObject({ modele: "gemini-3.5-flash-lite", cle: "g-key" });
    expect(conf.secours).toMatchObject({ modele: "openai/gpt-oss-120b", cle: "groq-key" });
  });

  it("refuse un fournisseur inconnu ou une clé absente, avec un message clair", () => {
    expect(() => configurationModele({ CULTISIA_FOURNISSEUR: "mistral" })).toThrow(/CULTISIA_FOURNISSEUR inconnu/);
    expect(() => configurationModele({ CULTISIA_FOURNISSEUR: "groq", OPENROUTER_API_KEY: "k" })).toThrow(/GROQ_API_KEY/);
    expect(() => configurationModele({ CULTISIA_FOURNISSEUR: "gemini", GROQ_API_KEY: "k" })).toThrow(/GEMINI_API_KEY/);
  });
});

/** Faux serveur SSE au format OpenAI : renvoie les morceaux donnés et mémorise le corps de la requête. */
function fauxServeur(morceaux: Record<string, unknown>[]) {
  const corps: Record<string, unknown>[] = [];
  const appeler = (async (_url: unknown, init?: { body?: unknown }) => {
    corps.push(JSON.parse(String(init?.body)));
    const texte = morceaux.map((m) => `data: ${JSON.stringify(m)}\n\n`).join("") + "data: [DONE]\n\n";
    return new Response(texte, { status: 200, headers: { "Content-Type": "text/event-stream" } });
  }) as typeof fetch;
  return { appeler, corps };
}

const morceau = (delta: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
  id: "c",
  object: "chat.completion.chunk",
  created: 0,
  model: "m",
  choices: [{ index: 0, delta, finish_reason: null }],
  ...extra,
});

async function lire(modele: ModeleLangage): Promise<MorceauModele[]> {
  const sortie: MorceauModele[] = [];
  for await (const m of modele.generer({ modele: "m", messages: [{ role: "user", content: "q" }] })) sortie.push(m);
  return sortie;
}

describe("client compatible OpenAI et secours", () => {
  it("Groq : pas de stream_options, consommation lue dans x_groq", async () => {
    const { appeler, corps } = fauxServeur([
      morceau({ content: "Bon" }),
      morceau({ content: "jour" }),
      { ...morceau({}), choices: [], x_groq: { usage: { total_tokens: 57 } } },
    ]);
    const sortie = await lire(new ModeleCompatibleOpenAI(CATALOGUE.groq, "k", appeler));
    expect(corps[0]).not.toHaveProperty("stream_options");
    expect(sortie).toEqual([
      { type: "texte", contenu: "Bon" },
      { type: "texte", contenu: "jour" },
      { type: "usage", jetons: 57 },
    ]);
  });

  it("xAI : demande la consommation en flux, ne comptabilise qu'un seul total et préserve extra_content", async () => {
    const { appeler, corps } = fauxServeur([
      morceau({
        tool_calls: [
          {
            index: 0,
            id: "a1",
            type: "function",
            extra_content: { google: { thought_signature: "sig-123" } },
            function: { name: "lire_prix", arguments: '{"produits":' },
          },
        ],
      }, { usage: { total_tokens: 10 } }),
      morceau({ tool_calls: [{ index: 0, function: { arguments: '["maïs"]}' } }] }, { usage: { total_tokens: 15 } }),
      { ...morceau({}), choices: [], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } },
    ]);
    const sortie = await lire(new ModeleCompatibleOpenAI(CATALOGUE.xai, "k", appeler));
    expect(corps[0]).toMatchObject({ stream: true, stream_options: { include_usage: true } });
    expect(sortie).toEqual([
      { type: "appel_outil", index: 0, id: "a1", nom: "lire_prix", arguments: '{"produits":', extra: { google: { thought_signature: "sig-123" } } },
      { type: "appel_outil", index: 0, id: undefined, nom: undefined, arguments: '["maïs"]}' },
      { type: "usage", jetons: 15 },
    ]);
  });

  it("bascule automatiquement sur le secours avec son propre modèle en cas d'échec initial", async () => {
    const modelesRecus: string[] = [];
    const principalEchec: ModeleLangage = {
      async *generer() {
        throw new Error("429 quota dépassé");
        yield { type: "texte", contenu: "jamais" };
      },
    };
    const secoursOk: ModeleLangage = {
      async *generer(r: RequeteModele) {
        modelesRecus.push(r.modele);
        yield { type: "texte", contenu: "Réponse de secours" };
      },
    };
    const avert = jest.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const sortie = await lire(
        new ModeleAvecSecours(
          { modele: principalEchec, nomModele: "gemini-2.5-flash", fournisseur: "gemini" },
          { modele: secoursOk, nomModele: "llama-3.3-70b-versatile", fournisseur: "groq" },
        ),
      );
      expect(modelesRecus).toEqual(["llama-3.3-70b-versatile"]);
      expect(sortie).toEqual([{ type: "texte", contenu: "Réponse de secours" }]);
    } finally {
      avert.mockRestore();
    }
  });

  it("ne recommence pas sur le secours si le flux principal a déjà émis du texte", async () => {
    const secoursAppele = jest.fn();
    const principalPartiel: ModeleLangage = {
      async *generer() {
        yield { type: "texte", contenu: "Début" };
        throw new Error("coupure réseau");
      },
    };
    const secours: ModeleLangage = {
      async *generer() {
        secoursAppele();
        yield { type: "texte", contenu: "autre" };
      },
    };
    await expect(
      lire(
        new ModeleAvecSecours(
          { modele: principalPartiel, nomModele: "gemini-2.5-flash", fournisseur: "gemini" },
          { modele: secours, nomModele: "llama-3.3-70b-versatile", fournisseur: "groq" },
        ),
      ),
    ).rejects.toThrow("coupure réseau");
    expect(secoursAppele).not.toHaveBeenCalled();
  });
});
