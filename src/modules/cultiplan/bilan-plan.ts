// Bilan SYSCOHADA d'un plan (M9) : assemble l'entrée du moteur de bilan à partir du scénario réaliste, des lignes d'investissement et du financement.
// Pur : aucune base. La classe d'un investissement (actif biologique, corporel, incorporel) vient de l'appelant ; sans indication, elle vaut « corporelle ».
import { calculerBilan, type CategorieImmobilisation, type ResultatBilan, type ResultatFinancement, type ResultatScenario } from "@/moteurs";


export function bilanDuPlan(
  lignes: readonly { id: string; dureeVieAns?: number | null }[],
  scenario: ResultatScenario,
  financement: ResultatFinancement,
  categories: Record<string, CategorieImmobilisation> = {},
): ResultatBilan {
  const immobilisations = scenario.grille.lignes
    .filter((g) => g.classe === "investissement")
    .flatMap((g) => {
      const ligne = lignes.find((l) => l.id === g.id);
      // Une ligne sans durée de vie n'a pas pu entrer dans la grille comme investissement ; on ne devine pas une durée.
      if (!ligne || !ligne.dureeVieAns) return [];
      return [{ id: g.id, libelle: g.libelle, categorie: categories[g.id] ?? "corporelle", dureeVieAns: ligne.dureeVieAns, mensuel: g.mensuel }];
    });
  return calculerBilan({
    horizonMois: scenario.horizon.mois,
    immobilisations,
    apportEspeces: financement.apport.especes,
    apportsNature: financement.apport.natureRetenu > 0 ? [{ libelle: "Apport en nature (avec pièce)", valeur: financement.apport.natureRetenu, categorie: "corporelle" }] : [],
    financement: financement.mois.map((m) => ({
      mois: m.mois,
      encours: m.encours,
      subventionsEncaissees: m.subventionsEncaissees,
      subventionsInvestissementEncaissees: m.subventionsInvestissementEncaissees,
      repriseSubventions: m.repriseSubventions,
      repriseSubventionsInvestissement: m.repriseSubventionsInvestissement,
    })),
    tresorerieCumul: scenario.tresorerieMensuelle.map((t) => t.cumul),
    exercices: scenario.annees.map((a) => ({ an: a.an, resultat: a.resultat, prelevementsNets: a.prelevementsNets })),
  });
}
