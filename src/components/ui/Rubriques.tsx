"use client";

import { useCallback, useEffect, useState } from "react";
import { drapeauDuChemin, lireDrapeaux } from "@/core/drapeaux";

const AUCUN: ReadonlySet<string> = new Set();
let lus: Promise<ReadonlySet<string>> | null = null;

/** Dit si un lien mène à une rubrique ouverte (les autres ne sont pas affichés). */
export function useRubriques(): (adresse: string) => boolean {
  const [actifs, setActifs] = useState(AUCUN);
  useEffect(() => {
    let monte = true;
    lus ??= lireDrapeaux();
    void lus.then((s) => {
      if (monte && s.size > 0) setActifs(s);
    });
    return () => {
      monte = false;
    };
  }, []);
  return useCallback(
    (adresse: string) => {
      const drapeau = drapeauDuChemin(adresse);
      return drapeau === null || actifs.has(drapeau);
    },
    [actifs],
  );
}

export function SiRubriqueOuverte({ href, children }: { href: string; children: React.ReactNode }) {
  return useRubriques()(href) ? <>{children}</> : null;
}
