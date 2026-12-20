// Captures d'écran d'un groupe de pages, à 375 px et 1440 px, en Clair et en Nuit.
// Usage : node scripts/ds/capturer.mjs <baseUrl> <dossierSortie> <nom=chemin> [<nom=chemin> ...] [--largeurs=375,1440] [--themes=light,dark] [--pleine=non]
import { mkdirSync } from "node:fs";
import { lancerNavigateur } from "./navigateur.mjs";

const args = process.argv.slice(2);
const [base, sortie, ...reste] = args;
const options = Object.fromEntries(reste.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const pages = reste.filter((a) => !a.startsWith("--")).map((a) => a.split("="));
const largeurs = (options.largeurs ?? "375,1440").split(",").map(Number);
const themes = (options.themes ?? "light,dark").split(",");
const pleine = options.pleine !== "non";
mkdirSync(sortie, { recursive: true });

const navigateur = await lancerNavigateur();
for (const theme of themes) {
  for (const largeur of largeurs) {
    const contexte = await navigateur.newContext({ viewport: { width: largeur, height: largeur < 600 ? 812 : 900 }, deviceScaleFactor: 1, colorScheme: theme });
    await contexte.addInitScript((t) => { try { localStorage.setItem("cultiso-theme", t); } catch {} }, theme);
    for (const [nom, chemin] of pages) {
      const page = await contexte.newPage();
      const erreurs = [];
      page.on("pageerror", (e) => erreurs.push(e.message));
      try {
        await page.goto(new URL(chemin, base).href, { waitUntil: "load", timeout: 120000 });
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${sortie}/${nom}-${largeur}-${theme === "dark" ? "nuit" : "clair"}.png`, fullPage: pleine });
        console.log(`ok ${nom} ${largeur} ${theme}${erreurs.length ? " | erreurs: " + erreurs.slice(0, 2).join(" ; ") : ""}`);
      } catch (e) {
        console.log(`échec ${nom} ${largeur} ${theme}: ${e.message.split("\n")[0]}`);
      }
      await page.close();
    }
    await contexte.close();
  }
}
await navigateur.close();
