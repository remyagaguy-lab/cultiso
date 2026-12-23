"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { AujourdhuiListe, InitiativeGuide } from "@/components/espaces/Aujourdhui";
import { EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { aujourdhuiPour, retardJours } from "@/lib/demo";

export default function PageAujourdhui() {
  return (
    <SiDemo>
      {(membre) => {
        const items = aujourdhuiPour(membre);
        const n = items.length;
        const nbImportants = items.filter((e) => e.tache && retardJours(e.tache) > 0).length;
        return (
          <PageEspace large>
            <EnTeteEcran
              titre="À faire aujourd'hui"
              etat={
                n === 0
                  ? "Rien de prévu pour toi aujourd'hui."
                  : `${n} point${n > 1 ? "s" : ""} à traiter ou suivre aujourd'hui${nbImportants > 0 ? `, dont ${nbImportants} en retard` : ""}.`
              }
              action={{ libelle: "Voir toutes les tâches", href: "/gestion/taches" }}
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">À suivre aujourd&apos;hui</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{n}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">En retard</div>
                <div className="text-2xl font-bold text-t-action mt-1 tabular-nums">{nbImportants}</div>
              </div>
            </div>

            {membre.role !== "ouvrier" ? (
              <div className="grid grid-cols-1 @4xl:grid-cols-[1fr_320px] gap-6 items-start">
                <div className="min-w-0">
                  <AujourdhuiListe membre={membre} />
                </div>
                <aside className="@4xl:sticky @4xl:top-4 space-y-4">
                  <InitiativeGuide />
                </aside>
              </div>
            ) : (
              <AujourdhuiListe membre={membre} />
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
