"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { useDemo } from "@/components/app/DemoContext";
import { activitesVisibles } from "@/lib/demo";
import { Feu_ } from "@/components/espaces/accueil/Sante";
import { phraseEtat, santesPour } from "@/lib/demo/metriques";

export default function PagePoint() {
  const { entrepriseCourante } = useDemo();
  const profil = entrepriseCourante.profil_feux ?? { dimensions: [], feuGlobal: "vert" as const };
  return (
    <SiDemo>
      {(membre) => {
        const sante = santesPour(activitesVisibles(membre).map((a) => a.id));
        const { dimensions, feuGlobal } = profil;
        const aSurveiller = dimensions.filter((d) => d.feu !== "vert");
        const solides = dimensions.filter((d) => d.feu === "vert");
        return (
          <PageEspace large>
            <EnTeteEcran
              signature="Accueil · Diagnostic 7 axes"
              titre="Le point avec toi"
              etat={
                dimensions.length === 0
                  ? "Pas encore de profil de départ."
                  : aSurveiller.length === 0
                  ? "Tout est solide."
                  : `${aSurveiller.length} sujet${aSurveiller.length > 1 ? "s" : ""} à surveiller sur sept.`
              }
              action={{ libelle: "En parler avec Cultisia", href: "/cultisia" }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {dimensions.length > 0 && (
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Feu global</div>
                  <div className="text-sm font-semibold text-foreground mt-1">Profil de départ</div>
                </div>
                <FeuPastille feu={feuGlobal} />
              </div>
              )}
              {dimensions.length > 0 && (
                <>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Axes solides</div>
                <div className="text-2xl font-bold text-t-brand mt-1 tabular-nums">{solides.length} / {dimensions.length}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">À surveiller</div>
                <div className="text-2xl font-bold text-t-action mt-1 tabular-nums">{aSurveiller.length}</div>
              </div>
                </>
              )}
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Activités suivies</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{sante.length}</div>
              </div>
            </div>

            <section aria-labelledby="titre-sante-point" className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="titre-sante-point" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
                  Santé de tes activités
                </h2>
                <p className="m-0 text-[14px] leading-5 text-muted">{phraseEtat(sante)}</p>
              </div>
              <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {sante.map((s) => (
                  <Carte as="li" key={s.activiteId} className="flex flex-col justify-between gap-3 h-full">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{s.nom}</h3>
                        <Feu_ feu={s.feu} />
                      </div>
                      <p className="m-0 text-[14.5px] leading-6 text-muted">{s.phrase}</p>
                    </div>
                    <Link
                      href={`/gestion/cycles/${s.cycleId}`}
                      className="cul-focus inline-flex items-center min-h-(--cible-tactile) text-[13.5px] font-semibold text-t-brand no-underline hover:underline"
                    >
                      Ouvrir le cycle →
                    </Link>
                  </Carte>
                ))}
              </ul>
            </section>

            {dimensions.length > 0 && (
            <section aria-labelledby="titre-profil-depart" className="space-y-3">
              <h2 id="titre-profil-depart" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
                Tes sept repères de faisabilité
              </h2>
              <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {dimensions.map((d) => {
                  const details = d.points.filter(
                    (p, i, tous) => p.phrase !== d.phrase && tous.findIndex((x) => x.phrase === p.phrase) === i,
                  );
                  return (
                    <Carte as="li" key={d.dimension} className="flex flex-col justify-between gap-2.5 h-full">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{d.libelle}</h3>
                          <FeuPastille feu={d.feu} />
                        </div>
                        <p className="m-0 text-[14.5px] leading-6 text-foreground">{d.phrase}</p>
                        {details.length > 0 && (
                          <ul className="m-0 pl-5 text-[13.5px] leading-5 text-muted space-y-1">
                            {details.map((p) => (
                              <li key={p.phrase}>{p.phrase}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </Carte>
                  );
                })}
              </ul>
            </section>
            )}

            <p className="m-0 flex flex-wrap items-center gap-2 text-[14px] leading-5 text-muted">
              {dimensions.length > 0 && (
                <OrigineBadge origine="calcule" detail="Fonction de faisabilité du moteur Projets, sur le profil de l'entrepreneure." />
              )}
              <span>
                {dimensions.length > 0 ? "Tu veux changer une réponse ? " : "Réponds à l'entretien pour obtenir tes sept repères. "}
                <Link href="/accueil/creation" className="text-t-brand font-semibold">{dimensions.length > 0 ? "Reprends l'entretien" : "Commencer l'entretien"}</Link>.
              </span>
            </p>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
