"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CycleWorkspace } from "@/components/espaces/CycleWorkspace";
import { SiDemo } from "@/components/espaces/SiDemo";
import { CarteSanteActivite } from "@/components/espaces/accueil/Sante";
import { MembreCourant } from "@/components/espaces/accueil/SaisieMesure";
import { santeActivite } from "@/lib/demo/metriques";
import { Carte, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { activite, bilanMarge, cycle as trouverCycle, formatFcfa, type Cycle } from "@/lib/demo";

function Bilan({ c }: { c: Cycle }) {
  const b = c.bilan;
  const m = bilanMarge(c);
  if (!b) return null;
  return (
    <div className="space-y-4">
      {m && (
        <Carte className="space-y-1">
          <p className="m-0 text-[14px] leading-5 text-muted">Marge réelle de ce cycle</p>
          <p className="m-0 font-mono-numbers font-bold text-foreground text-[26px] leading-8">{formatFcfa(m.reel)}</p>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            Prévu : {formatFcfa(m.prevu)}. Écart : {formatFcfa(m.ecart)} ({m.ecartPct} %).
          </p>
          <OrigineBadge origine="calcule" detail="Survivants × poids × prix réel, moins les coûts réels saisis." />
        </Carte>
      )}
      <Carte>
        <TitreSection titre="Ce que le cycle a montré" />
        <ul className="m-0 pl-5 text-[16px] leading-6 text-foreground space-y-1">
          {b.constats.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Carte>
      <Carte>
        <TitreSection titre="À corriger au prochain cycle" />
        <ul className="m-0 pl-5 text-[16px] leading-6 text-foreground space-y-1">
          {b.a_corriger.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="m-0 mt-3 text-[14px] leading-5 text-muted">
          Ces points passent dans le cycle suivant : par exemple, « Réserver les acheteurs » est déjà une tâche de la{" "}
          <Link href="/gestion/cycles/cy-poulet-2" className="text-t-brand font-semibold">bande 2</Link>.
        </p>
      </Carte>
    </div>
  );
}

export default function PageCycle() {
  const { id } = useParams<{ id: string }>();

  return (
    <SiDemo>
      {(membre) => {
        const c = trouverCycle(id);
        if (!c) {
          return (
            <PageEspace>
              <EtatVide pourquoi="Ce cycle n'existe pas ou a été archivé." action={{ libelle: "Voir mes cycles", href: "/gestion" }} />
            </PageEspace>
          );
        }
        const act = activite(c.activite_id);
        const sante = santeActivite(c.activite_id);
        return (
          <PageEspace large>
            <CycleWorkspace
              cycle={c}
              activite={act}
              membre={membre}
              renderSante={
                sante ? (
                  <MembreCourant.Provider value={membre.id}>
                    <CarteSanteActivite carte={sante} densite="complet" />
                  </MembreCourant.Provider>
                ) : undefined
              }
              renderBilan={<Bilan c={c} />}
            />
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
