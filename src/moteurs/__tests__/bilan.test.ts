/** @jest-environment node */
// Bilan SYSCOHADA (M9) : actif = passif sur un plan avec prêt, campagne, chaîne, subvention d'investissement et d'exploitation, avance, apport en nature.
import { calculerBilan } from "../bilan";
import { calculerFinances } from "../finance";
import { calculerFinancement, financementPourMoteur } from "../financement";
import { tomate2ha } from "../test-utils/tomate";

const fin = calculerFinancement({
  horizonMois: 36,
  emploisInitiaux: { investissement: 600_000, bfr: 0 },
  apportEspeces: 300_000,
  apportsNature: [{ libelle: "Terrain", valeur: 400_000, piece: "attestation" }],
  prets: [{ id: "p", libelle: "Prêt", credit: { montant: 500_000, tauxAnnuel: 0.1, dureeMois: 18, differeMois: 2 } }],
  creditsCampagne: [{ id: "c", libelle: "Campagne", tauxAnnuel: 0.12, campagnes: [{ montantDemande: 200_000, moisTirage: 1, moisRemboursement: 6 }] }],
  creditsChaine: [{ id: "ch", libelle: "Chaîne", acheteur: "Acheteur", montant: 150_000, tauxAnnuel: 0.1, moisTirage: 2, moisPaiementAcheteur: 5 }],
  subventions: [
    { id: "s1", libelle: "Equipement", type: "investissement", montant: 250_000, moisEncaissement: 3, dureeRepriseAns: 3, avance: { montant: 100_000, moisAvance: 1, tauxAnnuel: 0.05 } },
    { id: "s2", libelle: "Appui", type: "exploitation", montant: 120_000, moisEncaissement: 4, etalementMois: 12 },
  ],
  taxeInterets: { taux: 0.1, nom: "Taxe", source: "essai" },
});
const r = calculerFinances({ ...tomate2ha, horizonAnnees: 3, apport: 300_000, financement: financementPourMoteur(fin.mois), menage: { prelevementsAnnuels: 300_000 } }).scenarios.realiste;
const bilan = (categories: "corporelle" | "biologique" = "corporelle") =>
  calculerBilan({
    horizonMois: 36,
    immobilisations: r.grille.lignes.filter((l) => l.classe === "investissement").map((l) => ({ id: l.id, libelle: l.libelle, categorie: categories, dureeVieAns: 3, mensuel: l.mensuel })),
    apportEspeces: fin.apport.especes,
    apportsNature: [{ libelle: "Terrain", valeur: fin.apport.natureRetenu }],
    financement: fin.mois,
    tresorerieCumul: r.tresorerieMensuelle.map((t) => t.cumul),
    exercices: r.annees.map((a) => ({ an: a.an, resultat: a.resultat, prelevementsNets: a.prelevementsNets })),
  });

describe("bilan SYSCOHADA (M9)", () => {
  const b = bilan();

  it("actif = passif à la clôture de chaque année", () => {
    expect(b.exercices).toHaveLength(3);
    b.exercices.forEach((x) => {
      expect(x.equilibre).toBe(true);
      expect(Math.abs(x.actif.total - x.passif.total)).toBeLessThanOrEqual(x.moisCloture / 2 + 1);
    });
    expect(b.controles.map((c) => c.code)).not.toContain("BILAN_DESEQUILIBRE");
  });

  it("la subvention d'investissement est en capitaux propres, reprise au résultat en produit HAO ; celle d'exploitation est un produit d'exploitation", () => {
    const an1 = b.exercices[0];
    expect(an1.hao.produitsReprisesSubventionsInvestissement).toBeGreaterThan(0);
    expect(an1.hao.produitsSubventionsExploitation).toBeGreaterThan(0);
    expect(an1.passif.capitauxPropres.subventionsInvestissement).toBeGreaterThan(0);
    // En fin de reprise (3 ans après l'encaissement au mois 3 : mois 39 > 36), il reste une subvention non reprise.
    expect(b.exercices[2].passif.capitauxPropres.subventionsInvestissement).toBeGreaterThan(0);
  });

  it("l'apport en nature est à l'actif et au capital ; la dette vient de l'encours de M6", () => {
    const an1 = b.exercices[0];
    expect(an1.actif.immobilise.apportsEnNature).toBe(400_000);
    expect(an1.passif.capitauxPropres.capital).toBe(700_000);
    expect(an1.passif.dettesFinancieres).toBe(fin.mois[12].encours);
  });

  it("les actifs biologiques sont présentés à part quand l'appelant les déclare", () => {
    const bio = bilan("biologique");
    expect(bio.exercices[0].actif.immobilise.biologiques).toBeGreaterThan(0);
    expect(bio.exercices[0].actif.immobilise.corporelles).toBe(0);
    expect(bio.controles.map((c) => c.code)).not.toContain("ACTIFS_BIOLOGIQUES_NON_DECLARES");
    expect(b.controles.map((c) => c.code)).toContain("ACTIFS_BIOLOGIQUES_NON_DECLARES");
  });

  it("dit ce qu'il ne modélise pas (stocks, créances)", () => {
    expect(b.controles.map((c) => c.code)).toContain("STOCKS_CREANCES_NON_MODELISES");
  });

  it("un bilan qui ne boucle pas est bloquant, jamais corrigé en silence", () => {
    const faux = calculerBilan({
      horizonMois: 12,
      apportEspeces: 100,
      financement: [],
      tresorerieCumul: new Array(13).fill(0),
      exercices: [{ an: 1, resultat: 0, prelevementsNets: 0 }],
    });
    expect(faux.exercices[0].equilibre).toBe(false);
    expect(faux.controles.find((c) => c.code === "BILAN_DESEQUILIBRE")?.niveau).toBe("bloquant");
  });
});
