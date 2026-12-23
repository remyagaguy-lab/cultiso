import { Comptes } from "@/components/admin/Comptes";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <Comptes key={q ?? ""} recherche={typeof q === "string" ? q : ""} />;
}
