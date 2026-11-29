"use client";

import React from "react";
import Link from "next/link";
import { PlanProvider, usePlan } from "@/components/cultiplan/plan/PlanContext";
import { liensProjetReel } from "@/lib/projets/liens";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "./Structure";

function Contenu() {
  const { plan } = usePlan();
  const groupes = liensProjetReel(plan.id, plan.exploitationId);
  return (
    <PageEspace>
      <nav aria-label="Fil d'Ariane du projet" className="text-[14px] leading-5 text-muted">
        <Link href="/projets" className="text-muted">Projets</Link> › {plan.titre}
      </nav>
      <EnTeteEcran
        signature={plan.statut === "brouillon" ? "Brouillon" : "Projet lancé"}
        titre={plan.titre}
        etat={`Version ${plan.version}. Choisis l'écran du projet que tu veux ouvrir.`}
        action={{ libelle: "Ouvrir le plan", href: `/cultiplan/plans/${plan.id}` }}
      />
      {plan.moteurObsolete && <Bandeau ton="orange">Ce plan a été calculé avec un ancien moteur : recalcule-le depuis l&apos;accueil du plan avant de t&apos;y fier.</Bandeau>}
      {groupes.map((g, i) => (
        <section key={g.titre} aria-labelledby={`titre-groupe-${i}`} className="space-y-3">
          <TitreSection titre={g.titre} id={`titre-groupe-${i}`} />
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 sm:grid-cols-2">
            {g.liens.map((l) => (
              <li key={l.href}>
                <Carte as="div" className="cul-carte-lien relative h-full !p-4">
                  <Link href={l.href} className="cul-focus block text-[16px] leading-6 font-bold text-foreground no-underline after:absolute after:inset-0 after:content-['']">
                    {l.libelle}
                  </Link>
                  <span className="block text-[14px] leading-5 text-muted mt-1">{l.aide}</span>
                </Carte>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </PageEspace>
  );
}

/** Page d'un projet qui n'est pas de la démo : relie vers les pages Cultiplan existantes, sans les modifier ni toucher à l'API. */
export function ProjetReel({ planId }: { planId: string }) {
  return (
    <PlanProvider planId={planId}>
      <Contenu />
    </PlanProvider>
  );
}
