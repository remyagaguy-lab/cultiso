import { previsualiserModeleCycle, remapperCalendrierModele } from "../templates";
import type { Cycle } from "@/lib/demo/types";

const CYCLE_MODELE: Cycle = {
  id: "cy-modele-1",
  activite_id: "act-tomate",
  nom: "Tomate contre-saison",
  statut: "en_cours",
  debut_jour: 0,
  fin_prevue_jour: 90,
  taille: { valeur: 0.5, unite: "ha" },
  taches: [
    {
      id: "t1",
      ordre: 1,
      titre: "Pépinière",
      categorie: "preparation",
      debut_jour: 0,
      duree_jours: 2,
      etat: "terminee",
      assigne_a: "u1",
      fiche: {
        statut_contenu: "validee",
        produit_et_dose_bloques: false,
        action: "Semer en planches",
        interet: "Levée homogène",
        erreurs: "Trop d'eau",
        indicateur: "80 % levée",
      },
    },
    {
      id: "t2",
      ordre: 2,
      titre: "Traitement fongicide",
      categorie: "traitement",
      debut_jour: 5, // si J0 = lundi 2027-02-01 -> J+5 = samedi 2027-02-06
      duree_jours: 1,
      etat: "terminee",
      assigne_a: "u1",
      fiche: {
        statut_contenu: "brouillon_ia",
        produit_et_dose_bloques: true,
        action: "Attendre validation expert",
        interet: "Prévenir mildiou",
        erreurs: "Surdosage",
        indicateur: "Feuilles saines",
      },
    },
  ],
  lignes_charges: [
    { cle: "semences", libelle: "Semences", unite: "sachet", quantite: 4, prix_unitaire: 15000, origine: "reference" },
  ],
  lignes_revenus: [
    { cle: "vente", libelle: "Vente tomates", unite: "kg", quantite: 5000, prix_unitaire: 250, origine: "estimation" },
  ],
  operations: [],
};

describe("Moteur de templates ClickUp-like (templates.ts)", () => {
  test("previsualiserModeleCycle compte tâches, fiches, verrouillage et budget", () => {
    const res = previsualiserModeleCycle(CYCLE_MODELE);
    expect(res.nbTaches).toBe(2);
    expect(res.nbFiches).toBe(2);
    expect(res.nbFichesVerrouillees).toBe(1);
    expect(res.nbLignesCharges).toBe(1);
    expect(res.nbLignesRevenus).toBe(1);
    expect(res.budgetPrevuFcfa).toBe(60000);
    expect(res.revenuPrevuFcfa).toBe(1250000);
    expect(res.dureeTotaleJours).toBe(90);
    expect(res.phasesCouvertes).toEqual(["Préparer", "Conduire"]);
  });

  test("remapperCalendrierModele applique le décalage J0 et remet les tâches à faire", () => {
    const nouveau = remapperCalendrierModele(CYCLE_MODELE, "act-2", "cy-new", {
      nouveauNom: "Campagne 2027",
      decalageJ0: 10,
      importerTaches: true,
      importerFiches: true,
      importerBudget: true,
      remettreToutAFaire: true,
    });
    expect(nouveau.id).toBe("cy-new");
    expect(nouveau.activite_id).toBe("act-2");
    expect(nouveau.nom).toBe("Campagne 2027");
    expect(nouveau.debut_jour).toBe(10);
    expect(nouveau.fin_prevue_jour).toBe(100);
    const taches = nouveau.taches ?? [];
    expect(taches[0].debut_jour).toBe(10);
    expect(taches[0].etat).toBe("en_cours");
    expect(taches[1].debut_jour).toBe(15);
    expect(taches[1].etat).toBe("a_faire");
    expect(taches[1].fiche?.produit_et_dose_bloques).toBe(true);
    expect(nouveau.lignes_charges).toHaveLength(1);
  });

  test("ignorerWeekEnds décale un samedi vers le lundi suivant (+2 jours)", () => {
    const nouveau = remapperCalendrierModele(CYCLE_MODELE, "act-2", "cy-we", {
      decalageJ0: 0,
      importerTaches: true,
      importerFiches: false,
      importerBudget: false,
      remettreToutAFaire: true,
      ignorerWeekEnds: true,
      dateReferenceIso: "2027-02-01", // lundi
    });
    // t1 est J+0 (lundi) -> reste 0 ; t2 est J+5 (samedi) -> décalé à J+7 (lundi)
    const taches = nouveau.taches ?? [];
    expect(taches[0].debut_jour).toBe(0);
    expect(taches[1].debut_jour).toBe(7);
    expect(taches[0].fiche).toBeUndefined();
    expect(nouveau.lignes_charges).toHaveLength(0);
  });
});
