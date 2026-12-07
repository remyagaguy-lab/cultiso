"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { DEMO, jourRelatif, sitePath } from "@/lib/demo";

const GRANDEUR: Record<string, { libelle: string; unite: string }> = {
  pluie_24h_mm: { libelle: "Pluie des dernières 24 heures", unite: "mm" },
  pluie_prevue_mm: { libelle: "Pluie prévue", unite: "mm" },
  humidite_sol_pct: { libelle: "Humidité du sol", unite: "%" },
  temperature_c: { libelle: "Température", unite: "°C" },
  humidite_relative_pct: { libelle: "Humidité de l'air", unite: "%" },
};

const TYPE_APPAREIL: Record<string, string> = {
  service_meteo: "Service météo",
  capteur_humidite_sol: "Capteur d'humidité du sol",
  capteur_temperature: "Capteur de température",
};

export default function PageTerrain() {
  return (
    <SiDemo>
      {() => {
        const sites = Array.from(new Set(DEMO.terrain.observations.map((o) => o.site_id)));
        return (
          <PageEspace large>
            <EnTeteEcran titre="Terrain" etat="Les mesures de tes sites : météo, sol, bâtiments." />
            <Link
              href="/gestion/terrain/carte"
              className="cul-focus dash-carte p-4 no-underline flex items-center justify-between gap-3 hover:bg-sunken transition-colors"
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-foreground">Carte et fiches des parcelles</span>
                <span className="block text-[13px] text-muted">Contours, sol, climat, vigueur vue du satellite, météo et rendement selon la pluie.</span>
              </span>
              <span className="shrink-0 text-[13px] font-semibold text-t-brand">Ouvrir</span>
            </Link>

            <Bandeau>Les valeurs de capteurs de la démo sont fictives. Cultiso ne montre ici que des mesures dont il connaît la source.</Bandeau>
            <section aria-labelledby="titre-mesures" className="space-y-3">
              <TitreSection titre="Mesures par site" id="titre-mesures" />
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                {sites.map((sid) => {
                  const nom = DEMO.sites.find((s) => s.id === sid)?.nom ?? sid;
                  return (
                    <Carte key={sid} className="space-y-3">
                      <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{nom}</h3>
                      <ul className="m-0 p-0 list-none space-y-2">
                        {DEMO.terrain.observations
                          .filter((o) => o.site_id === sid)
                          .map((o, i) => {
                            const g = GRANDEUR[o.grandeur] ?? { libelle: o.grandeur, unite: "" };
                            return (
                              <li key={`${o.grandeur}-${i}`} className="flex items-baseline justify-between gap-3">
                                <span className="min-w-0">
                                  <span className="block text-[15px] leading-6 text-foreground">{g.libelle}</span>
                                  <span className="block text-[13px] leading-5 text-muted flex flex-wrap items-center gap-2">
                                    {jourRelatif(o.jour)} <OrigineBadge origine="mesure" detail={`Source : ${o.source}.${o.note ? ` ${o.note}` : ""}`} />
                                  </span>
                                </span>
                                <span className="font-mono-numbers font-bold text-foreground text-[20px] leading-7 shrink-0">
                                  {o.valeur} {g.unite}
                                </span>
                              </li>
                            );
                          })}
                      </ul>
                    </Carte>
                  );
                })}
              </div>
            </section>
            <section aria-labelledby="titre-appareils" className="space-y-3">
              <TitreSection titre="Appareils et sources" id="titre-appareils" />
              <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden">
                {DEMO.terrain.appareils.map((a) => (
                  <li key={a.id} className="px-4 py-3 border-b border-border last:border-b-0">
                    <p className="m-0 text-[16px] leading-6 font-semibold text-foreground">{TYPE_APPAREIL[a.type] ?? a.type}</p>
                    <p className="m-0 text-[13px] leading-5 text-muted">{sitePath(a.site_id).slice(-1)[0]} · source : {a.source}</p>
                  </li>
                ))}
              </ul>
            </section>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
