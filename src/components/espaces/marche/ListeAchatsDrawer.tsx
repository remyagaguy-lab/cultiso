"use client";

import React, { useState } from "react";
import { Button, Drawer, Empty } from "antd";
import {
  AddCircleIcon,
  CheckCircleIcon,
  CloseCircleIcon,
  CopyIcon,
  RestartIcon,
} from "@solar-icons/react/linear";
import { formatFcfa } from "@/lib/demo";
import {
  COMMANDES_SUIVI_DEMO,
  type OffreMarche,
} from "@/lib/demo/marche-catalogue";

interface Props {
  ouvert: boolean;
  favorisIds: string[];
  offres: readonly OffreMarche[];
  onFermer: () => void;
  onRetirerFavori: (offreId: string) => void;
  onAjouterAuPanier: (offre: OffreMarche) => void;
  onVoirOffre: (offre: OffreMarche) => void;
}

/**
 * Liste d'achats structurée inspirée de la capture Wishlist (dd045d) :
 * tableau lisible Produit | Prix | Disponibilité | Action, + recommandations rapides.
 */
export function ListeAchatsDrawer({
  ouvert,
  favorisIds,
  offres,
  onFermer,
  onRetirerFavori,
  onAjouterAuPanier,
  onVoirOffre,
}: Props) {
  const [lienCopie, setLienCopie] = useState(false);

  const offresFavorites = offres.filter((o) => favorisIds.includes(o.id));
  const enStock = offresFavorites.filter(
    (o) => o.statutStock === "en_stock" || o.statutStock === "stock_bas",
  );
  const indisponibles = offresFavorites.filter(
    (o) => o.statutStock === "epuise" || o.statutStock === "a_venir",
  );

  async function copierLienPartageable() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/marche/catalogue?liste=${encodeURIComponent(favorisIds.join(","))}`;
    try {
      await navigator.clipboard.writeText(url);
      setLienCopie(true);
      setTimeout(() => setLienCopie(false), 2500);
    } catch {
      setLienCopie(false);
    }
  }

  const achatsPrecedents = COMMANDES_SUIVI_DEMO.flatMap((c) => c.articles)
    .map((a) => offres.find((o) => o.id === a.offreId))
    .filter((o): o is OffreMarche => Boolean(o))
    .filter((o, idx, arr) => arr.findIndex((x) => x.id === o.id) === idx);

  const totalListe = enStock.reduce(
    (s, o) => s + (o.variantes[0]?.prixFcfa ?? 0),
    0,
  );

  return (
    <Drawer
      title="Ma liste d'achats & Favoris"
      open={ouvert}
      onClose={onFermer}
      size={680}
      destroyOnHidden
    >
      <div className="space-y-6 pb-2">
        {/* Raccourci réapprovisionnement habituel */}
        {achatsPrecedents.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-muted">
              <RestartIcon className="w-4 h-4 text-t-brand" />
              <span>Recommander vos lots habituels</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {achatsPrecedents.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onAjouterAuPanier(o)}
                  className="cul-focus min-h-(--cible-min) px-3 py-1 rounded-full border border-border bg-surface hover:bg-sunken text-[12.5px] font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <AddCircleIcon className="w-3.5 h-3.5 text-t-brand shrink-0" />
                  <span>{o.titre}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tableau Wishlist (capture dd045d) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-foreground">
              Articles enregistrés ({offresFavorites.length})
            </span>
            {enStock.length > 0 && (
              <span className="text-[12.5px] font-bold text-t-brand font-mono-numbers">
                Total disponible : {formatFcfa(totalListe)}
              </span>
            )}
          </div>

          {offresFavorites.length === 0 ? (
            <Empty
              description="Aucun produit enregistré dans votre liste d'achats."
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          ) : (
            <div className="border border-border rounded-[14px] overflow-hidden bg-surface">
              <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-4 py-2.5 marche-table-head text-[11.5px] font-bold uppercase tracking-wider">
                <div className="col-span-6">Produit</div>
                <div className="col-span-2 text-right">Prix</div>
                <div className="col-span-2 text-center">Statut</div>
                <div className="col-span-2 text-right">Action</div>
              </div>

              <div className="divide-y divide-border">
                {enStock.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="sm:col-span-6 flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onRetirerFavori(o.id)}
                        aria-label={`Retirer ${o.titre}`}
                        className="cul-focus p-1 text-muted hover:text-foreground bg-transparent border-0 cursor-pointer shrink-0"
                      >
                        <CloseCircleIcon className="w-4 h-4" />
                      </button>
                      <div className="w-12 h-12 p-1 rounded-[10px] marche-product-stage shrink-0 overflow-hidden">
                        <img
                          src={o.image}
                          alt={o.titre}
                          className="w-full h-full object-cover rounded-[7px]"
                        />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            onVoirOffre(o);
                            onFermer();
                          }}
                          className="cul-focus text-left text-[13.5px] font-bold text-foreground hover:text-t-brand truncate block w-full bg-transparent border-0 p-0 cursor-pointer"
                        >
                          {o.titre}
                        </button>
                        <div className="text-[11.5px] text-muted">{o.variantes[0]?.libelle}</div>
                      </div>
                    </div>

                    <div className="sm:col-span-2 text-right text-[13px] font-bold font-mono-numbers text-foreground">
                      {formatFcfa(o.variantes[0]?.prixFcfa ?? 0)}
                    </div>

                    <div className="sm:col-span-2 flex sm:justify-center">
                      <span className="cul-pastille cul-teinte-vert">En stock</span>
                    </div>

                    <div className="sm:col-span-2 flex justify-end">
                      <Button type="primary" size="small" onClick={() => onAjouterAuPanier(o)}>
                        + Panier
                      </Button>
                    </div>
                  </div>
                ))}

                {indisponibles.map((o) => {
                  const sub = o.substitutionId
                    ? offres.find((x) => x.id === o.substitutionId)
                    : undefined;
                  return (
                    <div key={o.id} className="p-3 sm:px-4 space-y-2 bg-sunken/30">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                        <div className="sm:col-span-6 flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onRetirerFavori(o.id)}
                            aria-label={`Retirer ${o.titre}`}
                            className="cul-focus p-1 text-muted hover:text-foreground bg-transparent border-0 cursor-pointer shrink-0"
                          >
                            <CloseCircleIcon className="w-4 h-4" />
                          </button>
                          <img
                            src={o.image}
                            alt={o.titre}
                            className="w-12 h-12 rounded-[10px] object-cover opacity-75 shrink-0 border border-border"
                          />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-foreground truncate">
                              {o.titre}
                            </div>
                            <div className="text-[11.5px] text-muted">{o.variantes[0]?.libelle}</div>
                          </div>
                        </div>

                        <div className="sm:col-span-2 text-right text-[13px] font-medium font-mono-numbers text-muted">
                          {formatFcfa(o.variantes[0]?.prixFcfa ?? 0)}
                        </div>

                        <div className="sm:col-span-4 flex items-center justify-end gap-2">
                          <span className="cul-pastille cul-teinte-orange">
                            {o.statutStock === "a_venir"
                              ? `J+${o.disponibleDansJours ?? 7}`
                              : "Rupture"}
                          </span>
                        </div>
                      </div>

                      {sub && (
                        <div className="pl-7 flex items-center justify-between gap-2 text-[12px]">
                          <span className="text-t-brand font-medium truncate">
                            Substitut proposé : {sub.titre} ({formatFcfa(sub.variantes[0]?.prixFcfa ?? 0)})
                          </span>
                          <Button size="small" onClick={() => onAjouterAuPanier(sub)}>
                            Remplacer
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {enStock.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              onClick={copierLienPartageable}
              icon={
                lienCopie ? (
                  <CheckCircleIcon className="w-4 h-4 text-t-brand" />
                ) : (
                  <CopyIcon className="w-4 h-4" />
                )
              }
              className="min-h-(--cible-tactile)"
            >
              {lienCopie ? "Lien copié !" : "Partager la liste (gérant → propriétaire)"}
            </Button>
            <Button
              type="primary"
              onClick={() => {
                enStock.forEach((o) => onAjouterAuPanier(o));
                onFermer();
              }}
              className="min-h-(--cible-tactile) font-semibold"
            >
              Tout ajouter au panier ({enStock.length} article{enStock.length > 1 ? "s" : ""})
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  );
}
