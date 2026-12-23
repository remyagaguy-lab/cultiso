import { json } from "@/modules/cultiplan/http";
import { ouvrirBase } from "@/lib/site/base/stockage";
import { SUJETS_CONTACT } from "@/lib/site/types";

const PAR_CONTACT = 5;
const PAR_JOUR = 300;

/** La page Contact. Ouverte à tous, donc freinée : cinq messages par jour et par contact, et un plafond pour tout le site. */
export async function POST(req: Request): Promise<Response> {
  const origine = req.headers.get("Origin");
  if (origine && new URL(origine).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) return json({ code: "refuse" }, 403);
  const texte = await req.text();
  if (texte.length > 12_000) return json({ code: "invalide" }, 413);
  let c: Record<string, unknown>;
  try { c = JSON.parse(texte) as Record<string, unknown>; } catch { return json({ code: "invalide" }, 400); }
  const lire = (k: string) => (typeof c?.[k] === "string" ? (c[k] as string).trim() : "");
  const [nom, contact, sujet, message] = [lire("nom"), lire("contact"), lire("sujet"), lire("message")];
  if (nom.length < 2 || nom.length > 120 || contact.length < 6 || contact.length > 160 || message.length < 10 || message.length > 3000 || !SUJETS_CONTACT.some((s) => s.cle === sujet)) return json({ code: "invalide" }, 400);
  try {
    const base = await ouvrirBase();
    if (!base) return json({ code: "indisponible" }, 503);
    const hier = new Date(Date.now() - 86_400_000).toISOString();
    // Le compte et l'écriture se font d'un seul geste : deux envois simultanés ne passent pas au travers.
    const { meta } = await base.prepare(
      `INSERT INTO messages (id, nom, contact, sujet, message, cree_le) SELECT ?, ?, ?, ?, ?, ?
       WHERE (SELECT count(*) FROM messages WHERE cree_le > ? AND lower(contact) = lower(?)) < ${PAR_CONTACT} AND (SELECT count(*) FROM messages WHERE cree_le > ?) < ${PAR_JOUR}`,
    ).bind(crypto.randomUUID(), nom, contact, sujet, message, new Date().toISOString(), hier, contact, hier).all();
    return meta.changes ? json({ ok: true }) : json({ code: "trop" }, 429);
  } catch (e) {
    console.error("[site] message de contact", e);
    return json({ code: "indisponible" }, 503);
  }
}
