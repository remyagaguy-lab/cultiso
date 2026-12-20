import React from "react";

/**
 * Logo Cultiso W4 (design system v1, 19/12/2026). On choisit un fichier de public/marque/ : aucune forme n'est redessinée,
 * aucune couleur recalculée. Zone libre autour : la moitié de la hauteur du symbole. Minimum : 24 px (logo complet), 16 px (symbole).
 *
 * variant : horizontal (logo complet, symbole + mot « cultiso ») | symbol (symbole seul) ; compact et vertical gardent le logo complet
 *           (le design system v1 n'a pas d'autre composition)
 * size    : xs | sm | md | lg | xl, hauteur 24/28/40/56/80 (logo complet) ou 20/28/40/56/80 (symbole)
 * tone    : on-light (couleur, sur surface claire) | on-dark (sillons et mot en coton, sur brand ou en thème Nuit)
 *           | on-color (coton, une couleur, sur photo foncée)
 */
export type LogoVariant = "horizontal" | "compact" | "vertical" | "symbol";
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";
export type LogoTone = "on-light" | "on-dark" | "on-color";

/** Largeur sur hauteur : viewBox 5899 x 1550 (logo complet), 200 x 200 (symbole). */
const RATIO = { complet: 5899 / 1550, symbole: 1 } as const;
const HAUTEUR = {
  complet: { xs: 24, sm: 28, md: 40, lg: 56, xl: 80 },
  symbole: { xs: 20, sm: 28, md: 40, lg: 56, xl: 80 },
} as const;
const FICHIER = {
  complet: { "on-light": "logo-clair", "on-dark": "logo-inverse", "on-color": "logo-blanc" },
  symbole: { "on-light": "symbole", "on-dark": "symbole-inverse", "on-color": "symbole-blanc" },
} as const;

export function logoSpec(variant: LogoVariant, size: LogoSize, tone: LogoTone) {
  const famille = variant === "symbol" ? "symbole" : "complet";
  const height = HAUTEUR[famille][size];
  return { src: `/marque/${FICHIER[famille][tone]}.svg`, width: Math.round(height * RATIO[famille]), height };
}

export interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  tone?: LogoTone;
  /** Logo purement décoratif (alt vide), par exemple à côté du nom écrit. */
  decorative?: boolean;
  priority?: boolean;
  className?: string;
}

export function Logo({ variant = "horizontal", size = "md", tone = "on-light", decorative = false, priority = false, className }: LogoProps) {
  const { src, width, height } = logoSpec(variant, size, tone);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={width} height={height} alt={decorative ? "" : "Cultiso"} className={className || "block"} loading={priority ? "eager" : "lazy"} decoding="async" style={{ height: "auto", maxWidth: "100%" }} />
  );
}

export default Logo;
