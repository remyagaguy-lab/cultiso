import { ajouterEntrepriseLocale, entreprisesDuCompte, lireEntreprisesLocales } from "../registre";
import type { MagasinCles } from "@/lib/local/stockage";
import { construireEntrepriseDepuisModele } from "../modeles";

function memoire(): MagasinCles {
  const cles = new Map<string, string>();
  return { getItem: (c) => cles.get(c) ?? null, setItem: (c, v) => void cles.set(c, v), removeItem: (c) => void cles.delete(c) };
}

describe("copies d'entreprise gardées sur l'appareil", () => {
  const nouvelle = () => construireEntrepriseDepuisModele({ modeleId: "mod-vierge", nom: "Ancienne ferme" });

  it("vont au premier compte qui ouvre l'application, et à lui seul", () => {
    const magasin = memoire();
    ajouterEntrepriseLocale(magasin, nouvelle());
    expect(entreprisesDuCompte(magasin, null)).toHaveLength(1);
    expect(entreprisesDuCompte(magasin, "compte-a")).toHaveLength(1);
    expect(entreprisesDuCompte(magasin, "compte-b")).toHaveLength(0);
    expect(entreprisesDuCompte(magasin, null)).toHaveLength(0);
    // Rien n'est effacé de l'appareil.
    expect(lireEntreprisesLocales(magasin)).toHaveLength(1);
  });
});
