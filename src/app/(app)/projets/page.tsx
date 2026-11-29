"use client";

import Link from "next/link";
import { MesPlans } from "@/components/cultiplan/MesPlans";
import { useDemo } from "@/components/app/DemoContext";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { FeuPastille, feuDeControle } from "@/components/espaces/Pastilles";
import { CALCULS, DEMO, formatFcfa, type PlanDemo } from "@/lib/demo";

function feuDuPlan(p: PlanDemo) {
  const controles = [...(CALCULS.plans[p.id]?.resultats.controles ?? []), ...(p.controles_supplementaires ?? [])];
  const pire = controles.some((c) => c.niveau === "bloquant") ? "bloquant" : controles.some((c) => c.niveau === "alerte") ? "alerte" : "ok";
  const sc = CALCULS.plans[p.id]?.resultats.scenarios.pessimiste;
  if (pire === "ok" && sc?.statut === "deficitaire") return "orange" as const;
  return feuDeControle(pire);
}

export default function PageProjets() {
  const { estDemo, etatLocal } = useDemo();
  if (!estDemo) {
    return (
      <>
        <p className="m-0 mx-auto w-full max-w-4xl px-4 sm:px-8 pt-4 text-[15px] leading-6">
          <Link href="/explorer" className="cul-focus text-t-brand font-semibold">Explorer les filières</Link>
          <span className="text-muted"> avant de simuler un projet.</span>
        </p>
        <MesPlans />
      </>
    );
  }

  // Un projet lancé sur cet appareil passe dans « Lancés ».
  const lancesLocalement = new Set(etatLocal.lancements.map((l) => l.planId));
  const statutDe = (p: PlanDemo): PlanDemo["statut"] => (lancesLocalement.has(p.id) ? "lance" : p.statut);
  const par = (statut: PlanDemo["statut"]) => DEMO.plans.filter((p) => statutDe(p) === statut);
  const groupes: { titre: string; plans: PlanDemo[] }[] = [
    { titre: "Lancés", plans: par("lance") },
    { titre: "Brouillons", plans: par("brouillon") },
  ];

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Projets · Cultiplan"
        titre="Mes projets"
        etat="Un projet est une simulation : tu vois si ça rapporte et si ta caisse tient, avant d'investir."
        action={{ libelle: "Nouveau projet", href: "/cultiplan" }}
      />
      <p className="m-0 text-[15px] leading-6">
        <Link href="/explorer" className="cul-focus text-t-brand font-semibold">Explorer les filières</Link>
        <span className="text-muted"> pour comparer avant de simuler.</span>
      </p>
      {groupes.map((g) =>
        g.plans.length === 0 ? null : (
          <section key={g.titre} aria-label={g.titre} className="space-y-3">
            <h2 className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">{g.titre}</h2>
            <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2">
              {g.plans.map((p) => {
                const calc = CALCULS.plans[p.id];
                const reel = calc?.resultats.scenarios.realiste;
                const an1 = reel?.annees[0];
                return (
                  <Carte as="li" key={p.id} className="cul-carte-lien relative space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">
                        <Link href={`/projets/${p.id}`} className="cul-focus no-underline text-foreground after:absolute after:inset-0 after:content-['']">
                          {p.nom}
                        </Link>
                      </h3>
                      <FeuPastille feu={feuDuPlan(p)} />
                    </div>
                    {an1 && (
                      <p className="m-0 text-[15px] leading-6 text-foreground">
                        Résultat de l&apos;année 1 :{" "}
                        <span className="font-mono-numbers font-semibold">{formatFcfa(an1.resultat)}</span>{" "}
                        <span className="text-muted">(chiffre d&apos;affaires {formatFcfa(an1.chiffreAffaires)})</span>
                      </p>
                    )}
                    {p.variante_de && <p className="m-0 text-[13px] leading-5 text-muted">Variante « Et si ? » du plan de l&apos;élevage.</p>}
                  </Carte>
                );
              })}
            </ul>
          </section>
        ),
      )}
    </PageEspace>
  );
}
