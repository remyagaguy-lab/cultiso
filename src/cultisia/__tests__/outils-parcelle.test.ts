/** @jest-environment node */
import type { AccesDonnees, AccesTerrain, ParcelleResumee } from "../donnees";
import { registreParDefaut } from "../outils";
import { choisirParcelle, estimerRendementLieu, lireAlertesOutil, lireMeteoOutil, lireParcelles } from "../outils/parcelle";
import type { ContexteOutil, DefinitionOutil, ResultatOutil } from "../outils/registre";

function lancer(outil: { executer?: DefinitionOutil["executer"] }, args: Record<string, unknown>, contexte: ContexteOutil): Promise<ResultatOutil> {
  if (!outil.executer) throw new Error("outil sans exécution");
  return Promise.resolve(outil.executer(args as never, contexte));
}

const PARCELLES: ParcelleResumee[] = [
  { id: "s1", nom: "Parcelle du bas-fond", type: "parcelle", surfaceHa: 1.02, dessinee: true, resume: "Sol limono-argileux, peu acide.", calculeeLe: "2026-12-01T08:00:00Z" },
  { id: "s2", nom: "Poulailler", type: "batiment", surfaceHa: null, dessinee: false, resume: null, calculeeLe: null },
];

function faux(terrain: Partial<AccesTerrain> = {}): AccesTerrain {
  return {
    listerParcelles: jest.fn(async () => PARCELLES),
    meteo: jest.fn(async () => ({
      jours: [{ date: "2026-12-07", pluieMm: 12, tmaxC: 33, tminC: 22 }],
      conseils: [{ titre: "Pluie demain", phrase: "Reporte le traitement." }],
      source: "MET Norway",
    })),
    alertes: jest.fn(async () => [
      { titre: "Sol trop sec", message: "Humidité 18 %.", conseil: "Arrose ce soir.", gravite: "urgent" as const, site: "Parcelle du bas-fond", date: "2026-12-06T05:00:00Z" },
    ]),
    rendement: jest.fn(async () => ({
      attenduKgHa: { p10: 1200, p50: 2100, p90: 2600 },
      constats: [{ titre: "Eau", phrase: "La pluie suffit 7 années sur 10." }],
      sources: ["AquaCrop (FAO)", "NASA POWER"],
    })),
    ...terrain,
  };
}

function contexte(terrain?: AccesTerrain, exploitationId: string | null = "e1"): ContexteOutil {
  return { module: "cultisia", utilisateurId: "u1", exploitationId: exploitationId ?? undefined, donnees: { terrain } as unknown as AccesDonnees };
}

describe("choisirParcelle", () => {
  test("trouve par nom exact, sans accents ni casse, ou partiel", () => {
    expect(choisirParcelle(PARCELLES, "parcelle du bas-fond")?.id).toBe("s1");
    expect(choisirParcelle(PARCELLES, "BAS-FOND")?.id).toBe("s1");
    expect(choisirParcelle(PARCELLES, "verger")).toBeNull();
  });

  test("sans nom : la seule parcelle dessinée, sinon rien", () => {
    expect(choisirParcelle(PARCELLES)?.id).toBe("s1");
    expect(choisirParcelle([...PARCELLES, { ...PARCELLES[0], id: "s3", nom: "Autre" }])).toBeNull();
  });
});

describe("Outils parcelle de Cultisia", () => {
  test("sont enregistrés ; le rendement n'est pas offert à Cultishop", () => {
    const registre = registreParDefaut();
    for (const nom of ["lire_parcelles", "lire_meteo", "lire_alertes", "estimer_rendement_lieu"]) {
      expect(registre.pour("cultisia").some((o) => o.nom === nom)).toBe(true);
    }
    expect(registre.pour("cultiplan").some((o) => o.nom === "estimer_rendement_lieu")).toBe(true);
  });

  test("sans accès terrain ou sans exploitation : le dit sans inventer", async () => {
    expect((await lancer(lireParcelles, {}, contexte(undefined))).contenu).toContain("INDISPONIBLES");
    expect((await lancer(lireParcelles, {}, contexte(faux(), null))).contenu).toContain("AUCUNE EXPLOITATION");
  });

  test("lire_parcelles résume surface et fiche, avec la source", async () => {
    const r = await lancer(lireParcelles, {}, contexte(faux()));
    expect(r.contenu).toContain("1.02 ha mesurés");
    expect(r.contenu).toContain("Fiche du 2026-12-01");
    expect(r.contenu).toContain("pas encore dessinée");
    expect(r.sources?.[0].origine).toBe("terrain");
  });

  test("lire_meteo et lire_alertes rendent les chiffres et les conseils", async () => {
    const t = faux();
    const m = await lancer(lireMeteoOutil, { parcelle: undefined }, contexte(t));
    expect(t.meteo).toHaveBeenCalledWith("s1");
    expect(m.contenu).toContain("pluie 12 mm, 22 à 33 °C");
    expect(m.contenu).toContain("Reporte le traitement");
    const a = await lancer(lireAlertesOutil, {}, contexte(t));
    expect(a.contenu).toContain("[urgent] Sol trop sec (Parcelle du bas-fond)");
    expect(a.contenu).toContain("Conseil : Arrose ce soir.");
  });

  test("estimer_rendement_lieu normalise la culture et donne les trois niveaux", async () => {
    const t = faux();
    const r = await lancer(estimerRendementLieu, { culture: "Pomme de terre", mois_semis: 4, irrigue: true, parcelle: "bas-fond" }, contexte(t));
    expect(t.rendement).toHaveBeenCalledWith("s1", "pomme_de_terre", 4, true);
    expect(r.contenu).toContain("médiane 2100");
    expect(r.sources?.map((s) => s.file_name)).toEqual(["AquaCrop (FAO)", "NASA POWER"]);
  });

  test("parcelle introuvable ou panne : demande de préciser, n'invente rien", async () => {
    expect((await lancer(lireMeteoOutil, { parcelle: "verger" }, contexte(faux()))).contenu).toContain("PARCELLE À PRÉCISER");
    const panne = faux({ alertes: jest.fn(async () => Promise.reject(new Error("réseau"))) });
    const erreur = jest.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await lancer(lireAlertesOutil, {}, contexte(panne))).contenu).toContain("MOMENTANÉMENT INDISPONIBLE");
    erreur.mockRestore();
  });
});
