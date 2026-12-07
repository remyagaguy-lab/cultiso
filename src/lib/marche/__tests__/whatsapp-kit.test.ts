/** @jest-environment node */
import {
  COMMUNAUTES_WHATSAPP_DEFAUT,
  LISTE_PAYS_UEMOA,
  PAYS_UEMOA_CONFIG,
  calculerAcompteEtSolde,
  construireLienWaMe,
  genererMessageCommandeWhatsApp,
  genererMessageReponseDemande,
  genererMessageWhatsAppProduit,
  genererPromptAffichePro,
  parserNoteRapideProduit,
} from "../whatsapp-kit";
import {
  BESOINS_CULTIPLAN_PASSERELLE,
  DEMANDES_MARCHE_DEMO,
  OFFRES_CATALOGUE_MARCHE,
} from "@/lib/demo/marche-catalogue";
import {
  ETAT_VIDE,
  ajouterDemandeMarcheLocal,
  contribuerGroupementDemandeLocal,
  estEtatLocal,
  majConfigCommunauteWhatsappLocal,
  marketplaceEffective,
} from "@/lib/local/etat";

describe("moteur WhatsApp Point B & Prompt Affiche Pro", () => {
  it("couvre les 5 pays cibles (Togo, Bénin, Côte d'Ivoire, Sénégal, Guinée) avec opérateurs Mobile Money", () => {
    expect(LISTE_PAYS_UEMOA.map((p) => p.code)).toEqual(["TG", "BJ", "CI", "SN", "GN"]);
    expect(PAYS_UEMOA_CONFIG.TG.operateursMobileMoney).toContain("Mixx by Yas (T-Money)");
    expect(PAYS_UEMOA_CONFIG.CI.operateursMobileMoney).toContain("Wave CI");
    expect(COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.lienInvitation).toBe(
      "https://chat.whatsapp.com/HHin0EAig7XBL3oM0RUOMa",
    );
    expect(COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation).toBe(
      "https://chat.whatsapp.com/FCi0cFFFSBj6Tx8mHCIxbI?s=cl&p=a&iam=2",
    );
    expect(COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation).toBe(
      "https://whatsapp.com/channel/0029VaB5rz57oQhm5fFmdi3h",
    );
  });

  it("génère un Prompt Affiche Pro structuré prêt pour ChatGPT/Gemini (9:16, 1:1, 4:5) sans générer d'image", () => {
    const prompt = genererPromptAffichePro({
      titreProduit: "Poulet de chair vif · Lot ferme",
      prixFcfa: 2050,
      unite: "kg",
      prixHorecaFcfa: 1950,
      prixGrosFcfa: 1850,
      quantiteDisponible: "120 kg (~60 sujets)",
      ville: "Kpalimé",
      pays: "TG",
      vendeurNom: "Domaine de Kloto",
      poidsVariable: true,
      preventeJours: 15,
      format: "statut_9_16",
      style: "marche_terroir",
    });

    expect(prompt).toContain("ChatGPT Images / Gemini");
    expect(prompt).toContain("9:16 vertical");
    expect(prompt).toContain("20 % inférieurs épurés");
    expect(prompt).toContain("2 050 FCFA / kg");
    expect(prompt).toContain("1 950 FCFA / kg");
    expect(prompt).toContain("PRÉ-VENTE J-15");
    expect(prompt).toContain("Pesée exacte confirmée avant lien Mobile Money");
  });

  it("génère des liens wa.me valides avec ou sans numéro cible", () => {
    const msg = genererMessageWhatsAppProduit({
      titreProduit: "Gari blanc fin de Kpalimé",
      prixFcfa: 450,
      unite: "kg",
      quantiteDisponible: "120 kg",
      ville: "Kpalimé",
      pays: "TG",
      vendeurNom: "Domaine de Kloto",
      delaiLivraison: "Livraison 24–48 h",
    });
    expect(msg).toContain("450 FCFA / kg");
    expect(construireLienWaMe({ message: msg })).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(construireLienWaMe({ telephone: "+228 90 12 34 56", message: "Test" })).toBe(
      "https://wa.me/22890123456?text=Test",
    );
  });

  it("calcule proprement l'acompte 30 % et le message de commande multi-pays", () => {
    expect(calculerAcompteEtSolde(100000, 30)).toEqual({ acompteFcfa: 30000, soldeFcfa: 70000 });
    const msgCmd = genererMessageCommandeWhatsApp({
      reference: "#CLT-2026-901",
      articles: [{ titre: "Tilapia", varianteLibelle: "Caisse 10 kg", quantite: 2, sousTotalFcfa: 37000 }],
      pays: "BJ",
      destination: "Cotonou · Akpakpa",
      modePaiement: "MTN MoMo Bénin",
      modeLivraison: "tournee_cluster",
      totalFcfa: 39500,
      acompteFcfa: 11850,
      poidsAConfirmer: true,
    });
    expect(msgCmd).toContain("Bénin");
    expect(msgCmd).toContain("Tournée Cluster quartier");
    expect(msgCmd).toContain("Acompte 30 % (11 850 FCFA)");
    expect(msgCmd).toContain("Lot à poids variable");
  });

  it("analyse une note rapide vocale ou WhatsApp en fiche structurée", () => {
    const parsed = parserNoteRapideProduit("120 poulets prêts vendredi à Agoè, 3500 FCFA");
    expect(parsed.categorie).toBe("elevage");
    expect(parsed.poidsVariable).toBe(true);
    expect(parsed.stockKg).toBe(240);
    expect(parsed.prixFcfaKg).toBe(3500);
    expect(parsed.ville).toBe("Lomé · Agoè");
    expect(parsed.pays).toBe("TG");
    expect(parsed.delaiLivraison).toContain("vendredi");

    const parsedCi = parserNoteRapideProduit("2 tonnes maïs sec à Bouaké 280 F/kg");
    expect(parsedCi.categorie).toBe("cereales");
    expect(parsedCi.stockKg).toBe(2000);
    expect(parsedCi.prixFcfaKg).toBe(280);
    expect(parsedCi.pays).toBe("CI");
    expect(parsedCi.ville).toBe("Bouaké");
  });

  it("gère la réponse #JeCherche, le groupement coopératif et la config WhatsApp dans EtatLocal", () => {
    expect(OFFRES_CATALOGUE_MARCHE.some((o) => o.categorie === "machines_froid")).toBe(true);
    expect(OFFRES_CATALOGUE_MARCHE.some((o) => o.categorie === "economie_circulaire")).toBe(true);
    expect(BESOINS_CULTIPLAN_PASSERELLE.length).toBeGreaterThanOrEqual(3);
    expect(DEMANDES_MARCHE_DEMO.length).toBeGreaterThanOrEqual(4);

    const msgReponse = genererMessageReponseDemande({
      demandeTitre: DEMANDES_MARCHE_DEMO[0].titre,
      acheteurNom: DEMANDES_MARCHE_DEMO[0].acheteurNom,
      villeAcheteur: DEMANDES_MARCHE_DEMO[0].ville,
      paysAcheteur: DEMANDES_MARCHE_DEMO[0].pays,
      vendeurNom: "Domaine de Kloto",
      prixProposeFcfaKg: 2050,
      volumeDisponible: "150 kg",
    });
    expect(msgReponse).toContain("#JeCherche");

    let etat = ajouterDemandeMarcheLocal(ETAT_VIDE, {
      id: "dem-loc-1",
      titre: "500 kg gari blanc pour cantine",
      categorie: "transformation",
      volumeCibleKg: 500,
      budgetPlafondFcfaKg: 450,
      acheteurNom: "Lycée Technique",
      typeAcheteur: "HORECA & Restauration",
      ville: "Lomé",
      pays: "TG",
      delaiSouhaite: "Sous 7 jours",
      groupementEligible: true,
      engagementsKg: 0,
      creeLe: "2026-12-02T12:00:00Z",
    });
    etat = contribuerGroupementDemandeLocal(etat, "dem-loc-1", 150);
    etat = majConfigCommunauteWhatsappLocal(etat, {
      telephoneVendeurWhatsapp: "+228 91 00 00 00",
    });

    expect(estEtatLocal(etat)).toBe(true);
    const m = marketplaceEffective(etat);
    expect(m.demandesAjoutees).toHaveLength(1);
    expect(m.engagementsGroupement?.["dem-loc-1"]).toBe(150);
    expect(m.configWhatsapp?.telephoneVendeurWhatsapp).toBe("+228 91 00 00 00");
  });
});
