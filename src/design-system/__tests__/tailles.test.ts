/**
 * Garde-fou des tailles. Une commande (bouton, champ, onglet, filtre) prend sa hauteur
 * dans les jetons (--cible-min, --cible-tactile, --cible-grande), jamais dans un chiffre écrit à la main.
 * Exception justifiée : écrire « taille : <raison> » dans un commentaire sur la même ligne.
 */
import fs from "node:fs";
import path from "node:path";
import { tailles, taillesSouris } from "../jetons";

const RACINE = path.join(process.cwd(), "src");
const fichiers = (dossier: string, ext: string): string[] =>
  fs.readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dossier, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : fichiers(p, ext);
    return p.endsWith(ext) ? [p] : [];
  });
const nom = (p: string) => path.relative(RACINE, p).replace(/\\/g, "/");
const COMMANDE = /(?:^|[\s,>(])(?:button|input|select)\b|btn|onglet|saisie|pastille|bascule/;

describe("tailles des commandes", () => {
  it("à la souris, les hauteurs restent celles de la règle", () => {
    expect(taillesSouris).toMatchObject({ "cible-min": "28px", "cible-tactile": "32px", "cible-grande": "40px" });
    expect(tailles).toMatchObject({ "cible-tactile": "44px", "cible-min": "36px", "barre-espaces": "56px" });
  });

  it("aucune commande n'a de hauteur écrite à la main dans les feuilles de style", () => {
    const fautes: string[] = [];
    for (const f of fichiers(RACINE, ".css")) {
      const s = fs.readFileSync(f, "utf8");
      for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}(?=([^\n]*))/g)) {
        const selecteur = m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
        const cible = selecteur.split(",").some((x) => COMMANDE.test(x) && !/(?:svg|::?(?:before|after)|\b(?:b|i|span|small|img))\)?\s*$/.test(x));
        if (!cible && !/cursor:\s*pointer/.test(m[2])) continue;
        if (/taille\s*:/.test(m[1] + m[2].replace(/taille-/g, "") + m[3])) continue;
        for (const h of m[2].matchAll(/(?:^|[\s;])(?:min-)?height:\s*([\d.]+)(px|rem)/g)) {
          const px = Number(h[1]) * (h[2] === "rem" ? 16 : 1);
          if (px > 32 && px <= 72) fautes.push(`${nom(f)} : ${selecteur.slice(0, 80)} → ${px}px`);
        }
      }
    }
    expect(fautes).toEqual([]);
  });

  it("aucun écran ne force la hauteur d'une commande avec une classe chiffrée", () => {
    const fautes: string[] = [];
    for (const f of [...fichiers(path.join(RACINE, "app"), ".tsx"), ...fichiers(path.join(RACINE, "components"), ".tsx")]) {
      fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => {
        // Un bloc de mise en page, une vignette ou un bouton réservé au téléphone ne sont pas concernés.
        if (/taille\s*:|marche-product-stage|(?:sm|md):hidden|<(?:div|section|header|span|p|li)\b/.test(l)) return;
        const force = /(?<![\w-])!?min-h-(?:9|10|11|\[(?:3[6-9]|4\d|5\d)px\])(?![\w.])/.test(l) || (/cul-focus/.test(l) && /(?<![\w-])!?h-(?:9|10|11|12|14|\[(?:3[6-9]|4\d|5\d)px\])(?![\w.])/.test(l));
        if (force) fautes.push(`${nom(f)}:${i + 1}`);
      });
    }
    expect(fautes).toEqual([]);
  });

  it("dans l'application, aucun composant ne réclame la grande taille", () => {
    const fautes = [...fichiers(path.join(RACINE, "app"), ".tsx"), ...fichiers(path.join(RACINE, "components"), ".tsx")]
      .filter((f) => !/\/(?:\(auth\)|auth|design-system)\//.test(`/${nom(f)}`))
      .filter((f) => /size="large"/.test(fs.readFileSync(f, "utf8")))
      .map(nom);
    expect(fautes).toEqual([]);
  });
});
