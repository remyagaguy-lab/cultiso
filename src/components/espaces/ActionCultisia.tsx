"use client";

import React, { useState } from "react";
import { Button } from "antd";
import { StarsIcon } from "@solar-icons/react/linear";
import { OrigineBadge } from "./Pastilles";

export interface ActionProposee {
  titre: string;
  /** Ce qui va changer, sous forme de liste lisible. */
  changements: string[];
  pourquoi: string;
  sources?: string[];
}

/**
 * Carte d'action proposée par Cultisia (DESIGN-FRONT.md §6.7).
 * Rien ne s'écrit avant la confirmation ; l'annulation reste possible quelques secondes.
 */
export function ActionCultisia({ action, onConfirmer }: { action: ActionProposee; onConfirmer?: () => void }) {
  const [etat, setEtat] = useState<"proposee" | "confirmee" | "refusee">("proposee");

  return (
    <section
      aria-label={`Action proposée par Cultisia : ${action.titre}`}
      className="bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground flex items-center gap-2">
          <StarsIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
          {action.titre}
        </h3>
        <OrigineBadge origine="proposee" />
      </div>

      <div>
        <p className="m-0 mb-1 text-[14px] leading-5 font-semibold text-muted">Ce qui va changer</p>
        <ul className="m-0 pl-5 text-[15px] leading-6 text-foreground">
          {action.changements.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <p className="m-0 text-[15px] leading-6 text-foreground">
        <span className="text-muted">Pourquoi : </span>
        {action.pourquoi}
      </p>
      {action.sources && action.sources.length > 0 && (
        <p className="m-0 text-[13px] leading-5 text-muted">Sources : {action.sources.join(", ")}</p>
      )}

      <div aria-live="polite">
        {etat === "proposee" && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="primary"
              size="large"
              onClick={() => {
                setEtat("confirmee");
                onConfirmer?.();
              }}
            >
              Confirmer
            </Button>
            <Button size="large" onClick={() => setEtat("refusee")}>
              Refuser
            </Button>
          </div>
        )}
        {etat === "confirmee" && (
          <p className="m-0 text-[15px] leading-6 text-[var(--cul-feu-vert-fg)] font-semibold">
            C&apos;est noté. <button type="button" onClick={() => setEtat("proposee")} className="cul-focus bg-transparent border-0 p-0 text-t-brand font-semibold cursor-pointer underline">Annuler</button>
          </p>
        )}
        {etat === "refusee" && (
          <p className="m-0 text-[15px] leading-6 text-muted">
            Je ne change rien. <button type="button" onClick={() => setEtat("proposee")} className="cul-focus bg-transparent border-0 p-0 text-t-brand font-semibold cursor-pointer underline">Revenir</button>
          </p>
        )}
      </div>
    </section>
  );
}
