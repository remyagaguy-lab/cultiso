"use client";

/**
 * Le barème indicatif des crédits Cultisia, lu dans `socle.parametres` (migration socle_commun).
 * Affiché dans « Abonnement & crédits ». Silencieux si la base ne peut pas être lue
 * (migration non appliquée) : pas d'erreur gênante sur une page de compte.
 */
import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ACTIONS_CREDIT,
  lireBaremeCredits,
  phraseCoutIndicatif,
  type ActionCredit,
} from "@/domaines/entreprise/credits";

export function BaremeCredits() {
  const supabase = useMemo(() => createClient(), []);
  const [bareme, setBareme] = useState<Record<ActionCredit, number> | null>(null);
  const [indisponible, setIndisponible] = useState(false);

  useEffect(() => {
    let annule = false;
    // La lecture du barème n'est pas bloquante : le compte peut être affiché sans (table absente).
    lireBaremeCredits(supabase)
      .then((b) => {
        if (annule) return;
        setBareme(b);
        setIndisponible(false);
      })
      .catch(() => {
        if (!annule) setIndisponible(true);
      });
    return () => {
      annule = true;
    };
  }, [supabase]);

  if (indisponible || !bareme) return null;

  return (
    <section aria-labelledby="titre-bareme-credits" className="rounded-[var(--ork-use-radius-control)] border border-border bg-sunken p-4 space-y-2">
      <div>
        <h3 id="titre-bareme-credits" className="text-sm font-bold text-foreground m-0">
          Coût indicatif des actions Cultisia
        </h3>
        <p className="text-xs text-muted mt-1 mb-0">
          Valeurs de travail, à confirmer : les montants ne sont pas encore fixés. Le coût réel sera annoncé avant toute action chère.
        </p>
      </div>
      <ul className="m-0 p-0 list-none grid gap-1.5 sm:grid-cols-3">
        {ACTIONS_CREDIT.map((action) => (
          <li key={action} className="rounded-lg bg-surface border border-border px-3 py-2 text-xs text-foreground">
            {phraseCoutIndicatif(action, bareme)}
          </li>
        ))}
      </ul>
    </section>
  );
}
