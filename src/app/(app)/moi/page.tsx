"use client";

/**
 * La casquette « Moi » (Phase 2, socle commun) : l'espace personnel d'une personne,
 * hors de toute entreprise. Il n'apparaît qu'à partir de son premier module allumé.
 * Les écrans détaillés de chaque module viennent avec la Phase 3 : ici, rien n'est inventé.
 */
import React from "react";
import { useRubriques } from "@/components/ui/Rubriques";
import { AccueilMoi } from "@/components/espaces/types/Moi";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { LIBELLE_MODULE, type ModulePersonnel } from "@/domaines/entreprise/intentions";

const DESCRIPTION_MODULE: Record<ModulePersonnel, string> = {
  acheter: "Acheter pour moi et ma famille : les produits et les prix proches.",
  cuisine: "Cuisine : mes recettes et les goûts de mon foyer.",
  foyer: "Mon foyer : les personnes et les besoins du quotidien.",
  formations: "Formations : apprendre à mon rythme.",
  missions: "Travail saisonnier : les missions qui me correspondent.",
  releves_prix: "Relevés de prix : contribuer aux prix constatés sur les marchés.",
};

/** Tant que les passages ne sont pas ouverts, la page d'attente reste telle qu'elle est en ligne. */
export default function PageMoi() {
  return useRubriques()("/moi/evoluer") ? <AccueilMoi /> : <MoiEnAttente />;
}

function MoiEnAttente() {
  const { user, userDisplayName, profilPersonnel } = useAppWorkspace();
  const modules = profilPersonnel?.modules ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-t-brand m-0">Mon espace personnel</p>
        <h1 className="text-2xl md:text-3xl font-bold font-title text-foreground m-0">
          Moi{user && userDisplayName ? `, ${userDisplayName}` : ""}
        </h1>
        <p className="text-sm text-muted m-0">
          La casquette « Moi » rassemble ce qui te concerne en tant que personne, en dehors de tes entreprises. Elle ne compte dans le
          sélecteur qu&apos;à partir de son premier usage.
        </p>
      </header>

      {modules.length === 0 ? (
        <p className="text-sm text-muted m-0">
          Aucun module personnel n&apos;est allumé pour l&apos;instant. Choisis une intention dans ta configuration pour les allumer.
        </p>
      ) : (
        <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
          {modules.map((m) => (
            <li key={m} className="rounded-2xl border border-border bg-surface p-5 space-y-1">
              <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">{LIBELLE_MODULE[m]}</h2>
              <p className="m-0 text-[14px] leading-5 text-muted">{DESCRIPTION_MODULE[m]}</p>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted m-0">
        Les écrans détaillés de ces modules seront construits avec la Phase 3 (interface interne).
      </p>
    </div>
  );
}
