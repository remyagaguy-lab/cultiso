"use client";

import { useMemo, useState } from "react";
import { Button } from "antd";
import { BagCheckIcon, CheckCircleIcon, LayersMinimalisticIcon } from "@solar-icons/react/linear";
import { Carte } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import {
  BESOINS_CULTIPLAN_PASSERELLE,
  type OffreMarche,
  type VarianteOffre,
} from "@/lib/demo/marche-catalogue";

export interface LigneBesoinPanier {
  offre: OffreMarche;
  variante: VarianteOffre;
  quantite: number;
}

export function PasserelleCultiplanBandeau({
  offres,
  onAjouterBesoinsPanier,
  onOuvrirPanier,
}: {
  offres: readonly OffreMarche[];
  onAjouterBesoinsPanier: (lignes: LigneBesoinPanier[]) => void;
  onOuvrirPanier: () => void;
}) {
  const [dejaAjoute, setDejaAjoute] = useState(false);

  const lignesCorrespondantes = useMemo(() => {
    const res: (LigneBesoinPanier & { source: string; besoin: string; cycle: string })[] = [];
    for (const b of BESOINS_CULTIPLAN_PASSERELLE) {
      const offre = offres.find((o) => o.id === b.offreIdRecommandee);
      if (!offre) continue;
      const variante =
        offre.variantes.find((v) => v.id === b.varianteIdRecommandee) ?? offre.variantes[0];
      if (!variante) continue;
      res.push({
        offre,
        variante,
        quantite: b.quantiteRecommandee,
        source: b.sourceModule,
        besoin: b.besoinLibelle,
        cycle: b.cycleLibelle,
      });
    }
    return res;
  }, [offres]);

  if (lignesCorrespondantes.length === 0) return null;

  const totalEstime = lignesCorrespondantes.reduce(
    (sum, item) => sum + item.variante.prixFcfa * item.quantite,
    0,
  );

  function toutAjouter() {
    onAjouterBesoinsPanier(
      lignesCorrespondantes.map(({ offre, variante, quantite }) => ({
        offre,
        variante,
        quantite,
      })),
    );
    setDejaAjoute(true);
  }

  return (
    <Carte className="p-3.5 sm:p-4 border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/35 space-y-2.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-t-brand">
              <LayersMinimalisticIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Passerelle Cultiplan &amp; Cultima</span>
            </span>
            <span className="cul-pastille cul-teinte-estimation">
              {lignesCorrespondantes.length} besoins synchronisés
            </span>
            <span className="cul-pastille cul-teinte-vert font-mono-numbers">
              Total {formatFcfa(totalEstime)}
            </span>
          </div>
          <p className="text-[12.5px] text-muted m-0">
            Commandez en 1 clic les intrants, provendes et soins prévus dans vos cycles en cours ou
            préparez la pré-vente de vos lots J-15.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="primary"
            icon={<BagCheckIcon className="w-4 h-4" />}
            onClick={toutAjouter}
            className="font-semibold"
          >
            Transformer mes besoins en panier
          </Button>
          {dejaAjoute && (
            <Button onClick={onOuvrirPanier} className="font-semibold">
              Ouvrir le panier
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {lignesCorrespondantes.map((item) => (
          <div
            key={`${item.offre.id}-${item.variante.id}`}
            className="rounded-[10px] border border-border bg-surface px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
          >
            <div className="min-w-0">
              <div className="font-semibold text-foreground truncate">
                {item.source} · {item.besoin}
              </div>
              <div className="text-[11px] text-muted truncate">{item.cycle}</div>
            </div>
            <span className="font-mono-numbers font-bold text-t-brand shrink-0">
              {formatFcfa(item.variante.prixFcfa * item.quantite)}
            </span>
          </div>
        ))}
      </div>

      {dejaAjoute && (
        <div
          role="status"
          aria-live="polite"
          className="text-[12.5px] font-semibold text-t-brand inline-flex items-center gap-1.5"
        >
          <CheckCircleIcon className="w-4 h-4 shrink-0" />
          <span>
            {lignesCorrespondantes.length} lots Cultiplan / Cultima ajoutés au panier.
          </span>
        </div>
      )}
    </Carte>
  );
}
