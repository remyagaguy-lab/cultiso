"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { DEMO, LIBELLE_ROLE, activite } from "@/lib/demo";

const ACCES_FINANCES: Record<string, string> = {
  complet: "Finances complètes",
  par_activite: "Finances de ses activités",
  lecture: "Finances en lecture seule",
  aucun: "Pas d'accès aux finances",
};

export default function PageEquipe() {
  return (
    <SiDemo>
      {() => {
        const heures = (id: string) => DEMO.temps.pointages.filter((p) => p.membre_id === id).reduce((s, p) => s + p.heures, 0);
        const total = DEMO.temps.pointages.reduce((s, p) => s + p.heures, 0);
        return (
          <PageEspace large>
            <EnTeteEcran titre="Équipe et temps" etat={`${total} heures pointées sur les 7 derniers jours.`} />
            <section aria-labelledby="titre-membres" className="space-y-3">
              <TitreSection titre="Les membres" id="titre-membres" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {DEMO.membres.map((m) => {
                  const h = heures(m.id);
                  const activites = m.activites === "toutes" ? "Toutes les activités" : !Array.isArray(m.activites) ? "Sur demande, pour les dossiers qu'on lui confie" : m.activites.map((id) => activite(id)?.nom).filter(Boolean).join(", ");
                  return (
                    <Carte as="li" key={m.id} className="space-y-1.5">
                      <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{m.nom}</h3>
                      <p className="m-0 text-[14px] leading-5 text-muted">{LIBELLE_ROLE[m.role]} · {m.poste}</p>
                      <p className="m-0 text-[14px] leading-5 text-foreground">{activites}</p>
                      <p className="m-0 text-[13px] leading-5 text-muted">{ACCES_FINANCES[m.finances]}</p>
                      {h > 0 && (
                        <p className="m-0 text-[14px] leading-5 text-foreground flex flex-wrap items-center gap-2">
                          <span className="font-mono-numbers font-semibold">{h} heures</span> cette semaine <OrigineBadge origine="saisie" simple />
                        </p>
                      )}
                    </Carte>
                  );
                })}
              </ul>
            </section>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
