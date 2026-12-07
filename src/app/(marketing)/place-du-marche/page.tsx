import { PlaceMarchePublicClient } from "@/components/marche-public/PlaceMarchePublicClient";

export const metadata = {
  title: "Place du Marché Agricole | Cultiso",
  description:
    "Découvrez les offres directes des éleveurs, producteurs, agro-fournisseurs, transformateurs, transporteurs et acteurs circulaires en Afrique de l'Ouest.",
};

export default function PlaceDuMarchePage() {
  return <PlaceMarchePublicClient />;
}
