"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

const charger = () => import("./ComposantsAntd");

/** Charge un composant lourd (Ant Design) seulement quand sa zone approche de l'écran : la page reste légère au premier affichage. */
export function ChargerAuDefilement({ attente }: { attente: string }) {
  const zone = useRef<HTMLDivElement>(null);
  const [Composant, setComposant] = useState<ComponentType | null>(null);
  useEffect(() => {
    const el = zone.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((e) => e.isIntersecting)) return;
        obs.disconnect();
        charger().then((m) => setComposant(() => m.default));
      },
      { rootMargin: "600px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return <div ref={zone}>{Composant ? <Composant /> : <div className="ds-charge">{attente}</div>}</div>;
}
