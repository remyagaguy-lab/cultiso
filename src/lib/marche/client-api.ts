/**
 * Client HTTP léger pour synchroniser l'UI Marché avec les routes `/api/marche/*`.
 * Joint automatiquement le jeton Bearer Supabase si l'utilisateur est connecté,
 * et ne jette jamais d'erreur bloquante en mode démo / hors-ligne (fallback étatLocal).
 */
import { createClient } from "@/lib/supabase/client";

export interface ReponseApiMarche<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

async function lireJetonSession(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function appelApiMarche<T = Record<string, unknown>>(
  chemin: string,
  options?: {
    method?: "GET" | "POST" | "PATCH";
    body?: unknown;
    requiertSession?: boolean;
  },
): Promise<ReponseApiMarche<T>> {
  const jeton = await lireJetonSession();
  if (options?.requiertSession && !jeton) {
    return { ok: false, status: 401, data: null };
  }

  try {
    const headers: Record<string, string> = {};
    if (options?.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (jeton) {
      headers.Authorization = `Bearer ${jeton}`;
    }

    const res = await fetch(chemin, {
      method: options?.method ?? "GET",
      headers,
      ...(options?.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}
