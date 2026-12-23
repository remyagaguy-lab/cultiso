import { Editeur } from "@/components/admin/Editeur";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const { id } = await params;
  const { type } = await searchParams;
  return <Editeur key={id} id={id} type={type === "guide" || type === "page" ? type : "article"} />;
}
