import { MODELES_ENTREPRISE, construireEntrepriseDepuisModele } from "../modeles";

describe("modèles d'entreprise", () => {
  it.each(MODELES_ENTREPRISE.map((m) => [m.id, m] as const))("%s crée ce qu'il annonce", (id, modele) => {
    const s = construireEntrepriseDepuisModele({ modeleId: id, nom: "Essai" }).snapshot;
    expect({
      sites: s.sites.length,
      activites: s.activites.length,
      cycles: s.cycles.length,
      taches: s.cycles.reduce((n, c) => n + (c.taches?.length ?? 0), 0),
    }).toEqual({ sites: modele.resume.sites, activites: modele.resume.activites, cycles: modele.resume.cycles, taches: modele.resume.taches });
  });

  it.each(MODELES_ENTREPRISE.map((m) => m.id))("%s démarre aujourd'hui, sans rien de la démo", (id) => {
    for (const c of construireEntrepriseDepuisModele({ modeleId: id, nom: "Essai" }).snapshot.cycles) {
      const taches = c.taches ?? [];
      expect(Math.min(...taches.map((t) => t.debut_jour))).toBe(0);
      expect(Math.max(...taches.map((t) => t.debut_jour + t.duree_jours))).toBeLessThanOrEqual(c.fin_prevue_jour);
      expect(taches.filter((t) => t.note)).toEqual([]);
    }
  });
});
