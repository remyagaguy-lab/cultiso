"use client";

import { useEffect, useRef, type RefObject } from "react";
import { PERSONNES, type Personne } from "./Personnes";

/** Un geste se joue pendant l'étape `t` ; son effet se voit à l'étape suivante. La cause vient toujours avant l'effet. */
export interface Geste {
  t: number;
  qui: Personne;
  /** Nom posé sur l'élément visé (`data-cible`). */
  cible: string;
  /** Pour déplacer une carte : là où elle est posée. */
  vers?: string;
}

const centre = (el: Element, cadre: DOMRect) => {
  const r = el.getBoundingClientRect();
  return { x: r.left - cadre.left + Math.min(r.width / 2, 120), y: r.top - cadre.top + Math.min(r.height / 2, 60) };
};

/**
 * La souris d'une personne de l'équipe : elle va jusqu'à l'élément, clique, ou prend une carte et la pose ailleurs.
 * Seules des transformations sont animées, sans aucune mesure répétée.
 */
export function Curseur({ cadre, geste, enMarche }: { cadre: RefObject<HTMLDivElement | null>; geste?: Geste; enMarche: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const nom = useRef<HTMLElement>(null);
  useEffect(() => {
    const c = ref.current;
    const boite = cadre.current;
    if (!c || !boite) return;
    const cible = geste && enMarche ? boite.querySelector<HTMLElement>(`[data-cible="${geste.cible}"]`) : null;
    if (!geste || !cible) return;
    const minuteurs: number[] = [];
    const apres = (ms: number, f: () => void) => minuteurs.push(window.setTimeout(f, ms));
    const aller = (p: { x: number; y: number }) => { c.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`; };
    // Le contenu de l'étape finit d'arriver (420 ms), puis la souris part.
    apres(450, () => {
      const r = boite.getBoundingClientRect();
      const depart = centre(cible, r);
      // Le nom change quand la souris est cachée : elle appartient toujours à une seule personne.
      if (nom.current) nom.current.textContent = PERSONNES[geste.qui].nom;
      c.dataset.vu = "";
      aller(depart);
      const arrivee = geste.vers ? boite.querySelector<HTMLElement>(`[data-cible="${geste.vers}"]`) : null;
      if (!arrivee) return apres(900, () => { c.dataset.clic = ""; cible.dataset.presse = ""; });
      apres(720, () => {
        const a = arrivee.getBoundingClientRect();
        const b = cible.getBoundingClientRect();
        const dx = a.left - b.left;
        const dy = a.top - b.top;
        cible.dataset.porte = "";
        cible.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px) rotate(2deg)`;
        aller({ x: depart.x + dx, y: depart.y + dy });
      });
    });
    return () => {
      minuteurs.forEach((m) => window.clearTimeout(m));
      delete c.dataset.vu;
      delete c.dataset.clic;
      delete cible.dataset.presse;
      delete cible.dataset.porte;
      cible.style.transform = "";
    };
  }, [cadre, geste, enMarche]);
  return (
    <div className="sc-souris" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 20 22"><path d="M2 1.5 17.5 11l-7 1.4L6.8 19z" /></svg>
      <b ref={nom} />
    </div>
  );
}
