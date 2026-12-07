/**
 * @jest-environment ./src/cultisia/test-utils/environnement-onnx.js
 *
 * Modèle de vecteurs embarqué (télécharge ~113 Mo au premier lancement) : lancé avec la base locale seulement
 * (`CULTISIA_BASE_LOCALE=1`), comme les autres tests lourds. Ignoré dans `npm test`.
 */
import { creerEmbeddeur, EmbeddeurEmbarque } from "../supabase/embeddings";

const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

const cosinus = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

decrire("embeddings embarqués (multilingual-e5-small, ONNX q8)", () => {
  it("rend un vecteur normalisé de 384 dimensions, plus proche d'une question voisine que d'une question éloignée", async () => {
    const e = new EmbeddeurEmbarque(300_000);
    const mais = await e.requete("lutte contre la chenille légionnaire du maïs");
    const voisin = await e.requete("ravageurs du maïs : chenille légionnaire d'automne");
    const loin = await e.requete("rations alimentaires des poulets de chair");
    expect(mais).toHaveLength(384);
    expect(Math.abs(cosinus(mais!, mais!) - 1)).toBeLessThan(1e-3);
    expect(cosinus(mais!, voisin!)).toBeGreaterThan(cosinus(mais!, loin!));
  }, 400_000);

  it("le fournisseur « aucun » renvoie null (mots-clés seuls)", async () => {
    expect(await creerEmbeddeur({ CULTISIA_EMBEDDINGS: "aucun" }).requete("maïs")).toBeNull();
  });
});
