import { lireArticles } from "@/lib/site/articles";
import { lienArticle } from "@/lib/site/types";

export const revalidate = 3600;
const SITE = "https://www.cultiso.com";
const xml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function GET() {
  const items = (await lireArticles()).slice(0, 30).map((a) => `<item><title>${xml(a.titre)}</title><link>${SITE}${lienArticle(a.slug)}</link><guid>${SITE}${lienArticle(a.slug)}</guid><pubDate>${new Date(a.publie_le).toUTCString()}</pubDate><description>${xml(a.resume)}</description></item>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog de Cultiso</title><link>${SITE}/blog</link><description>Analyses et guides pour l'entreprise agricole.</description><language>fr</language>${items}</channel></rss>`, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
