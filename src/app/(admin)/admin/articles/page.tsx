import { ListeArticles } from "@/components/admin/ListeArticles";

export default async function Page({ searchParams }: { searchParams: Promise<{ etat?: string }> }) {
  const { etat } = await searchParams;
  return <ListeArticles key={etat ?? "tous"} etatInitial={etat} />;
}
