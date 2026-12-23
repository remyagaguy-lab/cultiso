import { VueCoursDesPrix } from "@/components/cours-des-prix/VueCoursDesPrix";
import { chargerMarche } from "@/lib/marche/lire-cours";

export const revalidate = 60;

export const metadata = {
  title: "Cours des prix | Cultiso",
  description: "Les prix agricoles relevés sur les marchés, par produit et par ville.",
};

/** Prix du marché : les produits de l'entreprise, puis les relevés. */
export default async function PagePrix() {
  return <VueCoursDesPrix marche={await chargerMarche()} avecComparatifBoutique />;
}
