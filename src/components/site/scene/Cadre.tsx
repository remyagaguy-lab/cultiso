"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconeCultisia, IconeNav } from "@/components/layout/IconeNav";

type Espace = "accueil" | "gestion" | "cultisia" | "projets" | "marche";
const NOMS: Record<Espace, string> = { accueil: "Accueil", gestion: "Gestion", cultisia: "Cultisia", projets: "Projets", marche: "Marché" };

/**
 * Le cadre d'un morceau d'interface : l'espace d'où il vient, puis la vue. Les jauges se remplissent et les lignes arrivent
 * quand le cadre entre à l'écran. Sans script, tout est déjà visible.
 */
export function Cadre({ espace, vue, droite, className = "", children }: { espace: Espace; vue: string; droite?: ReactNode; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < window.innerHeight * 0.85) return;
    el.dataset.vu = "non";
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.vu = "oui"; o.disconnect(); } }, { threshold: 0.35 });
    o.observe(el);
    return () => { o.disconnect(); delete el.dataset.vu; };
  }, []);
  return (
    <div className={`sp-m sc-m ${className}`} ref={ref}>
      <p className="sc-m-tete">
        <span>{espace === "cultisia" ? <IconeCultisia className="sc-m-ic" /> : <IconeNav nom={espace} className="sc-m-ic" />}{NOMS[espace]}</span><i>/</i><b>{vue}</b>
        {droite ? <span className="sc-m-droite">{droite}</span> : null}
      </p>
      <div className="sc-m-corps">{children}</div>
    </div>
  );
}
