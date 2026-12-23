/** @jest-environment node */
import type { Activite, Cycle, Tache } from "@/lib/demo/types";
import { fichierAgenda } from "../agenda";
import { dateCourte, filtrerTaches, grilleMois, grouperTaches, isoDuJour, jourDeIso, lignesTaches } from "../organiser";

const J = new Date(2026, 11, 23, 23, 30);
const tache = (id: string, t: Partial<Tache> = {}): Tache => ({ id, ordre: 1, titre: `Tâche ${id}`, categorie: "", debut_jour: 0, duree_jours: 1, etat: "a_faire", assigne_a: "", ...t });
const activite = { id: "a", nom: "Tomate" } as Activite;
const cycle = (taches: Tache[]) => ({ id: "c", activite_id: "a", statut: "en_cours", taches }) as Cycle;
const TOUT = { texte: "", activiteId: "", membreId: "", faites: true };

describe("tâches rangées pour l'écran", () => {
  it("trie par date, ignore un cycle clos et garde les tâches d'une seule personne", () => {
    const c = cycle([tache("2", { debut_jour: 4 }), tache("1", { debut_jour: -1, assigne_a: "m" })]);
    expect(lignesTaches([c], [activite]).map((l) => l.tache.id)).toEqual(["1", "2"]);
    expect(lignesTaches([c], [activite], "m").map((l) => l.tache.id)).toEqual(["1"]);
    expect(lignesTaches([{ ...c, statut: "cloture" } as Cycle], [activite])).toEqual([]);
  });

  it("groupe par date, le retard d'abord et le fait à la fin", () => {
    const l = lignesTaches([cycle([tache("fait", { etat: "terminee" }), tache("retard", { debut_jour: -5 }), tache("jour"), tache("semaine", { debut_jour: 7 }), tache("loin", { debut_jour: 8 })])], [activite]);
    expect(grouperTaches(l, "date", () => undefined).map((g) => g.titre)).toEqual(["En retard", "Aujourd'hui", "Dans les 7 jours", "Plus tard", "Fait"]);
    expect(grouperTaches(l, "personne", () => undefined)[0].titre).toBe("Personne");
  });

  it("cherche sans tenir compte des accents et cache ce qui est fait", () => {
    const l = lignesTaches([cycle([tache("1", { titre: "Désherber" }), tache("2", { etat: "terminee" })])], [activite]);
    expect(filtrerTaches(l, { ...TOUT, texte: "desherber tomate" })).toHaveLength(1);
    expect(filtrerTaches(l, { ...TOUT, faites: false })).toHaveLength(1);
  });

  it("garde le jour local même tard le soir et fait l'aller-retour des dates", () => {
    expect(isoDuJour(0, J)).toBe("2026-12-23");
    expect(jourDeIso("2027-01-01", J)).toBe(9);
    expect(jourDeIso("n'importe quoi", J)).toBeNull();
    expect(dateCourte(1, J)).toBe("Demain");
    expect(dateCourte(9, J)).toContain("2027");
  });

  it("dessine des semaines entières qui commencent le lundi", () => {
    const { titre, cases } = grilleMois(0, J);
    expect(titre).toBe("Décembre 2026");
    expect(cases.length % 7).toBe(0);
    expect(cases[0]).toMatchObject({ numero: 30, dansLeMois: false });
    expect(cases.find((c) => c.jour === 0)?.numero).toBe(23);
    expect(grilleMois(1, J).titre).toBe("Janvier 2027");
  });
});

describe("fichier d'agenda", () => {
  const ics = fichierAgenda(
    lignesTaches([cycle([tache("1", { titre: "Semer, arroser; puis noter l'état des plants de tomate avant la tombée de la nuit à Tsévié", duree_jours: 2, debut_jour: 3 }), tache("2", { debut_jour: -4 }), tache("3", { etat: "terminee" }), tache("4", { recurrence: "quotidienne", duree_jours: 30 })])], [activite]),
    "Ferme Akpé",
    J,
  );
  const deplie = ics.replace(/\r\n /g, "");
  it("contient ce qui reste à faire, avec des dates justes et des textes protégés", () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(deplie).toContain("DTSTART;VALUE=DATE:20261226\r\nDTEND;VALUE=DATE:20261228");
    expect(deplie).toContain("SUMMARY:Semer\\, arroser\\; puis");
    expect(deplie).toContain("RRULE:FREQ=DAILY;COUNT=30");
  });
  it("place un retard aujourd'hui et respecte la longueur des lignes", () => {
    expect(deplie).toContain("UID:tache-2@cultiso.com");
    expect(deplie).toMatch(/UID:tache-2@[\s\S]*?DTSTART;VALUE=DATE:20261223/);
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});
