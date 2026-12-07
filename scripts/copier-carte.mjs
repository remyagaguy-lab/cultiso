// Copie le travailleur de MapLibre GL (carte des parcelles) dans public/vendor : le bundler ne le sert pas tout seul.
// Lancé après chaque installation (postinstall) pour rester à la version installée.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(racine, "node_modules", "maplibre-gl", "dist", "maplibre-gl-worker.mjs");
const cible = join(racine, "public", "vendor", "maplibre-gl-worker.mjs");

if (!existsSync(source)) {
  console.warn("[carte] maplibre-gl absent : travailleur non copié.");
} else {
  mkdirSync(dirname(cible), { recursive: true });
  copyFileSync(source, cible);
  console.log("[carte] travailleur MapLibre copié dans public/vendor.");
}
