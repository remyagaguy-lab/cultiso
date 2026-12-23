/** Côté navigateur : la même écriture que supabase-js (`from().select().eq()`), envoyée à /api/site/contenu. */
import { createClient } from "@/lib/supabase/client";
import type { Demande, ErreurSite, LignesSite, TableSite } from "./lignes";

type Decoupe<S extends string> = S extends `${infer A},${infer B}` ? A | Decoupe<B> : S;
type Choix<L, S extends string> = S extends "*" ? L : Pick<L, Decoupe<S> & keyof L>;
type Resultat<R> = { data: R; error: null; count: number | null } | { data: null; error: ErreurSite; count: null };

export async function jetonCourant(): Promise<string> {
  const { data } = await createClient().auth.getSession();
  return data.session?.access_token ?? "";
}

class Appel<L, R> implements PromiseLike<Resultat<R>> {
  constructor(private readonly d: Demande, private readonly forme: "liste" | "une" | "peut-etre" = "liste") {}
  private avec<S = R>(suite: Partial<Demande>, forme = this.forme) { return new Appel<L, S>({ ...this.d, ...suite }, forme); }
  select<S extends string>(colonnes: S) { return this.avec<Choix<L, S>[]>({ colonnes: colonnes === "*" ? ["*"] : colonnes.split(",") }); }
  eq<C extends keyof L & string>(c: C, v: L[C]) { return this.avec({ filtres: [...(this.d.filtres ?? []), [c, "eq", v]] }); }
  in<C extends keyof L & string>(c: C, v: L[C][]) { return this.avec({ filtres: [...(this.d.filtres ?? []), [c, "in", v]] }); }
  contient(c: keyof L & string, v: string) { return this.avec({ filtres: [...(this.d.filtres ?? []), [c, "contient", v]] }); }
  order(c: keyof L & string, o?: { ascending: boolean }) { return this.avec({ ordre: [...(this.d.ordre ?? []), [c, o?.ascending === false ? "desc" : "asc"]] }); }
  limit(n: number) { return this.avec({ limite: n }); }
  range(de: number, a: number) { return this.avec({ depart: de, limite: a - de + 1 }); }
  single() { return this.avec<R extends (infer U)[] ? U : never>({}, "une"); }
  maybeSingle() { return this.avec<(R extends (infer U)[] ? U : never) | null>({}, "peut-etre"); }

  private async envoyer(): Promise<Resultat<R>> {
    const rate = (code: string, message: string): Resultat<R> => ({ data: null, error: { code, message }, count: null });
    try {
      const r = await fetch("/api/site/contenu", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await jetonCourant()}` }, body: JSON.stringify(this.d) });
      const c = (await r.json()) as Resultat<unknown[] | null>;
      if (c.error) return c;
      if (this.forme === "liste") return c as Resultat<R>;
      const ligne = c.data?.[0] ?? null;
      return this.forme === "une" && !ligne ? rate("PGRST116", "Ligne introuvable.") : { data: ligne as R, error: null, count: c.count };
    } catch {
      return rate("XX000", "Le site ne répond pas.");
    }
  }
  then<A = Resultat<R>, B = never>(ok?: ((r: Resultat<R>) => A | PromiseLike<A>) | null, non?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.envoyer().then(ok, non);
  }
}

/** Le contenu du site (Cloudflare D1). Les droits sont tenus par le serveur, jamais par l'écran. */
export function contenu<T extends TableSite>(table: T) {
  type L = LignesSite[T];
  const lignes = (v: Partial<L> | Partial<L>[]) => [v].flat() as Record<string, unknown>[];
  return {
    select: <S extends string>(colonnes: S, o?: { count?: "exact"; head?: boolean }) =>
      new Appel<L, Choix<L, S>[]>({ table, action: "lire", colonnes: colonnes === "*" ? undefined : colonnes.split(","), compter: o?.count === "exact", tete: o?.head }),
    insert: (v: Partial<L> | Partial<L>[]) => new Appel<L, null>({ table, action: "creer", lignes: lignes(v) }),
    upsert: (v: Partial<L>) => new Appel<L, null>({ table, action: "poser", lignes: lignes(v) }),
    update: (v: Partial<L>) => new Appel<L, null>({ table, action: "modifier", lignes: lignes(v) }),
    delete: () => new Appel<L, null>({ table, action: "supprimer" }),
  };
}
