"use client";

import React from "react";
import {
  AddCircleIcon,
  BagCheckIcon,
  CheckCircleIcon,
  MinusIcon,
  StarsIcon,
} from "@solar-icons/react/linear";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { formatFcfa, nomSansFictif } from "@/lib/demo";
import {
  CATEGORIES_MARCHE,
  type OffreMarche,
  type VarianteOffre,
} from "@/lib/demo/marche-catalogue";
import { PAYS_UEMOA_CONFIG } from "@/lib/marche/whatsapp-kit";
import type { LignePanierLocal } from "@/lib/local/etat";

interface CarteProduitMarcheProps {
  offre: OffreMarche;
  variante: VarianteOffre | undefined;
  lignePanier: LignePanierLocal | undefined;
  estFavori: boolean;
  onChoisirVariante: (varianteId: string) => void;
  onOuvrirDetail: () => void;
  onBasculerFavori: () => void;
  onAjouterPanier: (variante: VarianteOffre) => void;
  onModifierQtePanier: (variante: VarianteOffre, quantite: number) => void;
}

/**
 * Carte produit inspirée directement du système Shop (ab08f2) :
 * visuel studio centré avec badge unique + favori, vendeur & note, titre net,
 * sélecteur de conditionnement compact et pied prix + action pilule.
 */
export function CarteProduitMarche({
  offre,
  variante,
  lignePanier,
  estFavori,
  onChoisirVariante,
  onOuvrirDetail,
  onBasculerFavori,
  onAjouterPanier,
  onModifierQtePanier,
}: CarteProduitMarcheProps) {
  const indispo = offre.statutStock === "epuise" || offre.statutStock === "a_venir";
  const categorieLibelle =
    CATEGORIES_MARCHE.find((c) => c.id === offre.categorie)?.libelle ?? offre.categorie;

  // Un seul badge prioritaire en haut à gauche pour éviter l'encombrement visuel
  const badgePrioritaire = (() => {
    if (offre.remisePct && offre.remisePct > 0) {
      return {
        label: `-${offre.remisePct} %`,
        cls: "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]",
      };
    }
    if (offre.preventeJours) {
      return {
        label: `Pré-vente J-${offre.preventeJours}`,
        cls: "bg-[var(--cul-pill-active-bg)] text-[var(--cul-pill-active-fg)] border border-[var(--cul-pill-active-border)]",
      };
    }
    if (offre.statutStock === "a_venir") {
      return {
        label: `Récolte J+${offre.disponibleDansJours ?? 7}`,
        cls: "bg-surface/95 text-t-brand border border-border",
      };
    }
    if (offre.statutStock === "epuise") {
      return {
        label: "Rupture",
        cls: "bg-[var(--cul-feu-rouge-bg)] text-[var(--cul-feu-rouge-fg)] border border-border",
      };
    }
    if (offre.statutStock === "stock_bas") {
      return {
        label: "Stock limité",
        cls: "bg-[var(--cul-amber-subtle)] text-[var(--cul-amber-fg)] border border-border",
      };
    }
    if (offre.vendeur.estMonEntreprise) {
      return {
        label: "Ma boutique",
        cls: "bg-surface/95 text-t-brand border border-border",
      };
    }
    return null;
  })();

  return (
    <article className="marche-product-card flex flex-col justify-between p-3 gap-3">
      {/* Zone haute : Visuel studio + Infos produit */}
      <div>
        <div className="relative aspect-[4/3] w-full marche-product-stage p-2 overflow-hidden group">
          <button
            type="button"
            onClick={onOuvrirDetail}
            className="cul-focus w-full h-full block p-0 border-0 bg-transparent cursor-pointer rounded-[10px] overflow-hidden"
            aria-label={`Voir la fiche de ${offre.titre}`}
          >
            <img
              src={offre.image}
              alt={offre.titre}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>

          {badgePrioritaire && (
            <span
              className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs pointer-events-none ${badgePrioritaire.cls}`}
            >
              {badgePrioritaire.label}
            </span>
          )}

          <button
            type="button"
            onClick={onBasculerFavori}
            aria-label={
              estFavori
                ? `Retirer ${offre.titre} de ma liste`
                : `Ajouter ${offre.titre} à ma liste`
            }
            className={`cul-focus absolute top-3 right-3 w-(--cible-tactile) h-(--cible-tactile) rounded-full border flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
              estFavori
                ? "bg-[var(--cul-amber-subtle)] text-[var(--cul-amber-fg)] border-[var(--cul-star-gold)]"
                : "bg-surface/95 text-muted hover:text-foreground border-border"
            }`}
          >
            <StarsIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="px-1 pt-3 space-y-2">
          {/* Ligne 1 : Rayon / Vendeur + Note */}
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="inline-flex items-center gap-1 font-medium text-t-brand truncate">
              {offre.vendeur.verifie && <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate" title={`${categorieLibelle} · ${nomSansFictif(offre.vendeur.nom)}`}>
                {nomSansFictif(offre.vendeur.nom)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
              <span className="cul-etoile-or text-[12px]" aria-hidden="true">
                ★
              </span>
              <strong className="text-foreground font-semibold">
                {offre.vendeur.note.toFixed(1)}
              </strong>
            </span>
          </div>

          {/* Ligne 2 : Titre net */}
          <button
            type="button"
            onClick={onOuvrirDetail}
            className="cul-focus text-left font-title font-bold text-[15px] leading-snug text-foreground hover:text-t-brand line-clamp-2 min-h-[2.5rem] p-0 border-0 bg-transparent cursor-pointer block w-full"
          >
            {offre.titre}
          </button>

          {/* Ligne 3 : Conditionnements en pilules compactes */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Conditionnement">
            {offre.variantes.map((v) => {
              const actif = v.id === variante?.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => onChoisirVariante(v.id)}
                  className={`cul-focus min-h-7 px-2.5 py-0.5 rounded-full text-[11.5px] border transition-colors cursor-pointer ${
                    actif
                      ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                      : "bg-sunken/70 border-transparent text-muted hover:text-foreground font-medium"
                  }`}
                >
                  {v.libelle}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pied de carte : Prix + Action pilule */}
      <div className="px-1 pt-2.5 border-t border-border/70 flex items-center justify-between gap-1.5">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-title font-bold text-[14.5px] sm:text-[15px] text-foreground font-mono-numbers tabular-nums whitespace-nowrap">
              {formatFcfa(variante?.prixFcfa ?? 0)}
            </span>
            {variante?.prixBarreFcfa && (
              <span className="text-[11.5px] text-muted line-through font-mono-numbers tabular-nums">
                {formatFcfa(variante.prixBarreFcfa)}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <OrigineBadge origine={offre.originePrix} simple />
            <span className="text-[11px] text-muted truncate">
              {offre.vendeur.ville}
              {offre.pays && offre.pays !== "TG"
                ? ` · ${PAYS_UEMOA_CONFIG[offre.pays].nom}`
                : ""}
            </span>
            {offre.poidsVariable && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sunken text-muted">
                Pesée avant paiement
              </span>
            )}
            {offre.paliersPrix && offre.paliersPrix.length > 1 && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--cul-pill-active-bg)] text-t-brand">
                Détail · HORECA · Gros
              </span>
            )}
          </div>
        </div>

        {indispo ? (
          <button
            type="button"
            onClick={onOuvrirDetail}
            className="cul-focus shrink-0 min-h-(--cible-min) px-3.5 rounded-full border border-border bg-surface hover:bg-sunken text-foreground text-[12.5px] font-semibold cursor-pointer transition-colors"
          >
            Détails
          </button>
        ) : lignePanier && variante ? (
          <div
            className="inline-flex items-center rounded-full border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] shrink-0 p-0.5"
            aria-label={`Quantité de ${offre.titre} dans le panier`}
          >
            <button
              type="button"
              onClick={() => onModifierQtePanier(variante, lignePanier.quantite - 1)}
              aria-label="Diminuer la quantité dans le panier"
              className="cul-focus w-8 h-8 flex items-center justify-center text-[var(--cul-pill-active-fg)] rounded-full hover:bg-surface/70 border-0 bg-transparent cursor-pointer"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </button>
            <span className="w-6 text-center text-[13px] font-bold text-[var(--cul-pill-active-fg)] font-mono-numbers tabular-nums">
              {lignePanier.quantite}
            </span>
            <button
              type="button"
              onClick={() => onAjouterPanier(variante)}
              aria-label="Augmenter la quantité dans le panier"
              className="cul-focus w-8 h-8 flex items-center justify-center text-[var(--cul-pill-active-fg)] rounded-full hover:bg-surface/70 border-0 bg-transparent cursor-pointer"
            >
              <AddCircleIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!variante}
            onClick={() => {
              if (variante) onAjouterPanier(variante);
            }}
            className="cul-focus shrink-0 min-h-8.5 px-2.5 sm:px-3 rounded-full border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] hover:bg-[var(--cul-brand-solid)] text-[var(--cul-pill-active-fg)] hover:text-[var(--ork-use-text-on-brand-bold)] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <BagCheckIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Ajouter</span>
          </button>
        )}
      </div>
    </article>
  );
}
