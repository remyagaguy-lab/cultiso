"use client";

import { useEffect, useState } from "react";
import type { ArticlePublic, Categorie } from "@/lib/site/types";
import { VueArticle } from "./VueArticle";

export interface MessageApercu { sorte: "cultiso-apercu"; article: ArticlePublic; categorie?: Categorie }

/** Reçoit le texte de l'éditeur, depuis la même adresse seulement, et seulement dans un cadre. */
export function Apercu() {
  const [m, setM] = useState<MessageApercu | null>(null);
  useEffect(() => {
    if (window.parent === window) return;
    const recevoir = (e: MessageEvent<MessageApercu | undefined>) => { if (e.origin === window.location.origin && e.source === window.parent && e.data?.sorte === "cultiso-apercu") setM(e.data); };
    window.addEventListener("message", recevoir);
    window.parent.postMessage({ sorte: "cultiso-apercu-pret" }, window.location.origin);
    return () => window.removeEventListener("message", recevoir);
  }, []);
  if (!m) return <div className="sp-int" style={{ paddingBlock: 96 }}><p>L&apos;aperçu s&apos;ouvre depuis l&apos;éditeur de l&apos;administration.</p></div>;
  return <VueArticle a={m.article} categorie={m.categorie} />;
}
