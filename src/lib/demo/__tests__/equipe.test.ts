/** @jest-environment node */
import "@/lib/demo/test-support";
import { formatFcfa, membre } from "..";
import { aDeciderPour, alertesPour, toutesLesAlertes } from "../alertes";
import {
  PLACES_INCLUSES,
  accepter,
  ajouterPlace,
  definirEquipe,
  desactiver,
  enPause,
  equipeActuelle,
  equipeDeBase,
  etatKloto,
  equipeTerrain,
  externes,
  inviter,
  ajusterPlaces,
  annulerInvitation,
  aUnAcces,
  peutInviterPoste,
  raisonSansAcces,
  reglerGerantInvite,
  membresEffectifs,
  mettreEnPause,
  mettreEquipeEnPause,
  peutVoirContact,
  peutVoirHeures,
  placesUtilisees,
  posteEffectif,
  reactiver,
  verifierInvitation,
} from "../equipe";
import { composerVue } from "../vues";
import { creancesDuCycle, cycle } from "..";
import type { DemandeInvitation } from "../equipe";
import type { EquipeEtat } from "../types";

const akouvi = membre("m-akouvi")!;
const koffi = membre("m-koffi")!;
const yao = membre("m-yao")!;
const afi = membre("m-afi")!;
const mawuli = membre("m-mawuli")!;
const edem = membre("m-edem")!;

afterEach(() => definirEquipe(null));

/** Akouvi seule : l'état de départ de la démo, comme à la création d'une entreprise. */
function seule(): EquipeEtat {
  return equipeDeBase();
}

const demandeGerant: DemandeInvitation = { poste: "gerant", membreId: "m-koffi", nom: "Koffi Agbodjan", activites: "toutes", statutTravail: "salarie" };
const demandeResp: DemandeInvitation = { poste: "responsable_activite", membreId: "m-yao", nom: "Yao Dogbé", activites: ["act-poulet"], statutTravail: "salarie" };

describe("places de pilotage", () => {
  it("Kloto : 4 places de pilotage sur 5, le comptable de cabinet est externe, l'ouvrier est équipe de terrain", () => {
    const e = etatKloto("complet");
    expect(placesUtilisees(e)).toBe(4);
    expect(PLACES_INCLUSES).toBe(5);
    expect(externes(e).map((a) => a.membreId)).toEqual(["m-edem"]);
    expect(equipeTerrain(e).map((a) => a.membreId)).toEqual(["m-mawuli"]);
  });

  it("une invitation de gérant prend une place ; un opérateur n'en prend aucune", () => {
    const e = seule();
    expect(placesUtilisees(e)).toBe(1);
    const v = verifierInvitation(e, demandeGerant);
    expect(v).toMatchObject({ ok: true, occupePlace: true, placesApres: 2, limiteAtteinte: false });
    const op = verifierInvitation(e, { poste: "operateur", membreId: "m-mawuli", nom: "Mawuli Tété", activites: ["act-tomate"], statutTravail: "saisonnier" });
    expect(op).toMatchObject({ ok: true, occupePlace: false, placesApres: 1 });
  });

  it("une personne qui tient deux postes ne prend qu'une place", () => {
    let e = seule();
    e = accepter(inviter(e, demandeGerant, "a1", "t"), "a1");
    e = accepter(inviter(e, { poste: "commercial", membreId: "m-koffi", nom: "Koffi Agbodjan", activites: "toutes", statutTravail: "salarie" }, "a2", "t"), "a2");
    expect(placesUtilisees(e)).toBe(2);
  });

  it("à la limite, l'invitation demande le choix de l'entrepreneur ; ajouter une place l'autorise", () => {
    let e = etatKloto("complet");
    e = accepter(inviter(e, { poste: "commercial", membreId: null, nom: "Ama", contact: "90 00 00 00", activites: "toutes", statutTravail: "salarie" }, "n1", "t"), "n1");
    expect(placesUtilisees(e)).toBe(5);
    const v = verifierInvitation(e, { poste: "commercial", membreId: null, nom: "Esso", contact: "90 11 11 11", activites: "toutes", statutTravail: "salarie" });
    expect(v).toMatchObject({ ok: true, limiteAtteinte: true, placesApres: 6 });
    expect(placesUtilisees(ajouterPlace(e))).toBe(5);
  });

  it("la pause libère la place et coupe l'accès, la réactivation relance l'invitation", () => {
    let e = etatKloto("complet");
    const at = e.attributions.find((a) => a.membreId === "m-yao")!;
    e = mettreEnPause(e, at.id);
    expect(placesUtilisees(e)).toBe(3);
    expect(enPause(e)).toHaveLength(1);
    e = reactiver(e, [at.id], "t");
    expect(e.attributions.find((a) => a.id === at.id)!.statut).toBe("en_attente");
    expect(placesUtilisees(e)).toBe(4);
  });

  it("la pause de fin de campagne met en pause l'équipe, jamais le dirigeant ni les externes", () => {
    const e = mettreEquipeEnPause(etatKloto("complet"));
    expect(enPause(e).map((a) => a.membreId).sort()).toEqual(["m-afi", "m-koffi", "m-mawuli", "m-yao"]);
    expect(placesUtilisees(e)).toBe(1);
  });
});

describe("activation par invitation (R1 à R7)", () => {
  it("pas d'invitation sans personne nommée ni contact", () => {
    const e = seule();
    expect(verifierInvitation(e, { ...demandeGerant, membreId: null, nom: "" })).toMatchObject({ ok: false });
    expect(verifierInvitation(e, { ...demandeGerant, membreId: null, nom: "Ama" })).toMatchObject({ ok: false });
  });

  it("le dirigeant n'est pas activable, un seul gérant, un seul responsable par activité", () => {
    expect(verifierInvitation(seule(), { ...demandeGerant, poste: "dirigeant" })).toMatchObject({ ok: false });
    const e = inviter(seule(), demandeGerant, "a1", "t");
    expect(verifierInvitation(e, { ...demandeGerant, membreId: "m-afi", nom: "Afi" })).toMatchObject({ ok: false });
    const f = inviter(seule(), demandeResp, "a2", "t");
    expect(verifierInvitation(f, { ...demandeResp, membreId: "m-afi", nom: "Afi" })).toMatchObject({ ok: false });
    expect(verifierInvitation(f, { poste: "responsable_activite", membreId: "m-afi", nom: "Afi", activites: ["act-gari"], statutTravail: "salarie" })).toMatchObject({ ok: true });
  });

  it("un poste en attente reste à l'exploitant tant que l'invitation n'est pas acceptée (R3)", () => {
    definirEquipe(inviter(seule(), demandeGerant, "a1", "t"));
    expect(posteEffectif("gerant")).toBe("dirigeant");
    expect(composerVue(koffi).vue).toBe("sans_acces");
    definirEquipe(accepter(equipeActuelle(), "a1"));
    expect(posteEffectif("gerant")).toBe("gerant");
    expect(composerVue(koffi).vue).toBe("gerant");
  });

  it("désactiver rend le poste à l'exploitant (R6)", () => {
    let e = etatKloto("complet");
    e = desactiver(e, e.attributions.find((a) => a.membreId === "m-koffi")!.id);
    definirEquipe(e);
    expect(posteEffectif("gerant")).toBe("dirigeant");
    expect(posteEffectif("stock")).toBe("dirigeant");
    expect(posteEffectif("operateur", "act-tomate")).toBe("operateur");
  });

  it("une personne invitée par nom et contact devient un membre à l'acceptation", () => {
    const e = accepter(inviter(seule(), { poste: "stock", membreId: null, nom: "Ama Tchalla", contact: "90 00 00 00", activites: "toutes", statutTravail: "salarie" }, "n1", "t"), "n1");
    const m = membresEffectifs(e).find((x) => x.nom === "Ama Tchalla")!;
    expect(m.id).toBe("m-inv-n1");
    expect(m.role).toBe("ouvrier");
  });
});

describe("trois états de Kloto : l'Accueil se recompose", () => {
  it("1. Akouvi seule : vue Exploitant, rien sur l'équipe", () => {
    definirEquipe(seule());
    const c = composerVue(akouvi);
    expect(c.vue).toBe("exploitant");
    expect(c.equipe).toBe(false);
    expect(c.tuiles).toEqual(["aujourdhui", "decider", "sante", "prochaine", "argent"]);
    expect(c.tuiles).not.toContain("supervision");
    expect(c.cartes.every((x) => x.densite === "niveau")).toBe(true);
  });

  it("2. avec Koffi gérant : Koffi reçoit l'exécution, Akouvi passe à la supervision", () => {
    let e = seule();
    e = accepter(inviter(e, demandeGerant, "g", "t"), "g");
    definirEquipe(e);
    const k = composerVue(koffi);
    expect(k.vue).toBe("gerant");
    expect(k.tuiles).toEqual(["retards", "avancement", "stocks", "saisie_equipe", "encaisser"]);
    const a = composerVue(akouvi);
    expect(a.vue).toBe("proprietaire");
    expect(a.tuiles).toEqual(["decider", "sante", "prochaine", "argent", "supervision"]);
  });

  it("3. avec Yao responsable de l'élevage : la carte technique passe à Yao, les autres gardent le feu et un chiffre clé", () => {
    let e = seule();
    e = accepter(inviter(e, demandeGerant, "g", "t"), "g");
    e = accepter(inviter(e, demandeResp, "r", "t"), "r");
    definirEquipe(e);
    const y = composerVue(yao);
    expect(y.vue).toBe("responsable");
    expect(y.cartes).toEqual([{ activiteId: "act-poulet", densite: "complet" }]);
    expect(composerVue(akouvi).cartes.find((c) => c.activiteId === "act-poulet")!.densite).toBe("supervision");
    expect(composerVue(koffi).cartes.find((c) => c.activiteId === "act-poulet")!.densite).toBe("supervision");
    expect(composerVue(koffi).cartes.find((c) => c.activiteId === "act-tomate")!.densite).toBe("niveau");
  });

  it("chaîne de repli : un gérant sans poste Stock garde les stocks, puis les perd quand le poste est activé", () => {
    let e = seule();
    e = accepter(inviter(e, demandeGerant, "g", "t"), "g");
    definirEquipe(e);
    expect(composerVue(koffi).tuiles).toContain("stocks");
    e = accepter(inviter(e, { poste: "stock", membreId: null, nom: "Ama", contact: "90 00 00 00", activites: "toutes", statutTravail: "salarie" }, "s", "t"), "s");
    definirEquipe(e);
    expect(composerVue(koffi).tuiles).not.toContain("stocks");
    expect(composerVue(membre("m-inv-s")!).tuiles).toContain("stocks");
  });

  it("l'équipe complète de la démo : six vues différentes", () => {
    definirEquipe(etatKloto("complet"));
    const vues = [akouvi, koffi, yao, afi, mawuli, edem].map((m) => composerVue(m).vue);
    expect(vues).toEqual(["proprietaire", "gerant", "responsable", "responsable", "operateur", "comptable"]);
    for (const m of [akouvi, koffi, yao, afi, mawuli, edem]) expect(composerVue(m).tuiles.length).toBeLessThanOrEqual(5);
  });

  it("la saisie de l'équipe n'existe que s'il y a quelqu'un d'autre", () => {
    definirEquipe(seule());
    expect(composerVue(akouvi).tuiles).not.toContain("saisie_equipe");
  });
});

describe("moteur d'alertes calculé", () => {
  beforeEach(() => definirEquipe(etatKloto("complet")));

  it("un retard critique, un stock à zéro et une créance échue sont calculés, pour chaque niveau d'accompagnement", () => {
    const toutes = toutesLesAlertes();
    expect(toutes.find((a) => a.id === "stock-st-alim-fin")).toMatchObject({ feu: "rouge" });
    expect(toutes.find((a) => a.id === "creance-mi-2")!.message).toBe(`La Coopérative des maraîchers de la colline te doit ${formatFcfa(105_000)} depuis 5 jours.`);
    expect(toutes.find((a) => a.id === "retard-tom-07")).toMatchObject({ feu: "orange" });
  });

  it("le labour est en mode Autonome et la créance reste visible pour Akouvi", () => {
    expect(alertesPour(akouvi).some((a) => a.id === "creance-mi-2")).toBe(true);
  });

  it("À décider : trois lignes au plus, triées, chacune avec son action", () => {
    const l = aDeciderPour(akouvi);
    expect(l.length).toBeLessThanOrEqual(3);
    expect(l[0].id).toBe("stock-st-alim-fin");
    expect(l[0].message).toBe(`Commande 15 sacs d'aliment de finition : il t'en faut dans 9 jours, environ ${formatFcfa(290_625)}.`);
    for (const x of l) expect(x.action.href).toMatch(/^\//);
  });

  it("seule, Akouvi voit aussi le retard de la tomate, que personne d'autre ne porte", () => {
    definirEquipe(seule());
    expect(alertesPour(akouvi).some((a) => a.id === "retard-tom-07")).toBe(true);
    expect(aDeciderPour(akouvi).some((a) => a.id === "retard-tom-07")).toBe(true);
  });

  it("chaque rôle ne voit que ce que son poste traite : l'ouvrier ne voit aucune alerte d'argent", () => {
    const m = alertesPour(mawuli);
    expect(m.map((a) => a.id)).toEqual(["retard-tom-07"]);
    expect(alertesPour(yao).every((a) => a.activiteId === "act-poulet")).toBe(true);
    expect(alertesPour(koffi).some((a) => a.id === "retard-tom-07")).toBe(true);
    expect(alertesPour(edem).every((a) => a.source === "finances" || a.source === "credit")).toBe(true);
  });
});

describe("visibilité entre membres", () => {
  beforeEach(() => definirEquipe(etatKloto("complet")));

  it("un opérateur ne voit que ses heures, jamais le téléphone des autres", () => {
    expect(peutVoirHeures(mawuli, "m-mawuli", ["act-tomate"])).toBe(true);
    expect(peutVoirHeures(mawuli, "m-yao", ["act-poulet"])).toBe(false);
    expect(peutVoirHeures(yao, "m-mawuli", ["act-tomate"])).toBe(false);
    expect(peutVoirHeures(koffi, "m-yao", ["act-poulet"])).toBe(true);
    expect(peutVoirContact(mawuli)).toBe(false);
    expect(peutVoirContact(yao)).toBe(false);
    expect(peutVoirContact(akouvi)).toBe(true);
  });
});

describe("démo par défaut : comme à la création d'une entreprise", () => {
  it("Akouvi est seule, sans autre poste actif, 1 place de pilotage sur 5", () => {
    definirEquipe(null);
    const e = equipeActuelle();
    expect(e.attributions.map((a) => a.membreId)).toEqual(["m-akouvi"]);
    expect(placesUtilisees(e)).toBe(1);
    expect(composerVue(akouvi).vue).toBe("exploitant");
    for (const m of [koffi, yao, afi, mawuli, edem]) {
      expect(aUnAcces(m.id)).toBe(false);
      expect(composerVue(m).vue).toBe("sans_acces");
    }
  });

  it("les raccourcis de démo donnent les trois états de Kloto et l'équipe complète", () => {
    expect(placesUtilisees(etatKloto("seule"))).toBe(1);
    expect(placesUtilisees(etatKloto("gerant"))).toBe(2);
    expect(placesUtilisees(etatKloto("elevage"))).toBe(3);
    expect(placesUtilisees(etatKloto("complet"))).toBe(4);
    definirEquipe(etatKloto("elevage"));
    expect(composerVue(yao).vue).toBe("responsable");
    expect(composerVue(mawuli).vue).toBe("sans_acces");
  });

  it("la raison du refus d'accès distingue invitation, pause et poste non activé", () => {
    definirEquipe(seule());
    expect(raisonSansAcces("m-koffi").etat).toBe("non_active");
    definirEquipe(inviter(seule(), demandeGerant, "g", "t"));
    expect(raisonSansAcces("m-koffi").etat).toBe("en_attente");
    const e = mettreEnPause(accepter(inviter(seule(), demandeGerant, "g", "t"), "g"), "g");
    definirEquipe(e);
    expect(raisonSansAcces("m-koffi").etat).toBe("en_pause");
  });
});

describe("parcours complet des places", () => {
  const commercial = (id: string): DemandeInvitation => ({ poste: "commercial", membreId: null, nom: "Personne " + id, contact: "90 00 00 0" + id, activites: "toutes", statutTravail: "salarie" });

  it("de la 2e à la 5e personne de pilotage, rien de payant ; la 6e demande un choix", () => {
    let e = seule();
    for (let i = 1; i <= 4; i++) {
      const v = verifierInvitation(e, commercial(String(i)));
      expect(v).toMatchObject({ ok: true, occupePlace: true, limiteAtteinte: false, placesApres: i + 1 });
      e = accepter(inviter(e, commercial(String(i)), "c" + i, "t"), "c" + i);
    }
    expect(placesUtilisees(e)).toBe(5);
    expect(verifierInvitation(e, commercial("9"))).toMatchObject({ ok: true, limiteAtteinte: true, placesApres: 6 });
  });

  it("une place en plus se retire d'elle-même dès qu'elle est libérée", () => {
    let e = seule();
    for (let i = 1; i <= 4; i++) e = accepter(inviter(e, commercial(String(i)), "c" + i, "t"), "c" + i);
    e = ajouterPlace(accepter(inviter(e, commercial("9"), "c9", "t"), "c9"));
    expect([placesUtilisees(e), e.placesEnPlus]).toEqual([6, 1]);
    e = mettreEnPause(e, "c9");
    expect([placesUtilisees(e), e.placesEnPlus]).toEqual([5, 0]);
    expect(ajusterPlaces(e)).toBe(e);
  });

  it("un brouillon et une invitation annulée libèrent leur place", () => {
    let e = inviter(seule(), commercial("1"), "c1", "t");
    expect(placesUtilisees(e)).toBe(2);
    e = annulerInvitation(e, "c1");
    expect(placesUtilisees(e)).toBe(1);
    e = inviter(seule(), commercial("2"), "c2", "t", true);
    expect(placesUtilisees(e)).toBe(1);
  });

  it("la réactivation de l'équipe passe par la règle des places", () => {
    let e = mettreEquipeEnPause(etatKloto("complet"));
    expect(placesUtilisees(e)).toBe(1);
    const ids = enPause(e).map((a) => a.id);
    e = reactiver(e, ids, "t");
    expect(placesUtilisees(e)).toBe(4);
    expect(e.attributions.filter((a) => a.statut === "en_attente")).toHaveLength(4);
  });
});

describe("qui peut inviter", () => {
  it("le propriétaire invite tout sauf le dirigeant ; le gérant seulement des opérateurs, si c'est autorisé", () => {
    const complet = etatKloto("complet");
    expect(peutInviterPoste(akouvi, "gerant", complet)).toBe(true);
    expect(peutInviterPoste(akouvi, "dirigeant", complet)).toBe(false);
    expect(peutInviterPoste(koffi, "operateur", complet)).toBe(true);
    expect(peutInviterPoste(koffi, "commercial", complet)).toBe(false);
    expect(peutInviterPoste(koffi, "operateur", reglerGerantInvite(complet, false))).toBe(false);
    expect(peutInviterPoste(yao, "operateur", complet)).toBe(false);
  });
});

describe("échéance de créance", () => {
  it("la créance du labour est échue depuis 5 jours ; une échéance future n'est pas échue", () => {
    const c = cycle("cy-labour-1")!;
    const [cr] = creancesDuCycle(c);
    expect([cr.reste, cr.depuisJours, cr.echue]).toEqual([105_000, 5, true]);
    const futur = { ...c, missions: c.missions!.map((m) => (m.id === "mi-2" ? { ...m, echeance_jour: 10 } : m)) };
    const [cf] = creancesDuCycle(futur);
    expect([cf.echue, cf.depuisJours]).toEqual([false, -10]);
  });
});
