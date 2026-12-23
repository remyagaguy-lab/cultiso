"use client";

import { useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { FONCTIONS } from "@/contenu/fonctions";
import { fr } from "@/lib/site/typo";
import { plier } from "@/lib/site/recherche";
import { LienFleche } from "./Blocs";

export function ChercheFonctions() {
  const [mot, setMot] = useState("");
  const [seul, setSeul] = useState(false);
  const cherche = plier(mot).split(/\s+/).filter(Boolean);
  const groupes = FONCTIONS.map((g) => ({ ...g, items: g.items.filter((f) => (!seul || !f.bientot) && cherche.every((m) => plier(`${g.nom} ${f.nom} ${f.texte}`).includes(m))) })).filter((g) => g.items.length);
  const n = groupes.reduce((t, g) => t + g.items.length, 0);
  return (
    <>
      <div className="sp-outils">
        <label className="sp-chercher"><span className="sr-only">Chercher une fonction</span><MagnifierIcon aria-hidden="true" /><input type="search" value={mot} onChange={(e) => setMot(e.target.value)} placeholder="Par exemple : stock, banque, équipe" /></label>
        <div className="sp-filtres"><button type="button" aria-pressed={seul} onClick={() => setSeul(!seul)}>Déjà disponible</button></div>
      </div>
      <p className="sr-only" role="status">{n} fonctions affichées</p>
      {groupes.length ? (
        <div className="sp-fonctions">
          {groupes.map((g) => (
            <section key={g.cle} aria-labelledby={`f-${g.cle}`}>
              <div><h2 id={`f-${g.cle}`}>{g.nom}</h2><LienFleche href={g.href}>En savoir plus</LienFleche></div>
              <ul>{g.items.map((f) => <li key={f.nom}><h3>{f.nom}{f.bientot ? <span className="sp-bientot">Bientôt</span> : null}</h3><p>{fr(f.texte)}</p></li>)}</ul>
            </section>
          ))}
        </div>
      ) : <p className="sp-rien">Rien ne correspond à « {mot} ». Essaie un mot plus court, ou <Link href="/contact">dis-nous ce qui te manque</Link>.</p>}
    </>
  );
}
