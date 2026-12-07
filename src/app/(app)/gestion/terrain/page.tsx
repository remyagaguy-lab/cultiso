"use client";

import Link from "next/link";
import { toutesLesAlertes } from "@/lib/demo/alertes";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { entrepriseActive, jourRelatif, sitePath } from "@/lib/demo";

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
        const meteo = toutesLesAlertes().find((a) => a.id === "meteo-pluie");
        const sites = Array.from(new Set(entrepriseActive().terrain.observations.map((o) => o.site_id)));
        return (
          <PageEspace large>
            <EnTeteEcran
              signature="Gestion · Météo & capteurs"
              titre="Terrain"
              etat="Les mesures de tes sites : météo, sol, bâtiments."
            />

            <div className="grid grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-4 gap-3">
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Sites relevés</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{sites.length}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mesures récentes</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{entrepriseActive().terrain.observations.length}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Sources actives</div>
                <div className="text-2xl font-bold text-t-brand mt-1 tabular-nums">{entrepriseActive().terrain.appareils.length}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Vigilance météo</div>
                <div className={`text-sm font-bold mt-1.5 ${meteo ? "text-t-action" : "text-t-brand"}`}>
                  {meteo ? "Pluie signalée" : "Aucune alerte"}
                </div>
              </div>
            </div>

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

            <Bandeau>
              Les valeurs de capteurs de la démo sont fictives. Cultiso ne montre ici que des mesures dont il connaît la source.
            </Bandeau>

            <div className="grid grid-cols-1 @4xl:grid-cols-[1.45fr_1fr] gap-6 items-start">
              <section aria-labelledby="titre-mesures" className="space-y-3 min-w-0">
                <TitreSection titre="Mesures par site" id="titre-mesures" />
                <div className="grid gap-4 grid-cols-1 @xl:grid-cols-2">
                  {sites.map((sid) => {
                    const nom = entrepriseActive().sites.find((s) => s.id === sid)?.nom ?? sid;
                    return (
                      <Carte key={sid} className="space-y-3 h-full">
                        <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{nom}</h3>
                        <ul className="m-0 p-0 list-none space-y-2.5 divide-y divide-border/60">
                          {entrepriseActive().terrain.observations
                            .filter((o) => o.site_id === sid)
                            .map((o, i) => {
                              const g = GRANDEUR[o.grandeur] ?? { libelle: o.grandeur, unite: "" };
                              return (
                                <li key={`${o.grandeur}-${i}`} className="pt-2.5 first:pt-0 flex items-baseline justify-between gap-3">
                                  <span className="min-w-0">
                                    <span className="block text-[14.5px] leading-5 font-medium text-foreground">{g.libelle}</span>
                                    <span className="mt-1 text-[12.5px] leading-5 text-muted flex flex-wrap items-center gap-2">
                                      <span>{jourRelatif(o.jour)}</span>
                                      {o.grandeur.includes("prevue") || o.jour > 0 ? (
                                        <span
                                          className="cul-pastille cul-teinte-estimation"
                                          title={`Prévision de ${o.source}.${o.note ? ` ${o.note}` : ""}`}
                                        >
                                          Prévision
                                        </span>
                                      ) : (
                                        <OrigineBadge
                                          origine="mesure"
                                          detail={`Source : ${o.source}.${o.note ? ` ${o.note}` : ""}`}
                                        />
                                      )}
                                    </span>
                                    {o.grandeur === "pluie_prevue_mm" && meteo && (
                                      <span className="mt-1 block text-[12.5px] leading-5 text-t-action font-medium">
                                        {meteo.message}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono-numbers font-bold text-foreground text-[18px] leading-7 shrink-0">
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

              <section aria-labelledby="titre-appareils" className="space-y-3 lg:sticky lg:top-4">
                <TitreSection titre="Appareils et sources" id="titre-appareils" />
                <ul className="m-0 p-0 list-none dash-carte overflow-hidden">
                  {entrepriseActive().terrain.appareils.map((a) => (
                    <li key={a.id} className="px-4 py-3 border-b border-border last:border-b-0 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="m-0 text-[15px] leading-6 font-semibold text-foreground">
                          {TYPE_APPAREIL[a.type] ?? a.type}
                        </p>
                        <p className="m-0 text-[13px] leading-5 text-muted truncate">
                          {sitePath(a.site_id).slice(-1)[0]} · source : {a.source}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sunken border border-border text-t-brand">
                        Actif
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
