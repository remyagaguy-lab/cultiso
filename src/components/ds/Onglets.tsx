"use client";

import { useState, type ReactNode } from "react";

/** Onglets accessibles du design system (flèches gauche et droite, un seul onglet dans l'ordre de tabulation). */
export function Onglets({ label, items, defaut }: { label: string; items: Array<{ id: string; label: string; count?: number; content?: ReactNode }>; defaut?: string }) {
  const [actif, setActif] = useState(defaut ?? items[0].id);
  const courant = items.find((i) => i.id === actif);
  return (
    <div className="cs-onglets">
      <div role="tablist" aria-label={label} className="cs-onglets-liste">
        {items.map((i, k) => (
          <button
            key={i.id}
            role="tab"
            type="button"
            id={`tab-${i.id}`}
            aria-selected={i.id === actif}
            aria-controls={`pan-${i.id}`}
            tabIndex={i.id === actif ? 0 : -1}
            className="cs-onglet"
            onClick={() => setActif(i.id)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              const n = items[(k + d + items.length) % items.length];
              setActif(n.id);
              document.getElementById(`tab-${n.id}`)?.focus();
            }}
          >
            {i.label}
            {i.count != null ? <span className="cs-onglet-compte">{i.count}</span> : null}
          </button>
        ))}
      </div>
      {courant?.content != null ? (
        <div role="tabpanel" id={`pan-${courant.id}`} aria-labelledby={`tab-${courant.id}`} className="cs-onglet-panneau" tabIndex={0}>
          {courant.content}
        </div>
      ) : null}
    </div>
  );
}
