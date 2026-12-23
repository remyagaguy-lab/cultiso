import { adressePhoto, estPhoto, jeuPhoto, PHOTOS, type ClePhoto } from "@/contenu/photos";

/** Une photo du catalogue, ou une image ajoutée depuis l'administration. */
export type SourcePhoto = ClePhoto | { src: string; alt: string };
/** Quatre formats seulement, pour que les bords tombent toujours sur la grille. */
export type FormatPhoto = "3x2" | "4x5" | "1x1" | "2x1";

const RAPPORTS: Record<FormatPhoto, number> = { "3x2": 1.5, "4x5": 0.8, "1x1": 1, "2x1": 2 };
/**
 * Le navigateur choisit la version d'une photo d'après la largeur du cadre. Quand le cadre est plus haut que la photo, celle-ci
 * est agrandie pour remplir la hauteur : sans correction, une petite version est étirée et paraît floue.
 */
export function taillesReelles(tailles: string, rapportPhoto: number, rapportCadre: number): string {
  const f = Math.round((rapportPhoto / rapportCadre) * 100) / 100;
  return f <= 1.02 ? tailles : tailles.split(",").map((t) => t.replace(/(\d+(?:\.\d+)?)(vw|px)\s*$/, (_m, n: string, u: string) => `${Math.round(Number(n) * f)}${u}`)).join(",");
}

/** Retrouve la clé du catalogue derrière une adresse enregistrée en base. */
export function versSource(url: string | null | undefined, alt = ""): SourcePhoto | null {
  if (!url) return null;
  const cle = /^\/images\/site\/([a-z-]+)-\d+\.webp$/.exec(url)?.[1];
  return cle && estPhoto(cle) ? (alt && alt !== PHOTOS[cle].alt ? { src: url, alt } : cle) : { src: url, alt };
}

export function Photo({ photo, format = "3x2", position, tailles = "(max-width: 899px) 100vw, 50vw", prioritaire, decorative, className = "" }: { photo: SourcePhoto; format?: FormatPhoto; position?: string; tailles?: string; prioritaire?: boolean; decorative?: boolean; className?: string }) {
  const cat = typeof photo === "string" ? { src: adressePhoto(photo), srcSet: jeuPhoto(photo), alt: PHOTOS[photo].alt } : { src: photo.src, srcSet: undefined, alt: photo.alt };
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cat.src} srcSet={cat.srcSet} sizes={typeof photo === "string" ? taillesReelles(tailles, PHOTOS[photo].l / PHOTOS[photo].h, RAPPORTS[format]) : undefined} alt={decorative ? "" : cat.alt} className={`sp-photo sp-f-${format} ${className}`} style={position ? { objectPosition: position } : undefined}
      loading={prioritaire ? "eager" : "lazy"} fetchPriority={prioritaire ? "high" : undefined} decoding="async" />
  );
}
