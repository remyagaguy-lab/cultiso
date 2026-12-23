/** Lecture publique du contenu du site, côté serveur. Sans base ou en cas de panne : null, et les textes livrés avec le code servent. */
import { lireLigne } from "./base/executer";
import type { LignesSite, TableSite } from "./base/lignes";
import { ouvrirBase } from "./base/stockage";

export async function lireSite<T extends TableSite, R = LignesSite[T]>(table: T, sql: string, ...valeurs: unknown[]): Promise<R[] | null> {
  try {
    const base = await ouvrirBase();
    return base ? (await base.prepare(sql).bind(...valeurs).all()).results.map((l) => lireLigne(table, l) as R) : null;
  } catch (e) {
    console.error("[site] lecture", table, e instanceof Error ? e.message : e);
    return null;
  }
}
