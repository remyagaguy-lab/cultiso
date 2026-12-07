/** @jest-environment node */
import {
  ETAT_VIDE,
  ajouterDevisB2bLocal,
  enregistrerReceptionCommandeLocal,
  estEtatLocal,
  injecterReceptionDansGestionLocal,
  majStatutDevisB2bLocal,
  marketplaceEffective,
} from "@/lib/local/etat";

describe("Lot C : Devis B2B, Réception OTP et injection Gestion", () => {
  it("gère le cycle devis B2B -> activation contrat récurrent", () => {
    let etat = ajouterDevisB2bLocal(ETAT_VIDE, {
      id: "b2b-test-1",
      produitLibelle: "Tomates fermes",
      typeDemande: "contrat_recurrent",
      quantiteParEcheance: 200,
      unite: "kg",
      frequence: "hebdomadaire",
      prixCibleFcfa: 520,
      fournisseurNom: "Coopératives Plateaux",
      pays: "TG",
      statut: "envoyee",
      creeLe: "2026-12-03T08:00:00Z",
    });
    etat = majStatutDevisB2bLocal(etat, "b2b-test-1", "active");
    expect(estEtatLocal(etat)).toBe(true);
    const m = marketplaceEffective(etat);
    expect(m.devisB2bAjoutes).toHaveLength(1);
    expect(m.devisB2bAjoutes?.[0].statut).toBe("active");
  });

  it("valide la réception OTP et injecte une seule fois l'opération comptable dans Gestion", () => {
    let etat = enregistrerReceptionCommandeLocal(ETAT_VIDE, "suivi-1", {
      otpValide: true,
      codeOtpSaisi: "482910",
      poidsConstateKg: 198,
      temperatureC: 4.1,
      consignesCaissesRendues: 4,
      noteProduit: 5,
      noteLivreur: 5,
    });
    etat = injecterReceptionDansGestionLocal(etat, {
      commandeId: "suivi-1",
      cycleId: "cycle-tomate-1",
      libelle: "Achat Marché #CLT-2026-084",
      montantFcfa: 68000,
      sens: "achat",
      membreId: "membre-1",
      creeLe: "2026-12-03T08:30:00Z",
    });
    // Seconde injection idempotente refusée
    etat = injecterReceptionDansGestionLocal(etat, {
      commandeId: "suivi-1",
      cycleId: "cycle-tomate-1",
      libelle: "Doublon",
      montantFcfa: 68000,
      sens: "achat",
      membreId: "membre-1",
      creeLe: "2026-12-03T08:31:00Z",
    });

    expect(estEtatLocal(etat)).toBe(true);
    expect(etat.journal).toHaveLength(1);
    expect(etat.journal[0].type).toBe("depense");
    expect(etat.journal[0].montant).toBe(68000);
    expect(marketplaceEffective(etat).receptionsConfirmees?.["suivi-1"]?.injecteGestion).toBe(true);
  });
});
