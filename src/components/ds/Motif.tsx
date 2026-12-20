import type { CSSProperties, ReactNode } from "react";
import donnees from "@/design-system/motif-donnees.json";

// Motif au trait du design system : la plantule du logo (un élément sur trois) et la chaîne de l'agrobusiness, ton sur ton.
// Composant serveur : le dessin des tuiles (≈ 55 Ko) ne part jamais dans le JavaScript du navigateur.
type Variante = "filiere" | "exploitation" | "signature" | "vif";
type Niveau = "filigrane" | "discret" | "present" | "plein";
type Fondu = "aucun" | "vers-bas" | "vers-haut" | "centre";
type Fond = "coton" | "surface" | "marque" | "vif" | "or";
const FOND_PAR_VARIANTE: Record<Variante, Fond> = { vif: "vif", signature: "coton", filiere: "coton", exploitation: "marque" };

const tuiles = donnees.tuiles as unknown as Record<string, { W: number; H: number; uses: string }>;
let compteur = 0;

export function Motif({ variante = "filiere", fond, niveau, fondu = "aucun", taille = 64, densite = "serre", className, style, children }: {
  variante?: Variante; fond?: Fond; niveau?: Niveau; fondu?: Fondu; taille?: number; densite?: "serre" | "aere"; className?: string; style?: CSSProperties; children?: ReactNode;
}) {
  const id = `cs-motif-${++compteur}`;
  const f = fond ?? FOND_PAR_VARIANTE[variante];
  const n = niveau ?? (variante === "vif" ? "present" : "discret");
  const t = tuiles[`${variante === "exploitation" ? "exploitation" : "filiere"}-${densite}`];
  const k = taille / 64;
  const uses = variante === "vif" ? t.uses.split('§-plantule"').join('§-plantule-plein"') : t.uses;
  const trait = Math.round(((1.6 / k) * 48) / 64 * 1000) / 1000;
  const svg = `<defs>${donnees.defs.split("§").join(id)}<pattern id="${id}" width="${t.W}" height="${t.H}" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><g class="cs-motif-g" stroke-width="${trait}">${uses.split("§").join(id)}</g></pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/>`;
  return (
    <div className={["cs-motif", `cs-motif-${variante}`, `cs-motif-fond-${f}`, `cs-motif-${n}`, `cs-motif-fondu-${fondu}`, className].filter(Boolean).join(" ")} style={style}>
      <svg className="cs-motif-trame" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: svg }} />
      {children != null ? <div className="cs-motif-contenu">{children}</div> : null}
    </div>
  );
}
