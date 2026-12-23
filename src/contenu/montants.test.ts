import { ARTICLES_LIVRES } from "./articles";
import { FICHES } from "./fiches";
import { FILIERES } from "./filieres";
import { CALCULES, RELEVES } from "./montants";

/** Règle de Remyaga (23/12/2026) : on n'invente aucun chiffre. Un montant sans source déclarée ne passe pas. */
const permis = new Set([...Object.values(RELEVES).flat(), ...Object.values(CALCULES)].map((n) => Math.round(n * 100) / 100));
const montants = (t: string) => [...t.matchAll(/(\d[\d\s\u00a0\u202f]*(?:,\d+)?)[\s\u00a0\u202f]*(?:FCFA|francs?\b)/g)].map((m) => Number(m[1].replace(/[\s\u00a0\u202f]/g, "").replace(",", ".")));

describe("aucun montant sans source", () => {
  it.each(ARTICLES_LIVRES.map((a) => [a.slug, a] as const))("guide : %s", (_, a) => {
    expect(montants(JSON.stringify(a)).filter((n) => !permis.has(n))).toEqual([]);
  });
  it("les fiches n'écrivent aucun montant", () => {
    expect(montants(JSON.stringify([FICHES, FILIERES]))).toEqual([]);
  });
  it("le loyer d'un terrain n'est jamais une dépense imposée", () => {
    for (const f of Object.values(FICHES)) expect(f.postes.join(" ")).not.toMatch(/terrain|loyer/i);
  });
  it("les prix cités portent leur source", () => {
    for (const a of ARTICLES_LIVRES) if (montants(a.contenu).length) expect(a.contenu).toMatch(/data\.humdata\.org|ifdc\.org/);
  });
});
