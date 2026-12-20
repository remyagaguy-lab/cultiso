// Génère, depuis les logos définitifs (public/marque/*.svg), les icônes raster : apple-touch-icon, icônes d'application,
// favicon.ico et l'image d'aperçu social (1200 x 630). Aucun dessin nouveau : on ne fait que raster les fichiers du design system.
// Usage : node scripts/ds/generer-icones.mjs
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { lancerNavigateur } from "./navigateur.mjs";

const ici = (p) => fileURLToPath(new URL(p, import.meta.url));
const marque = (f) => ici(`../../public/marque/${f}`);

const claire = readFileSync(marque("icone-claire.svg"));
for (const [nom, taille] of [["apple-touch-icon.png", 180], ["icone-192.png", 192], ["icone-512.png", 512]]) {
  await sharp(claire, { density: 384 }).resize(taille, taille).png().toFile(marque(nom));
}

// favicon.ico : trois PNG (16, 32, 48) dans un conteneur ICO. Sur l'icône claire, le soleil reste lisible dès 16 px.
const tailles = [16, 32, 48];
const pngs = await Promise.all(tailles.map((t) => sharp(claire, { density: 384 }).resize(t, t).png().toBuffer()));
const entete = Buffer.alloc(6);
entete.writeUInt16LE(0, 0); entete.writeUInt16LE(1, 2); entete.writeUInt16LE(pngs.length, 4);
let decalage = 6 + 16 * pngs.length;
const entrees = pngs.map((png, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(tailles[i], 0); e.writeUInt8(tailles[i], 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8); e.writeUInt32LE(decalage, 12);
  decalage += png.length;
  return e;
});
writeFileSync(ici("../../public/favicon.ico"), Buffer.concat([entete, ...entrees, ...pngs]));

// Aperçu social : logo clair sur coton, signature en italique minuscules (voix du design system), police du projet.
const police = pathToFileURL(ici("../../src/app/fonts/plus-jakarta-sans-latin.woff2")).href;
const logo = pathToFileURL(marque("logo-clair.svg")).href;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:PJS;src:url("${police}");font-weight:200 800}
html,body{margin:0;width:1200px;height:630px;background:#F5F2EA}
body{display:grid;place-content:center;justify-items:center;gap:36px}
img{width:760px;display:block}
p{margin:0;font:italic 600 40px/1.2 PJS,sans-serif;color:#173F31;letter-spacing:-.01em}
</style><img src="${logo}" alt=""><p>l'agrobusiness sans improvisation</p>`;
const navigateur = await lancerNavigateur();
const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
const fichier = join(mkdtempSync(join(tmpdir(), "cultiso-og-")), "apercu.html");
writeFileSync(fichier, html);
await page.goto(pathToFileURL(fichier).href);
await page.waitForLoadState("networkidle");
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: marque("apercu-social.png") });
await navigateur.close();
console.log("icônes, favicon.ico et aperçu social générés dans public/");
