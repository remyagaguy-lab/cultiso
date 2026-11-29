"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button } from "antd";
import { CloseIcon } from "@solar-icons/react/linear";
import { DEMO } from "@/lib/demo";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { useDemo } from "./DemoContext";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";

const CLE = "cultiso_visite_guidee";

/** Route montrée à chaque étape de la visite (ENTREPRISE-DEMO.md §12). L'étape Cultisia ouvre le panneau. */
const ROUTE_ETAPE: Record<number, string> = {
  1: "/accueil",
  2: "/accueil/point",
  3: "/gestion/activites",
  4: "/accueil/aujourdhui",
  5: "/gestion/cycles/cy-tomate-1/budget",
  6: "/gestion/ressources",
  7: "/accueil",
  8: "/projets/pr-tilapia",
  9: "/marche/prix",
  10: "/experts",
  11: "/accueil/creation",
};

// La boutique et l'annuaire ne sont pas encore ouverts : on ne les annonce pas (« on ne montre que ce qui fonctionne »).
const TEXTE_PROPRE: Record<number, { titre: string; texte: string }> = {
  9: { titre: "Les prix du marché", texte: "Consulte les prix relevés sur les marchés. Chaque prix indique sa date et son lieu. Tu peux aussi proposer le prix que tu as obtenu." },
};

export function lancerVisite(): void {
  setLocalItem(CLE, "etape:1");
}

/** Visite guidée en 11 étapes : une carte non bloquante, pour que l'écran reste visible derrière. */
export function VisiteGuidee() {
  const router = useRouter();
  const { estDemo } = useDemo();
  const { openCultisia, closeCultisia } = useAppWorkspace();
  const valeur = useSyncExternalStore(subscribeLocalStore, () => getLocalItem(CLE), () => "fermee");

  const etapes = DEMO.visite_guidee;
  const numero = valeur === null ? 1 : valeur.startsWith("etape:") ? Number(valeur.slice(6)) : 0;
  const etape = etapes.find((e) => e.ordre === numero);

  // Première visite : la visite s'ouvre toute seule sur la démo, une seule fois.
  useEffect(() => {
    if (estDemo && valeur === null) setLocalItem(CLE, "etape:1");
  }, [estDemo, valeur]);

  const aller = (n: number) => {
    if (n > etapes.length) {
      setLocalItem(CLE, "fermee");
      closeCultisia();
      return;
    }
    setLocalItem(CLE, `etape:${n}`);
    if (n === 7) openCultisia("cultisia");
    else closeCultisia();
    router.push(ROUTE_ETAPE[n] ?? "/accueil");
  };

  useEffect(() => {
    if (!etape) return;
    const surEchap = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLocalItem(CLE, "fermee");
    };
    window.addEventListener("keydown", surEchap);
    return () => window.removeEventListener("keydown", surEchap);
  }, [etape]);

  if (!estDemo || !etape) return null;

  const contenu = TEXTE_PROPRE[etape.ordre] ?? { titre: etape.titre, texte: etape.texte };
  const derniere = etape.ordre === etapes.length;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="visite-titre"
      className="fixed z-40 left-3 right-3 bottom-[88px] md:left-auto md:right-6 md:bottom-6 md:w-[400px] bg-surface text-foreground border border-border rounded-[var(--ork-use-radius-dialog)] shadow-overlay p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-[13px] leading-4 font-semibold text-muted">Visite guidée · étape {etape.ordre} sur {etapes.length}</p>
          <h2 id="visite-titre" className="m-0 mt-1 font-title font-bold text-[18px] leading-[26px]">{contenu.titre}</h2>
        </div>
        <button
          type="button"
          onClick={() => setLocalItem(CLE, "fermee")}
          aria-label="Quitter la visite guidée"
          className="cul-focus min-w-11 min-h-11 -mr-2 -mt-2 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken"
        >
          <CloseIcon className="w-5 h-5" />
        </button>
      </div>
      <p className="m-0 text-[16px] leading-6">{contenu.texte}</p>
      <div className="flex items-center justify-between gap-2">
        <Button size="large" disabled={etape.ordre === 1} onClick={() => aller(etape.ordre - 1)}>
          Précédent
        </Button>
        <Button type="primary" size="large" onClick={() => aller(derniere ? etapes.length + 1 : etape.ordre + 1)}>
          {derniere ? "Terminer" : "Suivant"}
        </Button>
      </div>
    </section>
  );
}
