/** Remplaçant local de D1 et de R2, pour le développement et les tests. Jamais chargé par le Worker en ligne. */
import type * as Fs from "node:fs";
import type * as Chemin from "node:path";
import type { BaseSite, Fichiers, Requete } from "./stockage";

/** Le peu de node:sqlite dont on se sert (absent des types de Node installés). */
type Ligne = Record<string, unknown>;
interface Sqlite { DatabaseSync: new (chemin: string) => { exec(sql: string): void; prepare(sql: string): { all(...v: unknown[]): Ligne[]; get(...v: unknown[]): Ligne | undefined } } }

const MIGRATIONS = "cloudflare/d1/migrations";
const TYPES: Record<string, string> = { webp: "image/webp", pdf: "application/pdf" };

export async function ouvrirLocal(dossier: string): Promise<{ base: BaseSite; fichiers: Fichiers }> {
  // process.getBuiltinModule : les outils de construction n'essaient pas d'embarquer ces modules.
  const fs = process.getBuiltinModule("node:fs") as typeof Fs;
  const { join } = process.getBuiltinModule("node:path") as typeof Chemin;
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as unknown as Sqlite;
  const enMemoire = dossier === ":memory:";
  if (!enMemoire) fs.mkdirSync(join(dossier, "fichiers"), { recursive: true });
  const db = new DatabaseSync(enMemoire ? ":memory:" : join(dossier, "site.sqlite"));
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; CREATE TABLE IF NOT EXISTS _migrations (nom TEXT PRIMARY KEY)");
  const faites = new Set(db.prepare("SELECT nom FROM _migrations").all().map((l) => String(l.nom)));
  for (const nom of fs.readdirSync(MIGRATIONS).filter((n) => n.endsWith(".sql")).sort()) {
    if (faites.has(nom)) continue;
    db.exec(`BEGIN; ${fs.readFileSync(join(MIGRATIONS, nom), "utf8")}; INSERT INTO _migrations VALUES ('${nom}'); COMMIT;`);
  }

  class Locale implements Requete {
    constructor(private readonly sql: string, private readonly valeurs: unknown[] = []) {}
    bind(...valeurs: unknown[]) { return new Locale(this.sql, valeurs); }
    lancer<T>() {
      const results = db.prepare(this.sql).all(...this.valeurs).map((l) => ({ ...l })) as T[];
      return { results, meta: { changes: Number(db.prepare("SELECT changes() AS n").get()?.n ?? 0) } };
    }
    async all<T>() { return this.lancer<T>(); }
  }
  const base: BaseSite = {
    prepare: (sql) => new Locale(sql),
    async batch(requetes) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const r = requetes.map((x) => (x as Locale).lancer<Record<string, unknown>>());
        db.exec("COMMIT");
        return r;
      } catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };

  const memoire = new Map<string, Uint8Array>();
  const type = (cle: string) => TYPES[cle.split(".").at(-1) ?? ""] ?? "application/octet-stream";
  const place = (cle: string) => join(dossier, "fichiers", cle);
  const fichiers: Fichiers = {
    async lire(cle) {
      const contenu = enMemoire ? memoire.get(cle) : fs.existsSync(place(cle)) ? new Uint8Array(fs.readFileSync(place(cle))) : undefined;
      return contenu ? { body: contenu, size: contenu.length, type: type(cle) } : null;
    },
    async poser(cle, contenu) { if (enMemoire) memoire.set(cle, contenu); else fs.writeFileSync(place(cle), contenu); },
    async retirer(cle) { if (enMemoire) memoire.delete(cle); else fs.rmSync(place(cle), { force: true }); },
  };
  return { base, fichiers };
}
