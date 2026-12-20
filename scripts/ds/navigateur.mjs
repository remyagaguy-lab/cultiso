// Lance Chromium pour les scripts du design system (icônes, captures, mesures).
// Variable CHROMIUM_PATH : chemin d'un chrome.exe si la version téléchargée par Playwright ne correspond pas.
import { existsSync } from "node:fs";
import { chromium } from "playwright";

const connu = `${process.env.LOCALAPPDATA ?? ""}/ms-playwright/chromium-1248/chrome-win64/chrome.exe`;

export async function lancerNavigateur(options = {}) {
  const executablePath = process.env.CHROMIUM_PATH ?? (existsSync(connu) ? connu : undefined);
  return chromium.launch({ executablePath, ...options });
}
