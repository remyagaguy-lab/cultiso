"use client";

import { useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { IconeCultisia, IconeNav } from "@/components/layout/IconeNav";
import { ECRANS, type CleEcran } from "./Ecrans";

const ESPACES: { cle: CleEcran; nom: string }[] = [
  { cle: "accueil", nom: "Accueil" },
  { cle: "gestion", nom: "Gestion" },
  { cle: "cultisia", nom: "Cultisia" },
  { cle: "projets", nom: "Projets" },
  { cle: "marche", nom: "Marché" },
];

/**
 * L'aperçu du produit : sa barre de navigation est celle de l'application et elle fonctionne.
 * Barre latérale quand le cadre est large, barre du bas (Cultisia au centre) quand il est étroit, comme dans Cultiso.
 */
export function Vitrine({ depart = "accueil" }: { depart?: CleEcran }) {
  const [espace, setEspace] = useState<CleEcran>(depart);
  const Ecran = ECRANS[espace];
  return (
    <figure className="sp-vitrine">
      <div className="sp-fenetre">
        <div className="sp-fen-nav" role="group" aria-label="Choisir un espace de l'aperçu">
          <span className="sp-fen-logo">
            <span className="[[data-theme=dark]_&]:hidden"><Logo size="sm" tone="on-light" decorative /></span>
            <span className="hidden [[data-theme=dark]_&]:block"><Logo size="sm" tone="on-dark" decorative /></span>
          </span>
          {ESPACES.map((e) => (
            <button key={e.cle} type="button" aria-pressed={espace === e.cle} onClick={() => setEspace(e.cle)} className={`sp-fen-lien sp-fen-${e.cle}`}>
              <span className="sp-fen-ic">
                {e.cle === "cultisia" ? <><IconeCultisia className="sp-ic sp-fen-clair" /><IconeCultisia surMarque className="sp-ic sp-fen-marque" /></> : <IconeNav nom={e.cle} className="sp-ic" />}
              </span>
              <span>{e.nom}</span>
            </button>
          ))}
        </div>
        <div className="sp-fen-corps" key={espace} aria-live="polite"><Ecran /></div>
      </div>
      <figcaption>Touche un espace pour l&apos;ouvrir. Ferme d&apos;exemple, chiffres d&apos;illustration.</figcaption>
    </figure>
  );
}
