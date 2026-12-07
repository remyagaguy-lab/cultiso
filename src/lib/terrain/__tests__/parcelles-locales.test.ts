/** @jest-environment node */
import { carre } from "@/domaines/terrain/geometrie";
import type { MagasinCles } from "@/lib/local/stockage";
import { ecrireParcelles, lireParcelles, nomLibre, parcellesDemo, surface, type ParcelleLocale } from "../parcelles-locales";

function magasinMemoire(): MagasinCles & { donnees: Map<string, string> } {
  const donnees = new Map<string, string>();
  return { donnees, getItem: (c) => donnees.get(c) ?? null, setItem: (c, v) => void donnees.set(c, v), removeItem: (c) => void donnees.delete(c) };
}

describe("parcelles de l'essai sans compte", () => {
  test("la démo part de deux parcelles d'environ 1 ha près de Kpalimé ; une vraie entreprise part de rien", () => {
    const demo = parcellesDemo();
    expect(demo.map((p) => p.id)).toEqual(["s-p1", "s-p2"]);
    for (const p of demo) {
      expect(surface(p)).toBeGreaterThan(0.9);
      expect(surface(p)).toBeLessThan(1.1);
    }
    expect(lireParcelles(magasinMemoire(), "e1", false)).toEqual([]);
    expect(lireParcelles(null, "demo", true)).toHaveLength(2);
  });

  test("écrit puis relit par entreprise ; ignore une valeur abîmée", () => {
    const m = magasinMemoire();
    const p: ParcelleLocale = { id: "p-1", nom: "Champ du haut", geometrie: carre(1.2, 6.2, 50), source: "dessin", fiche: null, ficheLe: null };
    expect(ecrireParcelles(m, "e1", [p])).toBe(true);
    expect(lireParcelles(m, "e1", false)).toEqual([p]);
    expect(lireParcelles(m, "e2", false)).toEqual([]);
    m.donnees.set([...m.donnees.keys()][0], JSON.stringify([{ id: "x", nom: "y", geometrie: { type: "Polygon", coordinates: [] } }]));
    expect(lireParcelles(m, "e1", false)).toEqual([]);
  });

  test("propose un nom libre", () => {
    const base = { geometrie: null, source: null, fiche: null, ficheLe: null } as const;
    expect(nomLibre([])).toBe("Parcelle 1");
    expect(nomLibre([{ ...base, id: "a", nom: "Parcelle 2" }])).toBe("Parcelle 3");
    expect(nomLibre([{ ...base, id: "a", nom: "Verger" }, { ...base, id: "b", nom: "parcelle 3" }])).toBe("Parcelle 4");
  });
});
