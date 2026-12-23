/**
 * Écrit le SQL qui range dans D1 les textes et l'aide livrés avec le code (à lancer une fois, sur une base neuve).
 *   npx tsx scripts/site/exporter-contenu.ts contenu.sql
 *   npx wrangler d1 execute cultiso-site --remote --file contenu.sql
 * Une ligne déjà présente n'est jamais remplacée : ce que l'administration a changé reste.
 */
import { writeFileSync } from "node:fs";
import { AIDE } from "../../src/contenu/aide";
import { ARTICLES_LIVRES } from "../../src/contenu/articles";
import { executer } from "../../src/lib/site/base/executer";
import { ouvrirLocal } from "../../src/lib/site/base/local";

const sortie = process.argv[2];
if (!sortie) throw new Error("Indique le fichier à écrire.");
const ecrire = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

async function lancer() {
  // Passer par les mêmes règles que l'administration : un texte refusé là-bas le serait aussi ici.
  const { base } = await ouvrirLocal(":memory:");
  const qui = { id: "depot", role: "admin" } as const;
  const articles = ARTICLES_LIVRES.map(({ modifie_le: _modifie, ...a }) => ({ ...a, statut: "publie", origine: "depot" }));
  for (const [table, lignes] of [["articles", articles], ["aide", AIDE.map((q, i) => ({ ...q, ordre: (i + 1) * 10 }))]] as const) {
    const r = await executer(base, qui, { table, action: "creer", lignes });
    if (r.error) throw new Error(`${table} : ${r.error.message}`);
  }
  const sql: string[] = [];
  for (const table of ["articles", "aide"]) {
    for (const l of (await base.prepare(`SELECT * FROM ${table}`).all()).results) {
      if ("modifie_par" in l) l.modifie_par = null;
      sql.push(`INSERT OR IGNORE INTO ${table} (${Object.keys(l).join(", ")}) VALUES (${Object.values(l).map(ecrire).join(", ")});`);
    }
  }
  writeFileSync(sortie, `${sql.join("\n")}\n`);
  console.log(`${sql.length} lignes écrites.`);
}
void lancer();
