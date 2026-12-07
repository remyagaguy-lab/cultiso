"use client";

import React from "react";
import { membre } from "@/lib/demo";

const NB_TEINTES = 6;

function teinteDe(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return (h % NB_TEINTES) + 1;
}

/** Avatar d'un membre de l'équipe : initiale sur fond doux, la teinte vient de l'identifiant. Le prénom reste lisible pour les lecteurs d'écran. */
export function AvatarMembre({ membreId, taille = 28, nomVisible = false }: { membreId: string; taille?: number; nomVisible?: boolean }) {
  const m = membre(membreId);
  const prenom = m?.nom.split(" ")[0] ?? "Quelqu'un";
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span
        role="img"
        aria-label={`Responsable : ${prenom}`}
        className={`dash-avatar dash-av-${teinteDe(membreId)}`}
        style={{ width: taille, height: taille, fontSize: Math.round(taille * 0.42) }}
      >
        {prenom.charAt(0).toUpperCase()}
      </span>
      {nomVisible && <span className="text-[13px] leading-5 text-muted truncate">{prenom}</span>}
    </span>
  );
}

/** Pile d'avatars qui se chevauchent. */
export function PileAvatars({ ids, taille = 28 }: { ids: string[]; taille?: number }) {
  return (
    <span className="inline-flex items-center">
      {ids.map((id, i) => (
        <span key={id} style={{ marginLeft: i === 0 ? 0 : -taille / 4 }}>
          <AvatarMembre membreId={id} taille={taille} />
        </span>
      ))}
    </span>
  );
}
