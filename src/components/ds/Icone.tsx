import type { SVGProps } from "react";

/** Icônes d'interface du design system : trait 1,75 sur 24, bouts ronds (même dessin que Lucide). Jamais de feuille, de soleil ni de sillon. */
const ICONES = {
  plus: "M12 5v14M5 12h14",
  x: "M18 6 6 18M6 6l12 12",
  check: "M20 6 9 17l-5-5",
  chevron: "m6 9 6 6 6-6",
  info: "M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  alerte: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0",
  erreur: "M12 8v4M12 16h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  succes: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 12l3 3 5-6",
  recherche: "M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  fleche: "M5 12h14M13 6l6 6-6 6",
  crayon: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
  menu: "M4 6h16M4 12h16M4 18h16",
  maison: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z",
  plan: "M9 3h6a1 1 0 0 1 1 1v1h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2V4a1 1 0 0 1 1-1ZM9 12l2 2 4-4M8 5h8",
  suivi: "M3 3v18h18M7 15l4-4 3 3 5-6",
  marche: "M5 8h14l-1.4 11.2a1 1 0 0 1-.8.8H7.4a1 1 0 0 1-1-.8ZM9 8V6a3 3 0 0 1 6 0v2",
  compte: "M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  hausse: "m5 15 7-7 7 7",
  baisse: "m5 9 7 7 7-7",
  lieu: "M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
} as const;

export type NomIcone = keyof typeof ICONES;

export function Icone({ name, size = 20, className, ...rest }: { name: NomIcone; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg className={["cs-icone", className].filter(Boolean).join(" ")} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={ICONES[name]} />
    </svg>
  );
}
