import { SuiviPublicClient } from "@/components/marche-public/SuiviPublicClient";

export const metadata = {
  title: "Suivi de commande | Marché Cultiso",
  description: "Suis en direct l'acheminement de ta commande agricole par référence et contact.",
};

export default async function PageSuiviPublic({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  return <SuiviPublicClient referenceInitiale={sp.ref ?? ""} />;
}
