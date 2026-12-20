import React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  DeliveryIcon,
  GraphUpIcon,
  MagnifierIcon,
  ShieldCheckIcon,
  Shop2Icon,
} from "@solar-icons/react/linear";
import { Logo } from "@/components/ui/Logo";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";
import { SiRubriqueOuverte } from "@/components/ui/Rubriques";
export function MarchePrixSection() {
  return (
    <section className="w-full bg-surface px-4 sm:px-6 py-20 lg:py-28 overflow-hidden border-t border-border">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Colonne contenu : titre vendeur demandé par Remyaga */}
          <div className="w-full lg:w-[45%] flex flex-col items-start text-left z-10">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="inline-flex [[data-theme=dark]_&]:hidden">
                <Logo variant="symbol" size="sm" tone="on-light" className="w-9" />
              </span>
              <span className="hidden [[data-theme=dark]_&]:inline-flex">
                <Logo variant="symbol" size="sm" tone="on-dark" className="w-9" />
              </span>
              <span className="font-title font-bold text-t-action text-lg tracking-tight">
                Marché &amp; Marchés
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--ork-use-background-success-subtle)] text-t-success text-[11px] font-bold uppercase tracking-wider">
                En direct
              </span>
            </div>

            <h2 className="text-[clamp(30px,4vw,46px)] font-title font-bold text-foreground leading-[1.1] mb-5">
              Suivez les cours des prix,{" "}
              <span className="text-t-brand">vendez et achetez mieux</span>
            </h2>

            <p className="text-[16.5px] text-muted font-sans mb-8 leading-relaxed max-w-lg m-0">
              Consultez les relevés réels sur les marchés agricoles pour négocier au juste tarif, puis achetez vos intrants ou écoulez vos récoltes directement sur la Place du Marché Cultiso.
            </p>

            <div className="flex flex-col gap-4 mb-9 w-full">
              {[
                "Observatoire des Cours des prix par localité et spéculation",
                "Place du Marché directe (éleveurs, producteurs, intrants & HORECA)",
                "Suivi de commande sans connexion & communauté marché WhatsApp",
              ].map((pt) => (
                <div key={pt} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 text-on-primary">
                    <CheckIcon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-foreground font-bold text-[15px] leading-tight">
                    {pt}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SiRubriqueOuverte href="/place-du-marche">
                <Link
                href="/place-du-marche"
                className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline"
              >
                <Shop2Icon className="w-4.5 h-4.5" />
                <span>Explorer la Place du Marché</span>
              </Link>
              </SiRubriqueOuverte>
              <Link
                href="/cours-des-prix"
                className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
              >
                <GraphUpIcon className="w-4.5 h-4.5 text-t-brand" />
                <span>Voir les cours des prix</span>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
              <Link
                href="/marche/suivi"
                className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-t-brand no-underline hover:underline"
              >
                <DeliveryIcon className="w-4 h-4 text-t-brand" />
                <span>Suivre une commande</span>
              </Link>
              <a
                href={COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-t-brand hover:underline no-underline"
              >
                <span>Marché Agricole sur WhatsApp</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Maquette 3D inclinée restaurée & enrichie avec Cours des prix + Place du Marché */}
          <div className="w-full lg:w-[55%] relative lg:min-h-[540px] flex items-center justify-center lg:[perspective:1200px]">
            <div className="w-full max-w-[660px] transition-transform duration-700 ease-out lg:[transform:rotateY(-8deg)_rotateX(4deg)] lg:[transform-style:preserve-3d]">
              <div className="bg-surface rounded-2xl border border-border shadow-xl w-full flex flex-col overflow-hidden">
                <div className="px-5 py-3 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-title font-bold text-foreground text-sm">
                      Marché Cultiso
                    </span>
                    <span className="text-[10.5px] text-muted font-medium">
                      Cours des prix &amp; Place du Marché
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="hidden sm:flex items-center gap-1.5 bg-sunken border border-border rounded-full px-3 py-1 text-[10.5px] text-muted">
                      <MagnifierIcon className="w-3 h-3" />
                      <span>Maïs, gari, poulet, NPK...</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[10px] font-bold">
                      UEMOA + Guinée
                    </span>
                  </div>
                </div>

                {/* Bandeau Cours des prix réels */}
                <div className="px-5 py-2.5 bg-[var(--ork-ref-primary-15)] text-white flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-numbers">
                  <span className="font-semibold text-[var(--on-brand)]">
                    COURS RELEVÉS :
                  </span>
                  <span>Soja (Notsè) · 1 100 F/bol</span>
                  <span>Maïs ancien (Wahala) · 325 F/bol</span>
                  <span>Haricot (Agbonou) · 1 500 F/bol</span>
                </div>

                {/* Onglets */}
                <div className="px-5 pt-3 pb-2 flex gap-1.5 border-b border-border">
                  <span className="px-3 py-1 bg-[var(--cul-pill-active-bg)] border border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] rounded-full text-[10.5px] font-bold">
                    Place du Marché (15)
                  </span>
                  <span className="px-3 py-1 text-muted text-[10.5px] font-bold rounded-full bg-sunken">
                    Cours des prix
                  </span>
                  <span className="px-3 py-1 text-muted text-[10.5px] font-bold rounded-full bg-sunken">
                    Demandes #JeCherche
                  </span>
                </div>

                {/* Offre vedette du vrai catalogue */}
                <div className="px-5 pt-4 pb-3">
                  <div className="bg-sunken rounded-xl border border-border p-4 relative overflow-hidden">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-[var(--ork-ref-primary-25)] flex items-center justify-center font-bold text-xs text-white">
                          GK
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-[13px] flex items-center gap-1">
                            <span>Unité de gari · exemple</span>
                            <CheckCircleIcon className="w-3.5 h-3.5 text-t-brand" />
                          </div>
                          <div className="text-[10.5px] text-muted">
                            Gari blanc fin de Kpalimé · Paliers Détail / HORECA / Gros
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[10px] font-bold">
                        Vérifié
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-3 bg-surface rounded-lg p-2.5 border border-border">
                      <div>
                        <div className="text-[9.5px] text-muted mb-0.5">Détail (5 kg)</div>
                        <div className="font-bold text-foreground text-[11.5px] font-mono-numbers">
                          3 000 FCFA
                        </div>
                      </div>
                      <div>
                        <div className="text-[9.5px] text-muted mb-0.5">HORECA (25 kg)</div>
                        <div className="font-bold text-t-brand text-[11.5px] font-mono-numbers">
                          13 750 FCFA
                        </div>
                      </div>
                      <div>
                        <div className="text-[9.5px] text-muted mb-0.5">Gros (100 kg)</div>
                        <div className="font-bold text-t-success text-[11.5px] font-mono-numbers">
                          52 000 FCFA
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <SiRubriqueOuverte href="/place-du-marche">
                        <Link
                        href="/place-du-marche"
                        className="flex-1 bg-primary text-on-primary font-bold py-2 rounded-lg text-[11px] text-center no-underline"
                      >
                        Voir les offres
                      </Link>
                      </SiRubriqueOuverte>
                      <Link
                        href="/cours-des-prix"
                        className="flex-1 bg-surface border border-border text-foreground font-bold py-2 rounded-lg text-[11px] text-center no-underline"
                      >
                        Comparer aux cours
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Autres flux */}
                <div className="px-5 pb-4 space-y-2">
                  <div className="flex items-center justify-between bg-sunken border border-border rounded-xl px-3.5 py-2.5">
                    <div>
                      <div className="font-bold text-foreground text-[11.5px]">
                        Poulets de chair vifs &amp; prêts à cuire · Lomé
                      </div>
                      <div className="text-[10px] text-muted">
                        Lot poids variable · Pesée vérifiée
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-t-brand font-mono-numbers">
                      2 100 F/kg
                    </span>
                  </div>
                  <div className="bg-sunken rounded-xl border border-border px-3.5 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheckIcon className="w-4 h-4 text-t-success" />
                      <span className="text-[10.5px] font-bold text-foreground">
                        Suivi de livraison en direct &amp; devis B2B
                      </span>
                    </div>
                    <span className="text-[10.5px] font-bold text-t-success">
                      Actif
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
