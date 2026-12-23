"use client";

import { useState, type ReactNode } from "react";
import { fr } from "@/lib/site/typo";
import { LienFleche } from "./Blocs";

export interface Profil { cle: string; nom: string; phrase: string; href: string; lien: string; scene: ReactNode }

/** Choisir sa situation : la liste à gauche, la scène à droite. Flèches du clavier comprises. */
export function Profils({ items }: { items: Profil[] }) {
  const [actif, setActif] = useState(0);
  const p = items[actif];
  return (
    <div className="sp-profils">
      <div className="sp-profils-liste" role="tablist" aria-label="Ta situation" aria-orientation="vertical">
        {items.map((i, k) => (
          <button key={i.cle} id={`profil-${i.cle}`} type="button" role="tab" aria-selected={k === actif} aria-controls="profil-scene" tabIndex={k === actif ? 0 : -1} onClick={() => setActif(k)}
            onKeyDown={(e) => {
              const pas = ["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 0;
              if (!pas) return;
              e.preventDefault();
              const n = (k + pas + items.length) % items.length;
              setActif(n);
              document.getElementById(`profil-${items[n].cle}`)?.focus();
            }}><b>{i.nom}</b><span>{fr(i.phrase)}</span></button>
        ))}
      </div>
      <div className="sp-profil" id="profil-scene" key={p.cle} role="tabpanel" aria-labelledby={`profil-${p.cle}`}>{p.scene}<LienFleche href={p.href}>{p.lien}</LienFleche></div>
    </div>
  );
}
