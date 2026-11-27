/** @jest-environment node */
import { calculerFinances, type EntreeMainOeuvre } from "@/moteurs";
import type { LigneChargeBudget } from "@/moteurs/budget";
import type { FicheTechnique } from "@/referentiel/calendrier";
import { choisirSeuils, versLiens, type LienIntrant } from "@/referentiel/controles";
import { analyserDebouches, type CircuitRef } from "../debouches";
import { appliquerReferenceItineraire, besoinsHeuresDepuisItineraire, emploiDepuisMembres, ligneRevenuDePlan } from "../controles-donnees";

// Toutes les valeurs ci-dessous sont d'ESSAI, inventées pour ces tests seulement.

describe("seuils des contrôles (ref.seuils_controles)", () => {
  const ligne = (o: Record<string, unknown>) => ({ code: "ecart_intrants", valeur: 0.2, pays: null, speculation_code: null, source: "Source d'essai", statut: "brouillon_ia", ...o });

  it("aucune ligne : aucun seuil (jamais de valeur par défaut)", () => {
    expect(choisirSeuils([])).toEqual({ seuilsControles: {}, retenus: [], ambigus: [] });
  });
  it("une ligne générale s'applique ; le seuil porte sa source et son statut", () => {
    const r = choisirSeuils([ligne({})]);
    expect(r.seuilsControles).toEqual({ ecartIntrants: 0.2 });
    expect(r.retenus[0]).toMatchObject({ source: "Source d'essai", statut: "brouillon_ia" });
  });
  it("le plus précis l'emporte ; deux seuils de même précision : ambigu, aucun retenu", () => {
    expect(choisirSeuils([ligne({}), ligne({ pays: "TG", valeur: 0.3 })], { pays: "TG" }).seuilsControles.ecartIntrants).toBe(0.3);
    expect(choisirSeuils([ligne({}), ligne({ pays: "TG", valeur: 0.3 })], { pays: "BF" }).seuilsControles.ecartIntrants).toBe(0.2);
    const amb = choisirSeuils([ligne({ pays: "TG" }), ligne({ pays: "TG", valeur: 0.4 })], { pays: "TG" });
    expect(amb.seuilsControles).toEqual({});
    expect(amb.ambigus).toEqual(["ecart_intrants"]);
  });
  it("une ligne invalide (valeur nulle, code inconnu) est ignorée", () => {
    expect(choisirSeuils([ligne({ valeur: 0 }), ligne({ code: "autre" })]).seuilsControles).toEqual({});
  });
});

describe("INTRANTS_ECART_ITINERAIRE : lien modèle de charge ↔ fiche technique", () => {
  const fiche = (valeurs: Partial<FicheTechnique["valeurs"][number]>[]): FicheTechnique => ({
    variante: "essai",
    sources: ["Document d'essai p. 1"],
    statut: "brouillon_ia",
    valeurs: valeurs.map((v) => ({ code: "fumure_couverture", intrant: "npk", min: 250, unite: "kg par ha", source: "s", dateSource: "2026-11-27", statut: "brouillon_ia" as const, ...v })),
  });
  const lien: LienIntrant = { modeleChargeId: "m1", variante: "essai", codeFiche: "fumure_couverture", intrant: "npk", uniteModele: "kg", uniteEchelle: "ha", uniteFiche: "kg par ha", source: "Lien d'essai", statut: "brouillon_ia" };
  const charge = (o: Partial<LigneChargeBudget> = {}): LigneChargeBudget =>
    ({ id: "c1", libelle: "Engrais NPK", typeCharge: "intrants", quantite: 1000, unite: "kg", prixUnitaire: 500, nature: "variable", classe: "exploitation", base: "cycle", modeleId: "m1", atelierId: "a1", ...o }) as LigneChargeBudget;
  const ateliers = [{ atelierId: "a1", speculationCode: "x", taille: 2 }];

  it("somme les apports datés, multiplie par la taille de l'atelier et alimente le contrôle du moteur", () => {
    const c = charge();
    const notes = appliquerReferenceItineraire([c], ateliers, [lien], { x: [fiche([{ joursApresRepere: 14 }, { joursApresRepere: 35 }])] });
    expect(c.referenceItineraire?.quantite).toBe((250 + 250) * 2);
    expect(c.referenceItineraire?.source).toContain("Document d'essai p. 1");
    expect(notes[0]).toContain("comparée à l'itinéraire");
    const f = calculerFinances({
      charges: [{ ...c, referenceItineraire: c.referenceItineraire }],
      revenus: [{ id: "r1", libelle: "Vente", typeRevenu: "principal", quantite: { pessimiste: 1, realiste: 1, optimiste: 1 }, prixUnitaire: 1_000_000 }],
      horizonAnnees: 1,
      seuilsControles: { ecartIntrants: 0.2 },
    }).scenarios.realiste.controles.find((x) => x.code === "INTRANTS_ECART_ITINERAIRE");
    expect(f?.niveau).toBe("ok");
    const trop = calculerFinances({
      charges: [{ ...c, quantite: 1500, referenceItineraire: c.referenceItineraire }],
      revenus: [{ id: "r1", libelle: "Vente", typeRevenu: "principal", quantite: { pessimiste: 1, realiste: 1, optimiste: 1 }, prixUnitaire: 1_000_000 }],
      horizonAnnees: 1,
      seuilsControles: { ecartIntrants: 0.2 },
    }).scenarios.realiste.controles.find((x) => x.code === "INTRANTS_ECART_ITINERAIRE");
    expect(trop?.niveau).toBe("alerte");
  });

  it("une fourchette donne son milieu, et la source le dit", () => {
    const c = charge();
    appliquerReferenceItineraire([c], [{ atelierId: "a1", speculationCode: "x", taille: 1 }], [lien], { x: [fiche([{ min: 200, max: 300 }])] });
    expect(c.referenceItineraire?.quantite).toBe(250);
    expect(c.referenceItineraire?.source).toContain("milieu de la fourchette");
  });

  it("unité incomparable (forfait), fiche sans la valeur ou pas de lien : rien n'est alimenté", () => {
    const forfait = charge({ unite: "forfait" });
    expect(appliquerReferenceItineraire([forfait], ateliers, [lien], { x: [fiche([{}])] })[0]).toContain("unité");
    expect(forfait.referenceItineraire).toBeUndefined();
    const sansValeur = charge();
    expect(appliquerReferenceItineraire([sansValeur], ateliers, [lien], { x: [fiche([{ intrant: "autre" }])] })[0]).toContain("ne trouve aucune valeur");
    const sansLien = charge({ modeleId: "m2" });
    expect(appliquerReferenceItineraire([sansLien], ateliers, [lien], { x: [fiche([{}])] })).toEqual([]);
    expect(sansLien.referenceItineraire).toBeUndefined();
  });

  it("les liens lus en base sont validés (une ligne incomplète est ignorée)", () => {
    expect(versLiens([{ modele_charge_id: "m1", variante: "v", code_fiche: "fumure_fond", intrant: "i", unite_modele: "kg", unite_echelle: "ha", unite_fiche: "kg par ha", source: "s", statut: "brouillon_ia" }, { modele_charge_id: "m1" }])).toHaveLength(1);
  });
});

describe("main d'oeuvre : heures par mois et emploi des lignes", () => {
  it("heures par mois de l'itinéraire × taille, décalées au mois de départ, sans dépasser le mois 12", () => {
    expect(besoinsHeuresDepuisItineraire([10, 20, 30], { taille: 2, debutMois: 11 })).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 40]);
    expect(besoinsHeuresDepuisItineraire([5], { taille: 1, debutMois: 1, cyclesParAn: 2 })).toEqual([5, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0]);
  });

  const membres: NonNullable<EntreeMainOeuvre["membres"]> = [
    { id: "s1", libelle: "Ouvrier 1", type: "saisonnier", heuresParMois: [0, 0, 0, 100, 100, 100, 0, 0, 0, 0, 0, 0] },
    { id: "s2", libelle: "Ouvrier 2", type: "saisonnier", heuresParMois: [0, 0, 0, 0, 100, 100, 100, 0, 0, 0, 0, 0] },
    { id: "e1", libelle: "Employé", type: "salarie", heuresParMois: 160 },
  ];
  it("effectif et mois travaillés viennent des membres ; le salaire seulement de l'appelant", () => {
    expect(emploiDepuisMembres(membres, "saisonnier")).toEqual({ effectif: 2, saisonnier: true, moisTravailles: [4, 5, 6, 7] });
    expect(emploiDepuisMembres(membres, "salarie", { valeur: 65_000, source: "devis d'essai" })).toMatchObject({ effectif: 1, saisonnier: false, salaireMensuel: 65_000 });
    expect(emploiDepuisMembres(membres.filter((m) => m.type === "famille"), "salarie")).toBeNull();
  });
  it("les contrôles du moteur se déclenchent : saisonniers payés 12 mois, masse salariale incohérente", () => {
    const emploi = emploiDepuisMembres(membres, "saisonnier", { valeur: 65_000, source: "devis d'essai" })!;
    const f = calculerFinances({
      charges: [{ id: "mo", libelle: "Ouvriers", typeCharge: "main_oeuvre", quantite: 1, prixUnitaire: 390_000, nature: "variable", classe: "exploitation", moisDecaissement: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], emploi }],
      revenus: [{ id: "r1", libelle: "Vente", typeRevenu: "principal", quantite: { pessimiste: 1, realiste: 1, optimiste: 1 }, prixUnitaire: 1_000_000 }],
      horizonAnnees: 1,
      seuilsControles: { ecartMasseSalariale: 0.1 },
    }).scenarios.realiste.controles;
    expect(f.find((c) => c.code === "MAIN_OEUVRE_SAISONNIERE")?.niveau).toBe("alerte");
    expect(f.find((c) => c.code === "MASSE_SALARIALE")?.niveau).toBe("alerte");
  });
});

describe("débouchés (R3) → lignes de revenu du plan", () => {
  const circuitsRef: CircuitRef[] = [{ code: "marche_local", libelle: "Marché local", contractuel: false }];
  it("le client et le volume absorbable passent dans la ligne, et le moteur signale le volume hors débouché", () => {
    const analyse = analyserDebouches(
      { produit: "Tomate", unite: "kg", volumeAn: { pessimiste: 800, realiste: 1000, optimiste: 1200 }, circuits: [{ circuit: "marche_local", part: 1, client: "Revendeuses", prix: 300, volumeAbsorbable: 600 }] },
      circuitsRef,
    );
    const lignes = analyse.lignesRevenu.map((v) => ligneRevenuDePlan(v, "kg", null));
    expect(lignes[0]).toMatchObject({ sens: "revenu", unite: "kg", controles: { client: "Revendeuses", debouche: { volumeAbsorbable: 600 } } });
    const controles = calculerFinances({ charges: [], revenus: analyse.lignesRevenu, horizonAnnees: 1 }).scenarios.realiste.controles;
    expect(controles.find((c) => c.code === "VOLUME_HORS_DEBOUCHE")?.niveau).toBe("alerte");
    expect(controles.find((c) => c.code === "CONCENTRATION_CLIENT")).toBeDefined();
  });
});
