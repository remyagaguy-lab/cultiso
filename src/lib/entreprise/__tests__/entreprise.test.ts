/** @jest-environment node */
import { DEMO, definirEntrepriseActive } from "@/lib/demo";
import { aUnAcces, definirEquipe } from "@/lib/demo/equipe";
import type { MagasinCles } from "@/lib/local/stockage";
import {
  ETAT_VIDE,
  ajouterActiviteLocale,
  ajouterCycleLocal,
  ajouterTacheCycleLocal,
  appliquerEtat,
  appliquerTacheFaiteAvecAutomatismes,
  definirOptionsEntreprise,
  definirValeurChampJsonb,
  enregistrerExecutionAutomatisation,
  estEtatLocal,
} from "@/lib/local/etat";
import { creerMagasinEtat } from "@/lib/local/magasin";
import {
  MODELES_ENTREPRISE,
  clonerCyclePourNouvelleCampagne,
  construireEntrepriseDepuisModele,
} from "../modeles";
import {
  OPTIONS_ENTREPRISE_DEFAUT,
  evaluerAutomatismesOperation,
  evaluerAutomatismesTache,
  formulerRegleEnFrancais,
} from "../options";
import {
  ajouterEntrepriseLocale,
  ajouterModeleCycle,
  cleEtatPourEntreprise,
  lireEntreprisesLocales,
  lireModelesCycles,
} from "../registre";

function magasinFactice(): MagasinCles {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe("multi-entreprises : modèles et registre local", () => {
  it("construit des entreprises isolées depuis les modèles clés en main", () => {
    expect(MODELES_ENTREPRISE.length).toBeGreaterThanOrEqual(5);

    const avicole = construireEntrepriseDepuisModele(
      { modeleId: "mod-aviculture", nom: "Ferme Agbélouvé", ville: "Tsévié" },
      "ent-test-av",
    );
    expect(avicole.id).toBe("ent-test-av");
    expect(avicole.snapshot.entreprise.nom).toBe("Ferme Agbélouvé");
    expect(avicole.snapshot.activites).toHaveLength(1);
    expect(avicole.optionsInitiales.modules.champsSurMesure).toBe(false);

    const transfo = construireEntrepriseDepuisModele(
      { modeleId: "mod-transformation", nom: "Unité Manioc Plus", ville: "Atakpamé" },
      "ent-test-tr",
    );
    expect(transfo.optionsInitiales.modules.terrainMeteo).toBe(false);
    expect(transfo.optionsInitiales.modules.marcheBoutique).toBe(true);

    // Aucune mutation croisée avec DEMO d'origine
    avicole.snapshot.entreprise.nom = "Modifié";
    expect(DEMO.entreprise.nom).toBe("Domaine de Kloto");
  });

  it("persiste plusieurs entreprises et sépare leurs clés de stockage d'état", () => {
    const magasin = magasinFactice();
    const ent = construireEntrepriseDepuisModele(
      { modeleId: "mod-maraichage", nom: "Ferme du Nord", ville: "Kara" },
      "ent-nord",
    );
    ajouterEntrepriseLocale(magasin, ent);
    expect(lireEntreprisesLocales(magasin)).toHaveLength(1);
    expect(cleEtatPourEntreprise("demo-domaine-kloto")).toBe("etat");
    expect(cleEtatPourEntreprise("ent-nord")).toBe("etat_ent-nord");

    const storeKloto = creerMagasinEtat(magasin, cleEtatPourEntreprise("demo-domaine-kloto"));
    const storeNord = creerMagasinEtat(magasin, cleEtatPourEntreprise("ent-nord"));
    storeNord.modifier((e) => definirValeurChampJsonb(e, "t1", "ch1", "LOT-99"));
    expect(storeNord.lire().donneesJsonb?.t1?.ch1).toBe("LOT-99");
    expect(storeKloto.lire().donneesJsonb).toBeUndefined();
  });
});

describe("Option B : clonage de cycle, JSONB et automatismes", () => {
  it("clone un cycle en réinitialisant les tâches et en reportant les points à corriger", () => {
    const source = DEMO.cycles.find((c) => c.id === "cy-poulet-2")!;
    const avecBilan = {
      ...source,
      bilan: { constats: ["Bon taux"], a_corriger: ["Anticiper la commande d'aliment J30"] },
    };
    const { cycle, reportCorrections } = clonerCyclePourNouvelleCampagne(avecBilan);
    expect(cycle.nom).toBe("Bande 3");
    expect(cycle.statut).toBe("en_cours");
    expect(cycle.taches?.[0].etat).toBe("en_cours");
    expect(cycle.taches?.slice(1).every((t) => t.etat === "a_faire")).toBe(true);
    expect(reportCorrections).toEqual(["Anticiper la commande d'aliment J30"]);
    expect(cycle.operations?.[0].libelle).toContain("Anticiper la commande d'aliment J30");

    const magasin = magasinFactice();
    ajouterModeleCycle(magasin, {
      id: "m1",
      nom: "Bande standard",
      activiteNom: "Poulet",
      typeActivite: "animal",
      nbTaches: cycle.taches?.length ?? 0,
      budgetPrevuFcfa: 500000,
      creeLe: "2026-12-01T10:00:00.000Z",
      cycleModele: cycle,
    });
    expect(lireModelesCycles(magasin)).toHaveLength(1);
  });

  it("évalue les automatismes de tâche et d'opération quand le module est actif", () => {
    const tacheAchat = {
      id: "t-ach",
      ordre: 1,
      titre: "Acheter engrais NPK",
      categorie: "approvisionnement",
      debut_jour: 0,
      duree_jours: 2,
      etat: "a_faire" as const,
      assigne_a: "m-akouvi",
    };
    const effets = evaluerAutomatismesTache(OPTIONS_ENTREPRISE_DEFAUT, tacheAchat);
    expect(effets.some((e) => e.action === "proposer_journal")).toBe(true);

    const off = {
      ...OPTIONS_ENTREPRISE_DEFAUT,
      modules: { ...OPTIONS_ENTREPRISE_DEFAUT.modules, automatismes: false },
    };
    expect(evaluerAutomatismesTache(off, tacheAchat)).toHaveLength(0);

    const reglesDepense = {
      ...OPTIONS_ENTREPRISE_DEFAUT,
      automatismes: OPTIONS_ENTREPRISE_DEFAUT.automatismes.map((r) =>
        r.id === "auto-depense-observation" ? { ...r, actif: true } : r,
      ),
    };
    const effetsOp = evaluerAutomatismesOperation(reglesDepense, {
      libelle: "2 sacs",
      type: "depense",
      montant: 20000,
    });
    expect(effetsOp).toHaveLength(1);
    expect(formulerRegleEnFrancais(reglesDepense.automatismes[0])).toContain("Quand");
  });

  it("applique les champs JSONB, activités/cycles/tâches ajoutées et préserve estEtatLocal", () => {
    const T = "2026-12-01T10:00:00.000Z";
    let e = definirOptionsEntreprise(ETAT_VIDE, OPTIONS_ENTREPRISE_DEFAUT, T);
    e = definirValeurChampJsonb(e, "op-1", "ch-lot", "LOT-2026");
    e = enregistrerExecutionAutomatisation(
      e,
      { id: "ex-1", regleId: "auto-tache-journal", regleNom: "Test", resume: "OK", creeLe: T },
      OPTIONS_ENTREPRISE_DEFAUT,
    );
    e = ajouterActiviteLocale(
      e,
      {
        id: "act-x",
        nom: "Soja",
        type_activite: "vegetal",
        site_id: "s-1",
        taille: { valeur: 2, unite: "ha" },
        niveau_accompagnement: "assiste",
        responsable_id: "m-1",
        statut: "en_cours",
        libelle_cycle: "Campagne",
        profondeur_demo: "personnalise",
      },
      { id: "cy-x", activite_id: "act-x", nom: "Campagne 1", statut: "en_cours", debut_jour: 0, fin_prevue_jour: 90, taches: [] },
      undefined,
      T,
    );
    e = ajouterCycleLocal(
      e,
      { id: "cy-y", activite_id: "act-x", nom: "Campagne 2", statut: "en_cours", debut_jour: 0, fin_prevue_jour: 90, taches: [] },
      T,
    );
    e = ajouterTacheCycleLocal(
      e,
      "cy-y",
      { id: "t-new", ordre: 1, titre: "Contrôle", categorie: "gestion", debut_jour: 1, duree_jours: 1, etat: "a_faire", assigne_a: "m-1" },
      T,
    );

    expect(estEtatLocal(e)).toBe(true);
    expect(e.donneesJsonb?.["op-1"]?.["ch-lot"]).toBe("LOT-2026");
    expect(e.options?.historiqueAuto).toHaveLength(1);
    const applique = appliquerEtat({ activites: [], cycles: [] }, e);
    expect(applique.activites.some((a) => a.id === "act-x")).toBe(true);
    expect(applique.cycles.find((c) => c.id === "cy-y")?.taches?.[0].id).toBe("t-new");
  });

  it("donne immédiatement accès au dirigeant d'une entreprise créée et exécute les automatismes de tâche", () => {
    const ent = construireEntrepriseDepuisModele(
      { modeleId: "mod-aviculture", nom: "Ferme Agbélouvé", ville: "Tsévié" },
      "ent-agb-acc",
    );
    try {
      definirEntrepriseActive(ent.snapshot);
      definirEquipe(null);
      const fondateur = ent.snapshot.membres[0];
      expect(aUnAcces(fondateur.id)).toBe(true);

      const cycle = ent.snapshot.cycles[0];
      const tache =
        cycle.taches?.find((t) => ["approvisionnement", "sanitaire", "alimentation"].includes(t.categorie)) ??
        cycle.taches![0];
      const regleSuivi = {
        id: "auto-suivi-test",
        nom: "Suivi après tâche",
        description: "Test création suivi",
        declencheur: "tache_terminee" as const,
        action: "creer_tache" as const,
        parametre: "Contrôle lendemain",
        actif: true,
        predefini: false,
        executionsCount: 0,
      };
      const optsAvecAutoTache = {
        ...OPTIONS_ENTREPRISE_DEFAUT,
        automatismes: [regleSuivi, ...OPTIONS_ENTREPRISE_DEFAUT.automatismes],
      };
      const effets = evaluerAutomatismesTache(optsAvecAutoTache, tache);
      expect(effets.length).toBeGreaterThanOrEqual(1);
      const suivant = appliquerTacheFaiteAvecAutomatismes(ETAT_VIDE, {
        tache,
        cycle,
        faite: true,
        etatDemo: tache.etat,
        membreId: fondateur.id,
        maintenant: "2026-12-01T11:30:00.000Z",
        effets,
        optionsCourantes: optsAvecAutoTache,
      });
      expect(suivant.taches[tache.id]).toBe("terminee");
      expect(suivant.tachesAjoutees?.[cycle.id]?.length).toBe(1);
      expect(suivant.options?.historiqueAuto.length).toBeGreaterThanOrEqual(1);
    } finally {
      definirEntrepriseActive(DEMO);
      definirEquipe(null);
    }
  });
});
