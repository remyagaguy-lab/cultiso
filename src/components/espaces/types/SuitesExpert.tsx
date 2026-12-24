"use client";

import React, { createContext, useCallback, useContext } from "react";
import { Rate } from "antd";
import { useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { useRubriques } from "@/components/ui/Rubriques";
import { formatFcfa } from "@/lib/demo";
import { lireSuitesExpert, noterExpert, type SuiteExpert } from "@/domaines/personne";
import { jour } from "./briques";

const Suites = createContext<{ liste: SuiteExpert[]; noter: (id: string, note: number) => void } | null>(null);

/** Ajoute aux demandes d'expert la visite, les honoraires et l'avis, quand le réseau d'experts est ouvert. */
export function SuitesExpert({ children }: { children: React.ReactNode }) {
  const { client, entrepriseId } = useCompteMarche();
  const ouvert = useRubriques()("/expert");
  const { donnees, agir } = useLecture(useCallback(() => (ouvert && entrepriseId ? lireSuitesExpert(client, entrepriseId) : Promise.resolve([])), [client, entrepriseId, ouvert]));
  return <Suites.Provider value={{ liste: donnees ?? [], noter: (id, note) => void agir(() => noterExpert(client, id, note)) }}>{children}</Suites.Provider>;
}

export function SuiteDemande({ id, repondue }: { id: string; repondue: boolean }) {
  const suites = useContext(Suites);
  const s = suites?.liste.find((x) => x.id === id);
  if (!s) return null;
  const infos = [s.visite_le ? `Visite le ${jour(s.visite_le)}` : null, s.honoraires ? `honoraires ${formatFcfa(s.honoraires)}, à payer à l'expert` : null].filter(Boolean).join(" · ");
  return (
    <>
      {infos && <p className="m-0 text-[13px] leading-5 text-muted">{infos}</p>}
      {repondue && (
        <label className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {s.note ? "Ton avis" : "Donner ton avis"}
          <Rate value={s.note ?? 0} allowClear={false} onChange={(n) => suites?.noter(id, n)} />
        </label>
      )}
    </>
  );
}
