/** @jest-environment node */
import {
  EXPLORATEUR,
  LIBELLE_SECTEUR,
  MAX_COMPARAISON,
  basculerComparaison,
  ficheParCode,
  filtrerFilieres,
  libelleDelai,
  libelleRoi,
  lienSimuler,
  pointsAVerifier,
  secteursPresents,
} from "../explorateur";

const f = (code: string) => ficheParCode(code)!;
const codes = (code: string) => pointsAVerifier(f(code)).map((p) => p.code);

describe("explorateur de filières (données du moteur)", () => {
  it("contient les 10 filières, toutes en brouillon, et un avertissement", () => {
    expect(EXPLORATEUR.fiches).toHaveLength(10);
    expect(EXPLORATEUR.fiches.every((x) => x.statut_donnees === "brouillon_ia")).toBe(true);
    expect(EXPLORATEUR.meta.avertissement).toMatch(/pas des références validées/);
    expect(new Set(EXPLORATEUR.fiches.map((x) => x.code)).size).toBe(10);
  });

  it("chaque fiche a un secteur connu et trois scénarios", () => {
    for (const x of EXPLORATEUR.fiches) {
      expect(LIBELLE_SECTEUR[x.secteur]).toBeDefined();
      expect(typeof x.resultat_an1.pessimiste).toBe("number");
      expect(typeof x.resultat_an1.realiste).toBe("number");
      expect(typeof x.resultat_an1.optimiste).toBe("number");
    }
  });

  it("filtre par type et ne propose que les types présents", () => {
    expect(filtrerFilieres(EXPLORATEUR.fiches, "tous")).toHaveLength(10);
    expect(filtrerFilieres(EXPLORATEUR.fiches, "vegetal").every((x) => x.secteur === "vegetal")).toBe(true);
    expect(filtrerFilieres(EXPLORATEUR.fiches, "halieutique").map((x) => x.code)).toEqual(["tilapia"]);
    expect(secteursPresents(EXPLORATEUR.fiches)).toEqual(["vegetal", "animal", "halieutique", "transformation"]);
  });

  it("compare au plus trois filières", () => {
    let sel: string[] = [];
    for (const c of ["tomate", "gari", "tilapia", "soja"]) sel = basculerComparaison(sel, c);
    expect(sel).toEqual(["tomate", "gari", "tilapia"]);
    expect(sel).toHaveLength(MAX_COMPARAISON);
    expect(basculerComparaison(sel, "gari")).toEqual(["tomate", "tilapia"]);
  });
});

describe("valeurs à vérifier", () => {
  it("signale le gari et les pondeuses comme déficitaires", () => {
    expect(codes("gari")).toContain("deficitaire");
    expect(codes("poule_pondeuse")).toContain("deficitaire");
  });
  it("signale le ROI de l'oignon comme exceptionnel", () => {
    expect(codes("oignon")).toContain("roi_tres_eleve");
    expect(codes("tilapia")).not.toContain("roi_tres_eleve");
  });
  it("signale les scénarios identiques de l'embouche", () => {
    expect(codes("embouche_ovine")).toContain("scenarios_identiques");
  });
  it("ne signale rien d'inventé pour une filière sans particularité", () => {
    expect(codes("tomate")).toEqual([]);
  });
});

describe("libellés", () => {
  it("lit le ROI en pourcentage, le délai selon l'investissement", () => {
    expect(libelleRoi(0.89)).toBe("89 %");
    expect(libelleRoi(-0.499)).toBe("-50 %");
    expect(libelleRoi(null)).toBe("non calculé");
    expect(libelleDelai(f("tomate"))).toBe("Sans investissement");
    expect(libelleDelai(f("poulet_chair"))).toBe("environ 7 mois");
    expect(libelleDelai({ ...f("poulet_chair"), delai_retour_ans: null })).toBe("Non récupéré");
    expect(libelleDelai({ ...f("poulet_chair"), delai_retour_ans: 2.46 })).toBe("2,5 ans");
  });
  it("renvoie vers Projets", () => {
    expect(lienSimuler("poulet_chair")).toBe("/projets/nouveau?filiere=poulet_chair");
  });
});
