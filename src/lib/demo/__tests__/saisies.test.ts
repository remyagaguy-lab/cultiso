/** @jest-environment node */
import "@/lib/demo/test-support";
import { cycle } from "..";
import { cumulSaisies, definirMesuresSaisies, derniereSaisie, feuIndiceConsommation, mesureIndiceConsommation, mesurePoids, mesureRecolteReelle, type MesureSaisie } from "../metriques";
import { ETAT_VIDE, ajouterMesure, estEtatLocal } from "@/lib/local/etat";

const poulet = cycle("cy-poulet-2")!;
const tomate = cycle("cy-tomate-1")!;

const saisie = (id: string, cycleId: string, type: MesureSaisie["type"], valeur: number, creeLe: string): MesureSaisie => ({ id, cycleId, type, valeur, jour: 0, membreId: "m-yao", creeLe });

afterEach(() => definirMesuresSaisies(null));

describe("saisies simples : poids, aliment donné, récolte pesée", () => {
  it("sans saisie, les trois mesures se disent « à saisir » et portent un bouton, sans chiffre inventé", () => {
    for (const m of [mesurePoids(poulet), mesureIndiceConsommation(poulet), mesureRecolteReelle(tomate)]) {
      expect(m!.aSaisir).toBe(true);
      expect(m!.saisie).toBeDefined();
      expect(m!.feu).toBeUndefined();
    }
  });

  it("le poids saisi remplace la pesée annoncée, sans feu tant que la courbe n'est pas validée", () => {
    definirMesuresSaisies([saisie("a", poulet.id, "poids_moyen_kg", 1.3, "2026-11-29T08:00:00Z"), saisie("b", poulet.id, "poids_moyen_kg", 1.4, "2026-11-29T09:00:00Z")]);
    expect(derniereSaisie(poulet.id, "poids_moyen_kg")!.valeur).toBe(1.4);
    const m = mesurePoids(poulet)!;
    expect(m.valeur).toContain("1,4");
    expect(m.aSaisir).toBe(false);
    expect(m.feu).toBeUndefined();
  });

  it("l'indice de consommation se calcule avec l'aliment donné et la pesée, et prend un feu", () => {
    definirMesuresSaisies([saisie("p", poulet.id, "poids_moyen_kg", 1.9, "t1"), saisie("a1", poulet.id, "aliment_kg", 900, "t2"), saisie("a2", poulet.id, "aliment_kg", 700, "t3")]);
    expect(cumulSaisies(poulet.id, "aliment_kg")).toBe(1600);
    const m = mesureIndiceConsommation(poulet)!;
    expect(m.valeur).toBe("1,7 kg");
    expect(m.feu).toBe("vert");
    definirMesuresSaisies([saisie("p", poulet.id, "poids_moyen_kg", 1.2, "t1"), saisie("a1", poulet.id, "aliment_kg", 1600, "t2")]);
    expect(mesureIndiceConsommation(poulet)!.feu).toBe("rouge");
  });

  it("seuils : prévu plus 5 % vert, plus 15 % orange, au-delà ou invraisemblable rouge", () => {
    expect([feuIndiceConsommation(2.0, 2.0), feuIndiceConsommation(2.2, 2.0), feuIndiceConsommation(2.5, 2.0), feuIndiceConsommation(1.0, 2.0)]).toEqual(["vert", "orange", "rouge", "rouge"]);
  });

  it("la récolte pesée s'ajoute : 3 200 kg sur 8 000 attendus, 40 %", () => {
    definirMesuresSaisies([saisie("r1", tomate.id, "recolte_kg", 1200, "t1"), saisie("r2", tomate.id, "recolte_kg", 2000, "t2")]);
    const m = mesureRecolteReelle(tomate)!;
    expect(m.valeur).toContain("3");
    expect(m.detail).toContain("40");
    expect(m.aSaisir).toBe(false);
  });

  it("la saisie entre dans l'état local, avec sa file de synchronisation", () => {
    const e = ajouterMesure(ETAT_VIDE, saisie("x", poulet.id, "aliment_kg", 50, "t"));
    expect(e.mesures).toHaveLength(1);
    expect(e.file.at(-1)!.type).toBe("mesure");
    expect(estEtatLocal(JSON.parse(JSON.stringify(e)))).toBe(true);
  });
});
