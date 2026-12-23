import { ouvrirFichiers } from "@/lib/site/base/stockage";

/** Les photos et les PDF du site. Un nom ne sert qu'une fois : le navigateur peut les garder un an. */
export async function GET(_req: Request, { params }: { params: Promise<{ cle: string }> }): Promise<Response> {
  const { cle } = await params;
  const absent = () => new Response("Introuvable", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[0-9a-f-]{36}\.(webp|pdf)$/.test(cle)) return absent();
  const f = await (await ouvrirFichiers())?.lire(cle);
  if (!f) return absent();
  return new Response(f.body as BodyInit, {
    headers: { "Content-Type": f.type, "Content-Length": String(f.size), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
  });
}
