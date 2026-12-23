// Génère, depuis la source unique src/design-system/tokens.json (design system Cultiso v1) :
//   - src/design-system/jetons.css : variables CSS des thèmes Clair (par défaut) et Nuit, classes typographiques ;
//   - src/design-system/jetons.ts  : mêmes valeurs en TypeScript (thème Ant Design, page /design-system, tests).
// Usage : node scripts/ds/generer-jetons.mjs   (ou npm run ds:jetons)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ici = (p) => fileURLToPath(new URL(p, import.meta.url));
const t = JSON.parse(readFileSync(ici("../../src/design-system/tokens.json"), "utf8"));

const couleurs = t.color.tokens;
const uniforme = (c) => typeof c.value === "string" || c.value.light === c.value.dark;
const val = (c, th) => (typeof c.value === "string" ? c.value : c.value[th]);

const lignes = (liste, th) => liste.map((c) => `  --${c.name}: ${val(c, th)};`).join("\n");

const communes = couleurs.filter(uniforme);
const variables = couleurs.filter((c) => !uniforme(c));
const simples = (g) => t[g].tokens.filter((x) => typeof x.value === "string");

const familles = t.type.families;
const polices = [
  `  --font-display: ${familles.display};`,
  `  --font-sans: ${familles.sans};`,
].join("\n");

const echelle = (g, prefixe = "") => simples(g).map((x) => `  --${prefixe}${x.name}: ${x.value};`).join("\n");

const ombres = t.shadow.tokens;
const typo = t.type.groups.flatMap((g) => g.styles.map((s) => ({ ...s, famille: g.family })));
const classesTypo = typo
  .map((s) => {
    const props = [
      `font-family: var(--font-${s.famille})`,
      `font-size: ${s.fontSize}`,
      `line-height: ${s.lineHeight}`,
      `font-weight: ${s.fontWeight}`,
    ];
    if (s.letterSpacing) props.push(`letter-spacing: ${s.letterSpacing}`);
    if (s.name === "label-sm") props.push("text-transform: uppercase");
    if (s.name.startsWith("data-")) props.push("font-variant-numeric: tabular-nums");
    return `.t-${s.name} { ${props.join("; ")}; }`;
  })
  .join("\n");

const css = `/* GÉNÉRÉ par scripts/ds/generer-jetons.mjs depuis src/design-system/tokens.json (design system Cultiso v1, 19/12/2026).
   Ne pas modifier à la main : modifier tokens.json puis relancer \`npm run ds:jetons\`.
   Les interfaces n'emploient que les rôles (--primary, --surface, --on-surface…), jamais les gammes --ref-* ni les valeurs --marque-*. */

:root,
[data-theme="light"] {
  color-scheme: light;
  /* Couleurs de marque, gammes de référence et rôles identiques dans les deux thèmes */
${lignes(communes, "light")}
  /* Rôles propres au thème Clair */
${lignes(variables, "light")}
  /* Ombres teintées d'encre */
${ombres.map((o) => `  --${o.name}: ${o.value.light};`).join("\n")}
  /* Typographie */
${polices}
  /* Espacement (base 4 px) */
${echelle("spacing")}
  /* Rayons */
${echelle("radius")}
  /* Mouvement */
${echelle("duree")}
${echelle("courbe")}
  /* Mise en page, logo, motif */
${echelle("taille")}
${echelle("logo")}
${echelle("motif")}
}

/* Deux densités : les valeurs ci-dessus sont pour le doigt ; à la souris, les commandes se resserrent. */
@media (min-width: 768px) and (hover: hover) and (pointer: fine) {
  :root,
  [data-theme] {
${t.taille.tokens.filter((x) => x.souris).map((x) => `    --${x.name}: ${x.souris};`).join("\n")}
  }
}

[data-theme="dark"] {
  color-scheme: dark;
${lignes(variables, "dark")}
${ombres.map((o) => `  --${o.name}: ${o.value.dark};`).join("\n")}
}

/* Échelle typographique (display-lg à data-md) ; sur téléphone, display-lg et display-md descendent. */
${classesTypo}
@media (max-width: 599px) {
  .t-display-lg { font-size: 40px; line-height: 44px; }
  .t-display-md { font-size: 32px; line-height: 40px; }
}
.cs-num { font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  :root,
  [data-theme] { --duree-etat: 0ms; --duree-apparition: 0ms; --duree-transition: 0ms; }
}
`;

writeFileSync(ici("../../src/design-system/jetons.css"), css);

// ---- TypeScript ----
const objet = (th) =>
  Object.fromEntries(couleurs.filter((c) => !c.name.startsWith("ref-") && !c.name.startsWith("marque-")).map((c) => [c.name, val(c, th)]));
const gammes = {};
for (const c of couleurs.filter((x) => x.name.startsWith("ref-"))) {
  const [, gamme, ton] = c.name.split("-");
  (gammes[gamme] ??= {})[ton] = val(c, "light");
}
const marque = Object.fromEntries(couleurs.filter((c) => c.name.startsWith("marque-")).map((c) => [c.name.slice(7), val(c, "light")]));
const nomme = (g) => Object.fromEntries(t[g].tokens.map((x) => [x.name, x.value]));

const ts = `// GÉNÉRÉ par scripts/ds/generer-jetons.mjs depuis src/design-system/tokens.json. Ne pas modifier à la main.
// Source unique des valeurs du design system Cultiso v1 pour le code TypeScript (thème Ant Design, page /design-system, tests).

export type ThemeId = "light" | "dark";

export const roles = ${JSON.stringify({ light: objet("light"), dark: objet("dark") }, null, 2)} as const;

export type RoleCouleur = keyof typeof roles.light;

export const marque = ${JSON.stringify(marque, null, 2)} as const;

export const gammes = ${JSON.stringify(gammes, null, 2)} as const;

export const usages: Readonly<Record<string, string>> = ${JSON.stringify(
  Object.fromEntries(couleurs.filter((c) => !c.name.startsWith("ref-") && !c.name.startsWith("marque-")).map((c) => [c.name, c.usage ?? ""])),
  null,
  2,
)};

export const espacement = ${JSON.stringify(nomme("spacing"), null, 2)} as const;
export const rayons = ${JSON.stringify(nomme("radius"), null, 2)} as const;
export const ombres = ${JSON.stringify(nomme("shadow"), null, 2)} as const;
export const durees = ${JSON.stringify(nomme("duree"), null, 2)} as const;
export const courbes = ${JSON.stringify(nomme("courbe"), null, 2)} as const;
export const tailles = ${JSON.stringify(nomme("taille"), null, 2)} as const;
/** Mêmes tailles à la souris (écran d'au moins 768 px) : seules celles qui changent. */
export const taillesSouris = ${JSON.stringify(Object.fromEntries(t.taille.tokens.filter((x) => x.souris).map((x) => [x.name, x.souris])), null, 2)} as const;
export const logoJetons = ${JSON.stringify(nomme("logo"), null, 2)} as const;
export const motifJetons = ${JSON.stringify(nomme("motif"), null, 2)} as const;

export const familles = ${JSON.stringify(familles, null, 2)} as const;

export interface StyleTypo {
  name: string;
  family: "display" | "sans";
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
  sample: string;
  usage: string;
}

export const styles: readonly StyleTypo[] = ${JSON.stringify(
  typo.map((s) => ({ name: s.name, family: s.famille, fontSize: s.fontSize, lineHeight: s.lineHeight, fontWeight: s.fontWeight, ...(s.letterSpacing ? { letterSpacing: s.letterSpacing } : {}), sample: s.sample, usage: s.usage })),
  null,
  2,
)};

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Rapport de contraste WCAG entre deux couleurs « #rrggbb ». */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
`;
writeFileSync(ici("../../src/design-system/jetons.ts"), ts);
console.log("jetons.css et jetons.ts générés :", couleurs.length, "couleurs,", typo.length, "styles de texte");
