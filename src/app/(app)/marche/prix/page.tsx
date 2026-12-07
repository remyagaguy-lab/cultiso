import { chargerDonneesCoursDesPrix } from "@/components/cours-des-prix/donneesPrix";
import { VueCoursDesPrix } from "@/components/cours-des-prix/VueCoursDesPrix";

export const revalidate = 60;

export const metadata = {
  title: "Cours des prix | Cultiso",
  description:
    "Suivez les cours des prix des céréales et produits agricoles sur les marchés locaux.",
};

/** Prix du marché : comparatif boutique intégré puis relevés nationaux. */
export default async function PagePrix() {
  const { products, locations, initialData } = await chargerDonneesCoursDesPrix();

  return (
    <VueCoursDesPrix
      initialProducts={products}
      initialLocations={locations}
      initialData={initialData}
      avecComparatifBoutique
    />
  );
}
