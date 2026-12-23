import Link from "next/link";
import { lireSite } from "@/lib/site/lecture";
import { fr } from "@/lib/site/typo";

export interface ReglageAnnonce { actif: boolean; texte: string; lien: string; label: string }

/** Le bandeau du haut du site, écrit dans l'administration. Rien ne s'affiche tant qu'il n'est pas activé. */
export async function Annonce() {
  const r = (await lireSite<"reglages", { valeur: ReglageAnnonce }>("reglages", "SELECT valeur FROM reglages WHERE cle = 'annonce'"))?.[0]?.valeur;
  if (!r?.actif || !r.texte) return null;
  return <aside className="sp-annonce" aria-label="Annonce"><div><p>{fr(r.texte)}</p>{r.lien ? <Link href={r.lien}>{r.label || "En savoir plus"}</Link> : null}</div></aside>;
}
