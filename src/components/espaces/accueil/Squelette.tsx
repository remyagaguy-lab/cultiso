"use client";

import React from "react";
import "./accueil.css";

function Bloc({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`acc-squelette ${className}`} />;
}

/** Squelette de l'Accueil : mêmes volumes que le tableau de bord, pour que rien ne saute au chargement. */
export function AccueilSqueleton({ tuiles = 5 }: { tuiles?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Chargement du tableau de bord" className="space-y-6">
      <div className="space-y-2">
        <Bloc className="h-4 w-48" />
        <Bloc className="h-9 w-64" />
        <Bloc className="h-5 w-56" />
      </div>
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: tuiles }, (_, i) => (
          <div key={i} className="bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-4 space-y-4">
            <Bloc className="h-4 w-24" />
            <Bloc className="h-8 w-28" />
            <Bloc className="h-4 w-20" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-8 bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-5 space-y-4">
          <Bloc className="h-5 w-40" />
          <Bloc className="h-[220px] w-full" />
        </div>
        <div className="xl:col-span-4 bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-5 space-y-3">
          <Bloc className="h-5 w-32" />
          <Bloc className="h-12 w-full" />
          <Bloc className="h-12 w-full" />
          <Bloc className="h-12 w-full" />
        </div>
      </div>
      <span className="sr-only">Chargement en cours</span>
    </div>
  );
}
