/** @jest-environment node */
import "@/lib/demo/test-support";
import { DEMO, aujourdhuiPour, definirDonneesEffectives, membre, activite } from "@/lib/demo";
import {
  ETAT_VIDE,
  ajouterPrix,
  ajouterSaisie,
  appliquerEtat,
  definirNiveau,
  definirNote,
  definirTacheFaite,
  estEtatLocal,
  marquerLivree,
  retirerEnvoyes,
} from "../etat";
import { creerMagasinEtat } from "../magasin";
import { PREFIXE, type MagasinCles } from "../stockage";

const BASE = { activites: DEMO.activites, cycles: DEMO.cycles };
const T = "2026-11-29T08:00:00.000Z";

function magasinFactice(): MagasinCles & { contenu: Map<string, string> } {
  const contenu = new Map<string, string>();
  return { contenu, getItem: (c) => contenu.get(c) ?? null, setItem: (c, v) => void contenu.set(c, v), removeItem: (c) => void contenu.delete(c) };
}

afterEach(() => definirDonneesEffectives(null));

describe("état local : application sur la démo", () => {
  it("ne change rien quand l'état est vide (même objet)", () => {
    expect(appliquerEtat(BASE, ETAT_VIDE)).toBe(BASE);
  });

  it("le niveau modifié change aujourdhuiPour : autonome ne montre plus que l'alerte", () => {
    const tomate = DEMO.activites.find((a) => a.niveau_accompagnement === "guide")!;
    const avant = aujourdhuiPour(membre("m-akouvi")!).filter((e) => e.activite.id === tomate.id).map((e) => e.affichage);
    expect(avant).toContain("complet");
    const etat = definirNiveau(ETAT_VIDE, tomate, "autonome", T);
    definirDonneesEffectives(appliquerEtat(BASE, etat));
    expect(activite(tomate.id)?.niveau_accompagnement).toBe("autonome");
    const apres = aujourdhuiPour(membre("m-akouvi")!).filter((e) => e.activite.id === tomate.id).map((e) => e.affichage);
    expect(apres).not.toContain("complet");
    expect(apres.every((a) => a === "alerte_seule")).toBe(true);
  });

  it("revenir au niveau de la démo retire la différence", () => {
    const a = DEMO.activites[0];
    const autre = a.niveau_accompagnement === "guide" ? "assiste" : "guide";
    const e1 = definirNiveau(ETAT_VIDE, a, autre, T);
    expect(e1.niveaux[a.id]).toBe(autre);
    const e2 = definirNiveau(e1, a, a.niveau_accompagnement, T);
    expect(e2.niveaux[a.id]).toBeUndefined();
    expect(e2.file).toHaveLength(1); // même id : jamais de doublon
  });

  it("marque une tâche faite puis la remet à faire ; l'état de la démo est restauré", () => {
    const c = DEMO.cycles.find((x) => x.statut === "en_cours" && (x.taches ?? []).some((t) => t.etat !== "terminee"))!;
    const t = c.taches!.find((x) => x.etat !== "terminee")!;
    const e1 = definirTacheFaite(ETAT_VIDE, t.id, t.titre, true, t.etat, T);
    const vu = appliquerEtat(BASE, e1).cycles.find((x) => x.id === c.id)!.taches!.find((x) => x.id === t.id)!;
    expect(vu.etat).toBe("terminee");
    const e2 = definirTacheFaite(e1, t.id, t.titre, false, t.etat, T);
    expect(e2.taches[t.id]).toBeUndefined();
    expect(e2.file).toHaveLength(1);
  });

  it("une saisie du journal entre dans les opérations du cycle et dans la file", () => {
    const c = DEMO.cycles.find((x) => x.statut === "en_cours")!;
    const e = ajouterSaisie(ETAT_VIDE, { id: "s1", cycleId: c.id, type: "depense", libelle: "2 sacs", montant: 18000, membreId: "m-akouvi", creeLe: T });
    const vu = appliquerEtat(BASE, e).cycles.find((x) => x.id === c.id)!;
    expect(vu.operations![0]).toMatchObject({ id: "s1", montant: 18000, jour: 0 });
    expect(vu.operations!.length).toBe((c.operations ?? []).length + 1);
    expect(e.file.map((x) => x.type)).toEqual(["journal"]);
  });

  it("note, prix proposé et livraison : mémorisés ; la note vide s'efface", () => {
    const e = definirNote(ETAT_VIDE, "t1", "vu ce matin");
    expect(e.notes.t1).toBe("vu ce matin");
    expect(definirNote(e, "t1", "  ").notes.t1).toBeUndefined();
    const p = ajouterPrix(ETAT_VIDE, { id: "p1", produit: "Tomate", prixFcfaKg: 400, referenceFcfaKg: 350, creeLe: T, statut: "en_attente_validation" });
    expect(p.prix).toHaveLength(1);
    expect(marquerLivree(ETAT_VIDE, { commandeId: "c1", livreeLe: T, recetteNotee: false }).livraisons).toHaveLength(1);
  });

  it("retirerEnvoyes garde ce qui n'a pas été envoyé et note la synchronisation", () => {
    let e = ajouterSaisie(ETAT_VIDE, { id: "s1", cycleId: "c", type: "observation", libelle: "a", membreId: "m", creeLe: T });
    const envoyes = e.file;
    e = ajouterSaisie(e, { id: "s2", cycleId: "c", type: "observation", libelle: "b", membreId: "m", creeLe: T });
    const apres = retirerEnvoyes(e, envoyes, "2026-11-29T09:00:00.000Z");
    expect(apres.file.map((x) => x.id)).toEqual(["s2"]);
    expect(apres.derniereSynchro).toBe("2026-11-29T09:00:00.000Z");
  });

  it("valide la forme de l'état stocké", () => {
    expect(estEtatLocal(ETAT_VIDE)).toBe(true);
    expect(estEtatLocal({ ...ETAT_VIDE, niveaux: { a: "inconnu" } })).toBe(false);
    expect(estEtatLocal({ ...ETAT_VIDE, journal: "x" })).toBe(false);
    expect(estEtatLocal(null)).toBe(false);
  });
});

describe("magasin de l'état", () => {
  it("donne le même snapshot tant que le contenu ne change pas, un nouveau après modification", () => {
    const m = creerMagasinEtat(magasinFactice());
    const a = m.lire();
    expect(m.lire()).toBe(a);
    const notifie = jest.fn();
    m.abonner(notifie);
    expect(m.modifier((e) => definirNote(e, "t", "x"))).toBe(true);
    expect(notifie).toHaveBeenCalledTimes(1);
    const b = m.lire();
    expect(b).not.toBe(a);
    expect(m.lire()).toBe(b);
    expect(b.notes.t).toBe("x");
  });

  it("relit ce qu'une autre session a écrit, et ignore un contenu illisible", () => {
    const stock = magasinFactice();
    const m = creerMagasinEtat(stock);
    m.modifier((e) => definirNote(e, "t", "x"));
    stock.contenu.set(`${PREFIXE}etat`, "{pas du json");
    m.rafraichir();
    expect(m.lire()).toBe(m.lire());
    expect(m.lire().notes).toEqual({});
  });

  it("garde l'état en mémoire et dit qu'il n'a pas pu écrire quand le stockage est absent", () => {
    const m = creerMagasinEtat(null);
    expect(m.modifier((e) => definirNote(e, "t", "x"))).toBe(false);
    expect(m.lire().notes.t).toBe("x");
  });
});
