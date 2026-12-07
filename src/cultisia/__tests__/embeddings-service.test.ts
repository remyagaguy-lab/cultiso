/** @jest-environment node */
import { creerEmbeddeur, DIMENSION_EMBEDDING, EmbeddeurService } from "../supabase/embeddings";

describe("embeddings par le service Python", () => {
  const vecteur = Array.from({ length: DIMENSION_EMBEDDING }, () => 0.5);

  it("envoie la question et la clé, et rend le vecteur", async () => {
    const appels: Array<{ url: string; options: RequestInit }> = [];
    const service = new EmbeddeurService("https://perception.test/", "cle-test", async (url, options) => {
      appels.push({ url: String(url), options: options! });
      return Response.json({ vecteur });
    });
    expect(await service.requete("culture du maïs")).toEqual(vecteur);
    expect(appels[0].url).toBe("https://perception.test/embedding");
    expect(appels[0].options.headers).toMatchObject({ "x-cle-perception": "cle-test" });
    expect(JSON.parse(String(appels[0].options.body))).toEqual({ texte: "culture du maïs" });
  });

  it("rend null (recherche par mots-clés) sans adresse, en cas d'échec ou de réponse inattendue", async () => {
    expect(await new EmbeddeurService(undefined, undefined).requete("x")).toBeNull();
    expect(await new EmbeddeurService("https://p.test", undefined, async () => new Response("", { status: 503 })).requete("x")).toBeNull();
    expect(await new EmbeddeurService("https://p.test", undefined, async () => Response.json({ vecteur: [1, 2] })).requete("x")).toBeNull();
  });

  it("est choisi par CULTISIA_EMBEDDINGS=service", () => {
    expect(creerEmbeddeur({ CULTISIA_EMBEDDINGS: "service" })).toBeInstanceOf(EmbeddeurService);
  });
});
