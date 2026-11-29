"use client";

import { Button } from "antd";
import { PageEspace } from "@/components/espaces/Structure";

/** Si le tableau de bord ne peut pas s'afficher : ce qui s'est passé, ce qui reste utilisable, un bouton pour réessayer. */
export default function ErreurAccueil({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageEspace>
      <div role="alert" className="bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-6 space-y-3">
        <h1 className="m-0 font-title font-bold text-foreground text-[20px] leading-7">Le tableau de bord ne s&apos;affiche pas</h1>
        <p className="m-0 text-[16px] leading-6 text-muted">Tes données sont intactes. Tu peux réessayer, ou ouvrir directement la Gestion ou Aujourd&apos;hui depuis le menu.</p>
        <Button type="primary" size="large" onClick={reset}>
          Réessayer
        </Button>
      </div>
    </PageEspace>
  );
}
