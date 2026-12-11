/** @jest-environment node */
import "@/lib/demo/test-support";
import { cycle } from "..";
import {
  argentPourFinir,
  avancementTemps,
  carburantProchaineMission,
  comparaisonPrecedente,
  coutRevient,
  creditEnCours,
  encaissementDuCycle,
  feuArgentPourFinir,
  feuAvancement,
  feuCoutRevient,
  feuEcartPrecedent,
  feuEncaissement,
  feuEndettement,
  feuJoursAliment,
  feuMargeSecurite,
  feuMortalite,
  feuRendement,
  feuRetard,
  feuSaisie,
  formatPct,
  hectaresFaits,
  joursAliment,
  joursDeSaisie,
  margeSecurite,
  mortaliteDuCycle,
  phraseEtat,
  prochaineEcheance,
  rendementTransformation,
  santeActivite,
  santesPour,
} from "../metriques";

const tomate = cycle("cy-tomate-1")!;
const poulet = cycle("cy-poulet-2")!;
const gari = cycle("cy-gari-1")!;
const labour = cycle("cy-labour-1")!;
const TOUTES = ["act-tomate", "act-poulet", "act-gari", "act-labour"];

describe("seuils (METRIQUES §6)", () => {
  it("retard : 1 à 2 jours orange, 3 jours rouge, une tâche critique rouge dès 1 jour", () => {
    expect(feuRetard("important", 0)).toBeUndefined();
    expect(feuRetard("important", 2)).toBe("orange");
    expect(feuRetard("important", 3)).toBe("rouge");
    expect(feuRetard("critique", 1)).toBe("rouge");
  });

  it("avancement : moins de 10 points vert, 10 à 25 orange, plus de 25 rouge", () => {
    expect(feuAvancement(50, 51)).toBe("vert");
    expect(feuAvancement(17, 33)).toBe("orange");
    expect(feuAvancement(10, 40)).toBe("rouge");
  });

  it("mortalité : 70 % de la limite vert, la limite orange, au-delà rouge", () => {
    expect(feuMortalite(2.4, 5)).toBe("vert");
    expect(feuMortalite(4, 5)).toBe("orange");
    expect(feuMortalite(6, 5)).toBe("rouge");
  });

  it("jours d'aliment, coût de revient, marge, encaissement, argent, endettement, saisie, écart, rendement", () => {
    expect([feuJoursAliment(7), feuJoursAliment(5), feuJoursAliment(2)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuCoutRevient(0.56), feuCoutRevient(0.91), feuCoutRevient(1.49)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuMargeSecurite(44), feuMargeSecurite(15), feuMargeSecurite(9.2)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuEncaissement(95), feuEncaissement(70), feuEncaissement(40)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuArgentPourFinir(1.6), feuArgentPourFinir(1.1), feuArgentPourFinir(0.8)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuEndettement(17.6), feuEndettement(35), feuEndettement(45)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuSaisie(6), feuSaisie(4), feuSaisie(2)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuEcartPrecedent(-3), feuEcartPrecedent(-10), feuEcartPrecedent(-29)]).toEqual(["vert", "orange", "rouge"]);
    expect([feuRendement(29.75, 30), feuRendement(27.5, 30), feuRendement(25, 30)]).toEqual(["vert", "orange", "rouge"]);
  });
});

describe("valeurs attendues sur la démo d'origine", () => {
  it("avancement : tomate vert (6 sur 12, 51 % du temps), gari orange (17 % contre 33 %), labour orange (50 % contre 67 %)", () => {
    const t = avancementTemps(tomate);
    expect([t.faites, t.total, Math.round(t.tempsPct), t.feu]).toEqual([6, 12, 51, "vert"]);
    const g = avancementTemps(gari);
    expect([Math.round(g.faitPct), Math.round(g.tempsPct), g.feu]).toEqual([17, 33, "orange"]);
    const l = avancementTemps(labour);
    expect([Math.round(l.faitPct), Math.round(l.tempsPct), l.feu]).toEqual([50, 67, "orange"]);
  });

  it("mortalité du poulet : 2,4 % contre une limite de 5 %, vert", () => {
    const m = mortaliteDuCycle(poulet)!;
    expect([m.morts, m.effectif, m.pct, m.limitePct, m.feu]).toEqual([12, 500, 2.4, 5, "vert"]);
    expect(formatPct(m.pct)).toBe("2,4 %");
  });

  it("rendement du gari : 30 %", () => {
    expect(rendementTransformation(gari)!.pct).toBe(30);
  });

  it("coût de revient du gari : 409 FCFA le kg, 91 % du prix saisi (orange), 149 % à la référence 275 (rouge)", () => {
    const c = coutRevient(gari)!;
    expect(Math.round(c.cout)).toBe(409);
    expect(Math.round(c.ratioSaisi * 100)).toBe(91);
    expect(c.feu).toBe("orange");
    expect(c.prixReference).toBe(275);
    expect(Math.round((c.ratioReference ?? 0) * 100)).toBe(149);
    expect(c.feuReference).toBe("rouge");
  });

  it("coût de revient : tomate 84 FCFA le kg, poulet 1 441 FCFA le kg, labour 10 350 FCFA l'hectare", () => {
    expect(Math.round(coutRevient(tomate)!.cout)).toBe(84);
    expect(Math.round(coutRevient(poulet)!.cout)).toBe(1441);
    expect(Math.round(coutRevient(labour)!.cout)).toBe(10_350);
  });

  it("marge de sécurité : gari 9,2 % (rouge), poulet 29,7 %, tomate 44 %, labour 70 %", () => {
    expect(margeSecurite(gari)!.pct).toBeCloseTo(9.2, 1);
    expect(margeSecurite(gari)!.feu).toBe("rouge");
    expect(margeSecurite(poulet)!.pct).toBeCloseTo(29.7, 1);
    expect(margeSecurite(tomate)!.pct).toBeCloseTo(44.1, 1);
    expect(margeSecurite(labour)!.pct).toBeCloseTo(70.4, 1);
  });

  it("taux d'encaissement du labour : 70 %, orange ; 10 hectares faits sur 14", () => {
    const e = encaissementDuCycle(labour)!;
    expect([e.du, e.encaisse, Math.round(e.pct), e.feu]).toEqual([350_000, 245_000, 70, "orange"]);
    const h = hectaresFaits(labour);
    expect([h.faits, h.total]).toEqual([10, 14]);
  });

  it("jours d'aliment du poulet : environ 5, orange", () => {
    const j = joursAliment(poulet)!;
    expect(Math.round(j.jours)).toBe(5);
    expect(santeActivite("act-poulet")!.mesures.find((m) => m.id === "RES-02")!.feu).toBe("orange");
  });

  it("argent pour finir les cycles : 1 850 000 contre environ 1 150 000, soit 1,6 fois (vert)", () => {
    const a = argentPourFinir();
    expect(a.disponible).toBe(1_850_000);
    expect(Math.round(a.aDepenser / 1000) * 1000).toBe(1_150_000);
    expect(a.ratio).toBeCloseTo(1.6, 1);
    expect(a.feu).toBe("vert");
  });

  it("endettement 17,6 % (vert), échéance dans 6 jours", () => {
    const c = creditEnCours()!;
    expect(c.endettementPct).toBeCloseTo(17.6, 1);
    expect(c.feu).toBe("vert");
    expect(c.dansJours).toBe(6);
  });

  it("comparé à la dernière fois : bande 1 à moins 29 % (rouge), campagne de tomate précédente à moins 32 % (rouge)", () => {
    const b = comparaisonPrecedente("act-poulet")!;
    expect([b.ecartPct, b.feu]).toEqual([-29, "rouge"]);
    const t = comparaisonPrecedente("act-tomate")!;
    expect([t.ecartPct, t.feu]).toEqual([-32, "rouge"]);
  });

  it("prochaine échéance : vente du poulet dans 25 jours, récolte de la tomate dans 26 jours, mission du labour dans 4 jours", () => {
    expect(prochaineEcheance(poulet)).toMatchObject({ libelle: "Vente", jours: 25 });
    expect(prochaineEcheance(tomate)).toMatchObject({ libelle: "Récolte", jours: 26 });
    expect(prochaineEcheance(labour)).toMatchObject({ libelle: "Mission", jours: 4 });
  });

  it("carburant du labour : 18 litres pour 32 litres nécessaires, rouge", () => {
    const k = carburantProchaineMission(labour)!;
    expect([k.stock, k.besoin, k.feu]).toEqual([18, 32, "rouge"]);
  });

  it("saisie des 7 derniers jours : le poulet note presque tous les jours, la tomate moins", () => {
    expect(joursDeSaisie(poulet).feu).toBe("vert");
    expect(joursDeSaisie(tomate).jours).toBeLessThan(5);
  });
});

describe("cartes de santé", () => {
  it("le feu de la carte est le pire de ses feux, avec la phrase de la cause la plus grave", () => {
    const t = santeActivite("act-tomate")!;
    expect(t.feu).toBe("orange");
    expect(t.phrase).toContain("Désherber entre les lignes");
    const p = santeActivite("act-poulet")!;
    expect(p.feu).toBe("orange");
    expect(p.phrase).toBe("Il te reste de l'aliment pour 5 jours seulement.");
    expect(santeActivite("act-gari")!.feu).toBe("rouge");
    expect(santeActivite("act-labour")!.feu).toBe("rouge");
  });

  it("le poids et l'indice de consommation se disent « à saisir » au lieu d'inventer un chiffre", () => {
    const p = santeActivite("act-poulet")!;
    expect(p.mesures.find((m) => m.id === "PRO-07")).toMatchObject({ aSaisir: true, valeur: "Pesée dans 8 jours" });
    expect(p.mesures.find((m) => m.id === "PRO-08")!.aSaisir).toBe(true);
  });

  it("chaque mesure porte une origine et les quatre réponses du « ? »", () => {
    for (const c of santesPour(TOUTES)) {
      for (const m of c.mesures) {
        expect(m.origine).toBeTruthy();
        expect(Object.values(m.aide).every((t) => t.length > 10)).toBe(true);
      }
    }
  });

  it("aucun chiffre écrit en dur : « 12 morts sur 500 » vient des données", () => {
    const m = santeActivite("act-poulet")!.mesures.find((x) => x.id === "PRO-05")!;
    expect(m.valeur).toBe("12 sur 500");
  });

  it("la phrase d'état compte les activités qui demandent de l'attention", () => {
    expect(phraseEtat(santesPour(TOUTES))).toBe("4 de tes 4 activités demandent ton attention.");
  });
});
