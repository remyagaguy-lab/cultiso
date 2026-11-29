/** @jest-environment node */
import { PREFIXE, ecrireValeur, effacerValeur, estRecord, estTableau, estTexte, lireValeur, type MagasinCles } from "../stockage";
import { enfiler, estElementFile, nouvelId, synchroniser, type ElementFile } from "../file-synchro";

function magasin(plein = false): MagasinCles & { contenu: Map<string, string> } {
  const contenu = new Map<string, string>();
  return {
    contenu,
    getItem: (c) => contenu.get(c) ?? null,
    setItem: (c, v) => {
      if (plein) throw new Error("quota");
      contenu.set(c, v);
    },
    removeItem: (c) => void contenu.delete(c),
  };
}

describe("stockage local", () => {
  it("relit ce qu'il a écrit, sous un préfixe versionné", () => {
    const m = magasin();
    expect(ecrireValeur(m, "niveaux", { "act-tomate": "guide" })).toBe(true);
    expect(m.contenu.has(`${PREFIXE}niveaux`)).toBe(true);
    expect(lireValeur(m, "niveaux", {}, estRecord(estTexte))).toEqual({ "act-tomate": "guide" });
  });

  it("redonne la valeur par défaut si la valeur est absente, illisible ou du mauvais type", () => {
    const m = magasin();
    expect(lireValeur(m, "x", ["defaut"], estTableau(estTexte))).toEqual(["defaut"]);
    m.contenu.set(`${PREFIXE}x`, "{pas du json");
    expect(lireValeur(m, "x", ["defaut"], estTableau(estTexte))).toEqual(["defaut"]);
    m.contenu.set(`${PREFIXE}x`, JSON.stringify([1, 2]));
    expect(lireValeur(m, "x", ["defaut"], estTableau(estTexte))).toEqual(["defaut"]);
  });

  it("dit qu'il n'a pas pu écrire quand le stockage est plein ou absent", () => {
    expect(ecrireValeur(magasin(true), "a", 1)).toBe(false);
    expect(ecrireValeur(null, "a", 1)).toBe(false);
    expect(lireValeur(null, "a", 5, (v): v is number => typeof v === "number")).toBe(5);
  });

  it("efface une valeur", () => {
    const m = magasin();
    ecrireValeur(m, "a", 1);
    effacerValeur(m, "a");
    expect(m.contenu.size).toBe(0);
  });
});

describe("file de synchronisation", () => {
  const el = (id: string): Omit<ElementFile, "tentatives"> => ({ id, type: "journal", creeLe: "2026-11-29T08:00:00.000Z", libelle: id, donnees: {} });

  it("n'enfile jamais deux fois le même élément", () => {
    const f = enfiler(enfiler([], el("a")), { ...el("a"), libelle: "a modifié" });
    expect(f).toHaveLength(1);
    expect(f[0].libelle).toBe("a modifié");
  });

  it("envoie dans l'ordre et vide la file", async () => {
    const vus: string[] = [];
    const r = await synchroniser(enfiler(enfiler([], el("a")), el("b")), async (e) => void vus.push(e.id));
    expect(vus).toEqual(["a", "b"]);
    expect(r.restants).toEqual([]);
    expect(r.envoyes.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("s'arrête au premier échec et garde l'ordre", async () => {
    const file = enfiler(enfiler(enfiler([], el("a")), el("b")), el("c"));
    const r = await synchroniser(file, async (e) => {
      if (e.id === "b") throw new Error("réseau");
    });
    expect(r.envoyes.map((e) => e.id)).toEqual(["a"]);
    expect(r.restants.map((e) => e.id)).toEqual(["b", "c"]);
    expect(r.restants[0].tentatives).toBe(1);
    expect(r.restants[1].tentatives).toBe(0);
  });

  it("reconnaît un élément valide et refuse le reste", () => {
    expect(estElementFile({ ...el("a"), tentatives: 0 })).toBe(true);
    expect(estElementFile({ id: "a" })).toBe(false);
    expect(estElementFile(null)).toBe(false);
  });

  it("fabrique des identifiants uniques et lisibles", () => {
    const a = nouvelId("jr", 1000, () => 0.1);
    const b = nouvelId("jr", 1000, () => 0.2);
    expect(a).not.toBe(b);
    expect(a.startsWith("jr-")).toBe(true);
  });
});
