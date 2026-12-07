// Faux client Supabase en mémoire, juste assez pour lire et écrire le profil du porteur dans les tests.
import type { ClientBase } from "@/core/exploitation";

type Rangee = Record<string, unknown>;

export function fauxClientProfil(initial: Record<string, Rangee[]> = {}, erreurs: Record<string, { code: string; message: string }> = {}) {
  const tables: Record<string, Rangee[]> = {
    profils_porteur: [],
    existant: [],
    credits_en_cours: [],
    versions: [],
    activites: [],
    ...initial,
  };
  let sequence = 0;

  const from = (nom: string) => {
    const erreur = erreurs[nom] ?? null;
    const lignes = () => tables[nom];
    const lecture = (filtres: [string, unknown][]) =>
      lignes().filter((l) => filtres.every(([c, v]) => (v === "__non_nul__" ? l[c] !== null && l[c] !== undefined : v === "__nul__" ? l[c] === null || l[c] === undefined : l[c] === v)));
    const select = () => {
      const filtres: [string, unknown][] = [];
      const resultat = () => ({ data: erreur ? null : lecture(filtres), error: erreur });
      const chaine = {
        eq(c: string, v: unknown) {
          filtres.push([c, v]);
          return chaine;
        },
        order: () => chaine,
        limit: () => chaine,
        is(c: string, v: null) {
          filtres.push([c, v === null ? "__nul__" : v]);
          return chaine;
        },
        not(c: string, op: string, v: unknown) {
          if (op === "is" && v === null) filtres.push([c, "__non_nul__"]);
          return chaine;
        },
        single: async () => {
          const l = lecture(filtres)[0];
          return { data: erreur ? null : (l ?? null), error: erreur ?? (l ? null : { code: "PGRST116", message: "aucune ligne" }) };
        },
        maybeSingle: async () => ({ data: erreur ? null : (lecture(filtres)[0] ?? null), error: erreur }),
        then: (ok: (r: ReturnType<typeof resultat>) => unknown) => Promise.resolve(resultat()).then(ok),
      };
      return chaine;
    };
    return {
      select,
      upsert: async (ligne: Rangee, options: { onConflict: string }) => {
        if (erreur) return { error: erreur };
        const cles = options.onConflict.split(",");
        const i = lignes().findIndex((l) => cles.every((c) => (l[c] ?? null) === (ligne[c] ?? null)));
        if (i >= 0) lignes()[i] = { ...lignes()[i], ...ligne };
        else lignes().push({ ...ligne });
        return { error: null };
      },
      insert: async (nouvelles: Rangee | Rangee[]) => {
        if (erreur) return { error: erreur };
        for (const n of Array.isArray(nouvelles) ? nouvelles : [nouvelles]) lignes().push({ id: `id-${++sequence}`, ...n });
        return { error: null };
      },
      delete: () => ({
        eq: async (c: string, v: unknown) => {
          if (erreur) return { error: erreur };
          tables[nom] = lignes().filter((l) => l[c] !== v);
          return { error: null };
        },
      }),
    };
  };
  // Tous les schémas (org, plan, exploitation...) répondent avec les mêmes tables simulées.
  const schema = () => ({ from });
  return { client: { from, schema } as unknown as ClientBase, tables };
}
