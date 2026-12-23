import { Entreprises } from "@/components/admin/Entreprises";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <Entreprises key={q ?? ""} recherche={typeof q === "string" ? q : ""} />;
}
