"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace, EtatVide } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { alertesPour, jourRelatif, type Membre } from "@/lib/demo";

type FiltreAlerte = "toutes" | "important" | "info";

function AlertesContenu({ membre }: { membre: Membre }) {
  const [filtre, setFiltre] = useState<FiltreAlerte>("toutes");
  const alertes = alertesPour(membre);
  const importantes = alertes.filter((a) => a.niveau === "important");
  const infos = alertes.filter((a) => a.niveau !== "important");

  const visibles =
    filtre === "important" ? importantes : filtre === "info" ? infos : alertes;

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Accueil · Centre de vigilance"
        titre="Alertes"
        etat={
          alertes.length === 0
            ? "Aucune alerte pour toi."
            : `${alertes.length} alerte${alertes.length > 1 ? "s" : ""} pour toi, les plus importantes d'abord.`
        }
        action={{ libelle: "Préférences d'alertes", href: "/compte?onglet=notifications" }}
      />

      {alertes.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total actif</div>
              <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{alertes.length}</div>
            </div>
            <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">À traiter / urgentes</div>
              <div className="text-2xl font-bold text-t-action mt-1 tabular-nums">{importantes.length}</div>
            </div>
            <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Pour information</div>
              <div className="text-2xl font-bold text-t-brand mt-1 tabular-nums">{infos.length}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer les alertes">
            {(
              [
                { id: "toutes", label: `Toutes (${alertes.length})` },
                { id: "important", label: `À traiter (${importantes.length})` },
                { id: "info", label: `Pour info (${infos.length})` },
              ] as const
            ).map((opt) => {
              const actif = filtre === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFiltre(opt.id)}
                  aria-pressed={actif}
                  className="cul-focus cul-pill-tab !min-h-(--cible-min) !px-3.5 !text-xs"
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {alertes.length === 0 ? (
        <EtatVide
          pourquoi="Aucune alerte. Cultisia te prévient dès qu'un retard, un stock bas ou un écart de budget apparaît."
          action={{ libelle: "Retour à l'accueil", href: "/accueil" }}
        />
      ) : visibles.length === 0 ? (
        <Carte className="text-center py-8">
          <p className="m-0 text-sm text-muted">Aucune alerte dans cette catégorie pour le moment.</p>
        </Carte>
      ) : (
        <ul className="m-0 p-0 list-none space-y-3">
          {visibles.map((a) => (
            <Carte as="li" key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {a.feu ? (
                  <FeuPastille
                    feu={a.feu}
                    libelle={a.feu === "vert" ? "Bon" : a.feu === "orange" ? "À surveiller" : "Urgent"}
                    className="mt-0.5 shrink-0"
                  />
                ) : (
                  <span className="cul-pastille mt-0.5 shrink-0">Information</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[15px] leading-6 text-foreground font-medium">{a.message}</p>
                  <p className="m-0 mt-1 text-[13px] leading-5 text-muted flex flex-wrap items-center gap-2">
                    <span>{jourRelatif(a.jour)}</span>
                    <OrigineBadge origine={a.source === "meteo" ? "mesure" : "calcule"} />
                  </p>
                </div>
              </div>
              <Link
                href={a.action.href}
                className={`cul-focus self-start sm:self-center shrink-0 ${
                  a.feu === "rouge" ? "cul-btn-critical" : "cul-btn-secondary"
                }`}
              >
                {a.action.libelle} →
              </Link>
            </Carte>
          ))}
        </ul>
      )}
    </PageEspace>
  );
}

export default function PageAlertes() {
  return <SiDemo>{(membre) => <AlertesContenu membre={membre} />}</SiDemo>;
}
