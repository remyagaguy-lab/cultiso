// Route ouverte : données publiques, les mêmes pour tout le monde. L'application Android s'en sert pour le tour précis.
import { ouverte } from "@/domaines/terrain/http";
import { orbites } from "@/domaines/terrain/orbites";

export async function GET(req: Request): Promise<Response> {
  const r = await ouverte(req, "orbites", 30, () => orbites());
  if (r.ok) r.headers.set("Cache-Control", "public, max-age=1800, s-maxage=1800");
  return r;
}
