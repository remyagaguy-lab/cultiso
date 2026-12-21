// L'exemple montré pendant la visite : le modèle « Polyculture & élevage » proposé à la création, avec quelques saisies
// pour que les écrans parlent. Jamais la démo privée ; rien n'est enregistré dans le compte.
import { construireEntrepriseDepuisModele } from "@/lib/entreprise/modeles";
import type { EntrepriseEnregistree } from "@/lib/entreprise/registre";
import type { Operation } from "@/lib/demo/types";

export const ID_EXEMPLE = "visite-exemple";
const ECOULE = 21;

let memo: EntrepriseEnregistree | null = null;

export function entrepriseExemple(): EntrepriseEnregistree {
  if (memo) return memo;
  const e = construireEntrepriseDepuisModele({ modeleId: "mod-polyelevage", nom: "Ferme d'exemple", ville: "Kara", region: "Kara", dirigeantNom: "Toi" }, ID_EXEMPLE);
  const { snapshot } = e;
  for (const cycle of snapshot.cycles) {
    cycle.debut_jour = -ECOULE;
    cycle.fin_prevue_jour -= ECOULE;
    for (const tache of cycle.taches) {
      if (tache.debut_jour + tache.duree_jours <= ECOULE - 7) tache.etat = "terminee";
      else if (tache.debut_jour <= ECOULE) tache.etat = "en_cours";
    }
  }
  const saisie = (id: string, jour: number, type: Operation["type"], libelle: string, montant?: number): Operation => ({ id, jour, type, libelle, montant });
  const [premier, second] = snapshot.cycles;
  if (premier) premier.operations = [saisie("ex-1", -18, "depense", "Semences et fumure de fond", 86000), saisie("ex-2", -6, "depense", "Sarclage, deux journaliers", 14000)];
  if (second) second.operations = [saisie("ex-3", -20, "depense", "Poussins d'un jour", 195000), saisie("ex-4", -3, "observation", "Lot en bonne forme, eau changée matin et soir")];
  snapshot.finances.comptes = [{ id: `cpt-${ID_EXEMPLE}-caisse`, libelle: "Caisse principale", solde_fcfa: 640000 }];
  memo = e;
  return e;
}
