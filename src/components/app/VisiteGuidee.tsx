"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button } from "antd";
import { CloseIcon } from "@solar-icons/react/linear";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";

const CLE = "cultiso_visite_espace";

/** La visite d'un espace neuf : où l'on est, et les premières choses à faire. */
export const ETAPES_VISITE = [
  {
    titre: "Bienvenue dans ton espace",
    texte: "Il est vide pour le moment : rien n'y est inventé. Chaque écran se remplit avec ce que tu saisis, et te dit quoi faire tant qu'il n'a rien à montrer.",
    route: "/accueil",
  },
  {
    titre: "Simule ton projet",
    texte: "Tu as une idée ? Décris-la pas à pas : budget, ventes, financement et résultats. Une simulation gratuite par compte, que tu peux reprendre et faire varier.",
    route: "/cultiplan",
  },
  {
    titre: "Crée ton entreprise",
    texte: "Tu produis déjà ? Crée ton entreprise et ses activités : tes tâches, tes dépenses et tes recettes y seront suivies.",
    route: "/accueil/creation",
  },
  {
    titre: "Regarde les prix",
    texte: "Consulte les prix relevés sur les marchés. Chaque prix indique sa date et son lieu.",
    route: "/marche/prix",
  },
] as const;

export function lancerVisite(): void {
  setLocalItem(CLE, "etape:1");
}

/** Visite guidée : une carte non bloquante, pour que l'écran reste visible derrière. */
export function VisiteGuidee() {
  const router = useRouter();
  const { user, workspaces, loadingData } = useAppWorkspace();
  const valeur = useSyncExternalStore(subscribeLocalStore, () => getLocalItem(CLE), () => "fermee");

  const numero = valeur?.startsWith("etape:") ? Number(valeur.slice(6)) : 0;
  const etape = ETAPES_VISITE[numero - 1];

  // Un compte neuf (aucune entreprise) voit la visite s'ouvrir, une seule fois.
  const neuf = Boolean(user) && !loadingData && workspaces.length === 0;
  useEffect(() => {
    if (neuf && valeur === null) setLocalItem(CLE, "etape:1");
  }, [neuf, valeur]);

  const fermer = () => setLocalItem(CLE, "fermee");
  const aller = (n: number) => {
    if (n > ETAPES_VISITE.length) return fermer();
    setLocalItem(CLE, `etape:${n}`);
    router.push(ETAPES_VISITE[n - 1].route);
  };

  useEffect(() => {
    if (!etape) return;
    const surEchap = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLocalItem(CLE, "fermee");
    };
    window.addEventListener("keydown", surEchap);
    return () => window.removeEventListener("keydown", surEchap);
  }, [etape]);

  if (!etape) return null;
  const derniere = numero === ETAPES_VISITE.length;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="visite-titre"
      className="fixed z-40 left-3 right-3 bottom-[88px] md:left-auto md:right-6 md:bottom-6 md:w-[400px] bg-surface text-foreground border border-border rounded-[var(--ork-use-radius-dialog)] shadow-overlay p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-[13px] leading-4 font-semibold text-muted">Visite guidée · étape {numero} sur {ETAPES_VISITE.length}</p>
          <h2 id="visite-titre" className="m-0 mt-1 font-title font-bold text-[18px] leading-[26px]">{etape.titre}</h2>
        </div>
        <button
          type="button"
          onClick={fermer}
          aria-label="Quitter la visite guidée"
          className="cul-focus min-w-11 min-h-11 -mr-2 -mt-2 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken"
        >
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>
      <p className="m-0 text-[16px] leading-6">{etape.texte}</p>
      <div className="flex items-center justify-between gap-2">
        <Button size="large" disabled={numero === 1} onClick={() => aller(numero - 1)}>
          Précédent
        </Button>
        <Button type="primary" size="large" onClick={() => aller(numero + 1)}>
          {derniere ? "Terminer" : "Suivant"}
        </Button>
      </div>
    </section>
  );
}
