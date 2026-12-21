import { chargerDonneesCoursDesPrix } from "@/components/cours-des-prix/donneesPrix";
import { VueCoursDesPrix } from "@/components/cours-des-prix/VueCoursDesPrix";

export const revalidate = 60;

export const metadata = {
  title: "Cours des prix | Cultiso",
  description:
    "Suivez les cours des prix des céréales et produits agricoles sur les marchés locaux.",
};

export default async function MarchesPage() {
  const { products, locations, initialData } = await chargerDonneesCoursDesPrix();

  return (
    <VueCoursDesPrix
      initialProducts={products}
      initialLocations={locations}
      initialData={initialData}
    />
  );
}
