/** @jest-environment node */
import { CALCULS, DEMO } from "..";
import { ETAPES_TYPES_VALIDEES, TITRE_BLOC_CALENDRIER, construireLancement, idActiviteLancee, idCycleLance, verifierLancement } from "../lancement";
import { appliquerEtat, ajouterLancement, ETAT_VIDE } from "@/lib/local/etat";
import type { PlanDemo } from "../types";

const plan = (id: string): PlanDemo => DEMO.plans.find((p) => p.id === id)!;
const ctx = (id: string) => ({ plan: plan(id), calc: CALCULS.plans[id], activites: DEMO.activites, sites: DEMO.sites, membreId: "m-akouvi" });

describe("étape 1 : contrôles", () => {
  it("un contrôle bloquant empêche de lancer et dit quoi corriger", () => {
    const v = verifierLancement(plan("pl-poulet-800"), CALCULS.plans["pl-poulet-800"]);
    expect(v.peutLancer).toBe(false);
    expect(v.bloquants.length).toBeGreaterThan(0);
    expect(v.bloquants.every((b) => typeof b.correctif === "string" && b.correctif.length > 10)).toBe(true);
    expect(v.bloquants.map((b) => b.code)).toContain("capacite_du_site");
    expect(v.raison).toMatch(/bloquant/);
  });

  it("le tilapia est bloqué par le moteur (caisse et financement)", () => {
    const v = verifierLancement(plan("pr-tilapia"), CALCULS.plans["pr-tilapia"]);
    expect(v.peutLancer).toBe(false);
    expect(v.bloquants.map((b) => b.code)).toEqual(expect.arrayContaining(["TRESORERIE_NEGATIVE", "BFR_NON_FINANCE"]));
  });

  it("un projet déjà lancé ne se relance pas", () => {
    expect(verifierLancement(plan("pl-tomate"), CALCULS.plans["pl-tomate"]).peutLancer).toBe(false);
    expect(verifierLancement({ ...plan("pl-poulet-800"), controles_supplementaires: [] }, { ...CALCULS.plans["pl-poulet-800"], resultats: { ...CALCULS.plans["pl-poulet-800"].resultats, controles: [] } }, true).peutLancer).toBe(false);
  });

  it("sans contrôle bloquant, on peut lancer ; les contrôles « ok » ne sont pas montrés", () => {
    const calc = CALCULS.plans["pl-poulet-800"];
    const libre = verifierLancement(
      { ...plan("pl-poulet-800"), controles_supplementaires: [] },
      { ...calc, resultats: { ...calc.resultats, controles: [{ code: "X", niveau: "ok", message: "bon" }, { code: "Y", niveau: "info", message: "à savoir" }] } },
    );
    expect(libre.peutLancer).toBe(true);
    expect(libre.controles.map((c) => c.code)).toEqual(["Y"]);
  });

  it("un projet sans calcul ne se lance pas", () => {
    expect(verifierLancement(plan("pl-poulet-800"), undefined).peutLancer).toBe(false);
  });
});

describe("étape 2 : ce qui sera créé", () => {
  it("projet nouveau (tilapia) : nouvelle activité, cycle, budget venant des lignes du moteur", () => {
    const a = construireLancement(ctx("pr-tilapia"));
    expect(a.activiteExistante).toBe(false);
    expect(a.activite).toMatchObject({ id: idActiviteLancee("pr-tilapia"), nom: "Tilapia en étang", type_activite: "halieutique", niveau_accompagnement: "guide", site_id: "s-p2" });
    expect(a.cycle).toMatchObject({ id: idCycleLance("pr-tilapia"), activite_id: a.activite.id, statut: "en_cours", estimation_non_validee: true });
    // Le budget d'un cycle ne contient que les charges d'exploitation (la pompe et les filets sont des investissements).
    expect(a.budget.lignes.map((l) => l.libelle)).not.toContain("Pompe et tuyaux");
    expect(a.budget.total).toBe(CALCULS.plans["pr-tilapia"].charges_exploitation_par_cycle);
    expect(a.cycle.lignes_revenus?.[0]).toMatchObject({ libelle: "Tilapia frais", quantite: 2000, prix_unitaire: 1650 });
  });

  it("variante d'une activité existante (poulet à 800) : nouveau cycle sur l'activité, à la nouvelle taille", () => {
    const a = construireLancement(ctx("pl-poulet-800"));
    expect(a.activiteExistante).toBe(true);
    expect(a.activite.id).toBe("act-poulet");
    expect(a.activite.taille.valeur).toBe(800);
    expect(a.budget.total).toBe(CALCULS.plans["pl-poulet-800"].charges_exploitation_par_cycle);
  });

  it("sans source validée, un seul bloc « calendrier à générer avec Cultisia », jamais de tâche inventée", () => {
    expect(Object.keys(ETAPES_TYPES_VALIDEES)).toHaveLength(0);
    const a = construireLancement(ctx("pr-tilapia"));
    expect(a.taches).toEqual({ mode: "calendrier_a_generer", nombre: 1 });
    expect(a.cycle.taches).toHaveLength(1);
    expect(a.cycle.taches![0].titre).toBe(TITRE_BLOC_CALENDRIER);
    expect(a.cycle.taches![0].fiche).toBeUndefined(); // aucun produit ni dose
  });

  it("avec une source validée, les tâches viennent des étapes types", () => {
    ETAPES_TYPES_VALIDEES.tilapia = [
      { titre: "Préparer l'étang", categorie: "preparation", debut_jour: 0, duree_jours: 5 },
      { titre: "Mettre les alevins", categorie: "mise_en_place", debut_jour: 6, duree_jours: 1 },
    ];
    try {
      const a = construireLancement(ctx("pr-tilapia"));
      expect(a.taches).toEqual({ mode: "etapes_types", nombre: 2 });
      expect(a.cycle.taches!.map((t) => t.titre)).toEqual(["Préparer l'étang", "Mettre les alevins"]);
      expect(a.cycle.taches!.every((t) => t.etat === "a_faire")).toBe(true);
    } finally {
      delete ETAPES_TYPES_VALIDEES.tilapia;
    }
  });
});

describe("étape 3 : le cycle apparaît dans Gestion", () => {
  it("le lancement enregistré ajoute activité et cycle aux données vues, sans toucher à la démo", () => {
    const a = construireLancement(ctx("pr-tilapia"));
    const etat = ajouterLancement(ETAT_VIDE, { id: "l1", planId: "pr-tilapia", creeLe: "2026-11-29T08:00:00.000Z", activite: a.activite, cycle: a.cycle });
    const vu = appliquerEtat({ activites: DEMO.activites, cycles: DEMO.cycles }, etat);
    expect(vu.cycles.find((c) => c.id === a.cycle.id)).toBeDefined();
    expect(vu.activites.find((x) => x.id === a.activite.id)).toBeDefined();
    expect(DEMO.cycles.find((c) => c.id === a.cycle.id)).toBeUndefined();
    expect(etat.file.map((e) => e.type)).toEqual(["lancement"]);
  });
});
