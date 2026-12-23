import { CULTURES, ELEVAGES, PISCICULTURE, TRANSFORMATION } from "./phrase-configuration";
import type { TypeActivite } from "./intentions";

/** Ce que l'écran « filières » propose, famille par famille. La personne ajoute librement ce qui manque. */
export const FAMILLES_FILIERES: ReadonlyArray<{ type: TypeActivite; nom: string; exemple: string; choix: readonly string[] }> = [
  { type: "vegetal", nom: "Cultures", exemple: "Ex. Gingembre", choix: CULTURES.map((c) => c.libelle) },
  { type: "animal", nom: "Élevage", exemple: "Ex. Pintades", choix: ELEVAGES.map((c) => c.libelle) },
  { type: "halieutique", nom: "Poissons", exemple: "Ex. Crevettes", choix: [...PISCICULTURE.map((c) => c.libelle), "Silure"] },
  { type: "transformation", nom: "Transformation", exemple: "Ex. Farine de soja", choix: TRANSFORMATION.map((c) => c.libelle).filter((l) => l !== "Transformation").concat("Farine", "Fruits séchés") },
  { type: "negoce", nom: "Commerce", exemple: "Ex. Volailles vivantes", choix: ["Produits agricoles", "Produits transformés", "Semences et engrais", "Aliments pour animaux", "Matériel agricole"] },
  { type: "services", nom: "Services", exemple: "Ex. Analyse de sol", choix: ["Labour", "Traitement des cultures", "Récolte", "Transport", "Location de matériel", "Conseil agricole", "Soins aux animaux"] },
];
