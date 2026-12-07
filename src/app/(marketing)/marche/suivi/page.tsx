import { SuiviPublicClient } from "@/components/marche-public/SuiviPublicClient";

export const metadata = {
  title: "Suivi de commande | Marché Cultiso",
  description: "Suivez l'acheminement en direct de votre commande agricole par référence et contact.",
};

export default async function PageSuiviPublic({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  return <SuiviPublicClient referenceInitiale={sp.ref ?? ""} />;
}
