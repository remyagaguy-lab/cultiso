"use client";

import React from "react";
import "./accueil.css";
import "@/components/espaces/dashboard/dashboard.css";

function Bloc({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`acc-squelette ${className}`} />;
}

/** Squelette de l'Accueil : mêmes volumes que le tableau de bord, pour que rien ne saute au chargement. */
export function AccueilSqueleton({ tuiles = 4 }: { tuiles?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Chargement du tableau de bord" className="space-y-6">
      <div className="space-y-2">
        <Bloc className="h-4 w-48" />
        <Bloc className="h-8 w-64" />
        <Bloc className="h-4 w-56" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="dash-carte p-5 space-y-4">
            <Bloc className="h-5 w-44" />
            <Bloc className="h-20 w-full" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="dash-carte p-4 space-y-3">
                <Bloc className="h-3.5 w-24" />
                <Bloc className="h-7 w-20" />
                <Bloc className="h-2 w-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="xl:col-span-5 dash-carte p-5 space-y-3">
          <Bloc className="h-5 w-40" />
          <Bloc className="h-14 w-full" />
          <Bloc className="h-14 w-full" />
          <Bloc className="h-14 w-full" />
        </div>
      </div>
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: tuiles }, (_, i) => (
          <div key={i} className="dash-carte p-4 space-y-4">
            <Bloc className="h-4 w-24" />
            <Bloc className="h-8 w-28" />
            <Bloc className="h-3 w-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement en cours</span>
    </div>
  );
}
