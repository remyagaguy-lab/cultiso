"use client";

import type { ReactNode } from "react";
import { useAdmin, Vide } from "./CadreAdmin";

/** Pages réservées aux admins. La base refuse de toute façon : ceci évite seulement un écran d'erreur. */
export function Reserve({ children }: { children: ReactNode }) {
  return useAdmin().estAdmin ? children : <Vide titre="Réservé aux admins" texte="Ton accès couvre les textes et les demandes. Un admin peut le changer depuis « Équipe du site »." />;
}

export function Pagination({ page, taille, total, aller }: { page: number; taille: number; total: number; aller: (p: number) => void }) {
  if (total <= taille) return <p className="ad-aide">{total.toLocaleString("fr-FR")} au total</p>;
  return (
    <nav className="ad-pagination" aria-label="Pages de la liste">
      <button type="button" className="cs-btn cs-btn-outline" disabled={page === 0} onClick={() => aller(page - 1)}>Précédent</button>
      <span>{page * taille + 1} à {Math.min((page + 1) * taille, total)} sur {total.toLocaleString("fr-FR")}</span>
      <button type="button" className="cs-btn cs-btn-outline" disabled={(page + 1) * taille >= total} onClick={() => aller(page + 1)}>Suivant</button>
    </nav>
  );
}
