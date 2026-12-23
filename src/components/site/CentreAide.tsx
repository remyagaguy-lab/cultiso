"use client";

import { useState } from "react";
import Link from "next/link";
import { AddCircleIcon, MagnifierIcon } from "@solar-icons/react/linear";
import type { QuestionAide } from "@/contenu/aide";
import { plier } from "@/lib/site/recherche";
import { versSlug } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";
import { TexteArticle } from "./Texte";

export function CentreAide({ questions, rubriques }: { questions: QuestionAide[]; rubriques: string[] }) {
  const [mot, setMot] = useState("");
  const mots = plier(mot).split(/\s+/).filter(Boolean);
  const vues = questions.filter((q) => mots.every((m) => plier(`${q.rubrique} ${q.question} ${q.reponse}`).includes(m)));
  const groupes = rubriques.map((r) => ({ r, items: vues.filter((q) => q.rubrique === r) })).filter((g) => g.items.length);
  return (
    <>
      <div className="sp-outils"><label className="sp-chercher"><span className="sr-only">Chercher dans l&apos;aide</span><MagnifierIcon aria-hidden="true" /><input type="search" value={mot} onChange={(e) => setMot(e.target.value)} placeholder="Chercher une réponse" /></label></div>
      <p className="sr-only" role="status">{vues.length} réponses affichées</p>
      {groupes.length ? (
        <div className="sp-aide sp-faq">
          <nav aria-label="Rubriques de l'aide">{groupes.map((g) => <a key={g.r} href={`#${versSlug(g.r)}`}>{g.r}</a>)}</nav>
          <div>
            {groupes.map((g) => (
              <section key={g.r} id={versSlug(g.r)} className="sp-aide-groupe">
                <h2>{g.r}</h2>
                {g.items.map((q) => <details key={q.question} open={mots.length > 0 && vues.length <= 3 ? true : undefined}><summary>{fr(q.question)}<AddCircleIcon className="sp-ic" aria-hidden="true" /></summary><div><TexteArticle source={q.reponse} /></div></details>)}
              </section>
            ))}
          </div>
        </div>
      ) : <p className="sp-rien">Aucune réponse pour « {mot} ». <Link href="/contact">Pose-nous la question</Link>, nous l&apos;ajouterons ici.</p>}
    </>
  );
}
