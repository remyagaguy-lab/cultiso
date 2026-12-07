"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  BagCheckIcon,
  CheckCircleIcon,
  MagnifierIcon,
  MapPointIcon,
  ShieldCheckIcon,
  StarIcon,
} from "@solar-icons/react/linear";
import { formatFcfa } from "@/lib/demo";
import {
  CATEGORIES_MARCHE,
  DEMANDES_MARCHE_DEMO,
  OFFRES_CATALOGUE_MARCHE,
  ROLES_ACTEURS_MARCHE,
  type CategorieMarcheId,
  type PaysUemoa,
} from "@/lib/demo/marche-catalogue";
import { COMMUNAUTES_WHATSAPP_DEFAUT, PAYS_UEMOA_CONFIG } from "@/lib/marche/whatsapp-kit";

const PAYS_FILTRES: { code: "TOUS" | PaysUemoa; label: string }[] = [
  { code: "TOUS", label: "Tous pays (UEMOA + Guinée)" },
  { code: "TG", label: "Togo" },
  { code: "BJ", label: "Bénin" },
  { code: "CI", label: "Côte d'Ivoire" },
  { code: "SN", label: "Sénégal" },
  { code: "GN", label: "Guinée" },
];

export function PlaceMarchePublicClient() {
  const [pays, setPays] = useState<"TOUS" | PaysUemoa>("TOUS");
  const [categorie, setCategorie] = useState<CategorieMarcheId>("toutes");
  const [recherche, setRecherche] = useState("");
  const [uniquementPreventeOuUrgent, setUniquementPreventeOuUrgent] = useState(false);

  const offresFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return OFFRES_CATALOGUE_MARCHE.filter((o) => {
      if (pays !== "TOUS" && (o.pays ?? "TG") !== pays) return false;
      if (categorie !== "toutes" && o.categorie !== categorie) return false;
      if (uniquementPreventeOuUrgent && !o.preventeJours && o.statutStock !== "stock_bas") {
        return false;
      }
      if (q) {
        const specsTxt = o.specs.map((s) => `${s.label} ${s.valeur}`).join(" ");
        const hay = `${o.titre} ${o.description} ${o.vendeur.nom} ${o.vendeur.ville} ${specsTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [pays, categorie, recherche, uniquementPreventeOuUrgent]);

  const demandesApercu = useMemo(
    () =>
      DEMANDES_MARCHE_DEMO.filter((d) => pays === "TOUS" || d.pays === pays).slice(0, 3),
    [pays],
  );

  return (
    <div className="bg-background text-foreground">
      {/* Hero localisation + recherche multi-acteurs */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-semibold">
                <ShieldCheckIcon className="w-4 h-4" />
                <span>Paiement Mobile Money séquestré · Acteurs vérifiés UEMOA &amp; Guinée</span>
              </div>
              <h1 className="font-title font-bold text-[clamp(28px,4vw,44px)] leading-[1.1] tracking-tight m-0">
                Place du Marché Agricole Cultiso
              </h1>
              <p className="text-[15.5px] text-muted leading-relaxed m-0">
                Approvisionnement direct entre éleveurs, producteurs, agro-fournisseurs,
                transformateurs, hôtels/restaurants (HORECA), transporteurs et acteurs circulaires.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/marche/suivi" className="cul-focus cul-btn-secondary cul-btn-pill no-underline">
                Suivre une commande
              </Link>
              <a
                href={COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation}
                target="_blank"
                rel="noopener noreferrer"
                className="cul-focus cul-btn-primary cul-btn-pill no-underline"
              >
                <span>Groupe Marché WhatsApp</span>
                <ArrowRightIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Barre recherche + sélecteur pays */}
          <div className="rounded-2xl border border-border bg-background p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <label className="md:col-span-4 flex items-center gap-2 bg-surface border border-border rounded-xl px-3 min-h-11">
              <MapPointIcon className="w-4 h-4 text-t-brand shrink-0" />
              <select
                aria-label="Filtrer par pays"
                value={pays}
                onChange={(e) => setPays(e.target.value as "TOUS" | PaysUemoa)}
                className="w-full bg-transparent text-[13.5px] font-medium text-foreground outline-none"
              >
                {PAYS_FILTRES.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-5 flex items-center gap-2 bg-surface border border-border rounded-xl px-3 min-h-11">
              <MagnifierIcon className="w-4 h-4 text-muted shrink-0" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Produit, substance active, race, ville (ex. poulet, gari, NPK, Lomé)..."
                className="w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted"
              />
            </label>

            <button
              type="button"
              onClick={() => setUniquementPreventeOuUrgent((v) => !v)}
              aria-pressed={uniquementPreventeOuUrgent}
              className={`md:col-span-3 min-h-11 px-3.5 rounded-xl border text-[13px] font-semibold cursor-pointer transition-colors ${
                uniquementPreventeOuUrgent
                  ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand"
                  : "bg-surface border-border text-foreground hover:bg-sunken"
              }`}
            >
              Pré-ventes J-15 &amp; Lots urgents
            </button>
          </div>

          {/* Disques catégories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES_MARCHE.map((cat) => {
              const actif = categorie === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategorie(cat.id)}
                  aria-pressed={actif}
                  className={`cul-focus shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-[12.5px] font-semibold cursor-pointer transition-colors ${
                    actif
                      ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand"
                      : "bg-surface border-border text-muted hover:text-foreground"
                  }`}
                >
                  <Image
                    src={cat.image}
                    alt=""
                    width={20}
                    height={20}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                  <span>{cat.libelle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grille des offres publiques */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-title font-bold text-[20px] m-0">
              Offres disponibles ({offresFiltrees.length})
            </h2>
            <p className="text-[13px] text-muted m-0">
              Cliquez sur une fiche pour consulter les paliers Détail / HORECA / Gros, les spécifications et le suivi qualité.
            </p>
          </div>
          <Link href="/marche/catalogue" className="text-[13px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1">
            <span>Ouvrir le panier multi-vendeurs connecté</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {offresFiltrees.map((offre) => {
            const v0 = offre.variantes[0];
            const paysNom = offre.pays ? PAYS_UEMOA_CONFIG[offre.pays].nom : "Togo";
            return (
              <article
                key={offre.id}
                className="rounded-2xl border border-border bg-surface overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="relative h-44 w-full bg-sunken">
                    <Image
                      src={offre.image}
                      alt={offre.titre}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                      {offre.preventeJours ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface/95 text-t-brand border border-border">
                          Pré-vente J-{offre.preventeJours}
                        </span>
                      ) : null}
                      {offre.statutStock === "stock_bas" ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--cul-amber-bg,#FEF3C7)] text-[var(--cul-amber-fg,#92400E)]">
                          Lot limité / Urgent
                        </span>
                      ) : null}
                      {offre.poidsVariable ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface/95 text-foreground border border-border">
                          Poids vérifié
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-muted">
                      <span>{offre.roleActeur ? ROLES_ACTEURS_MARCHE[offre.roleActeur] : offre.categorie}</span>
                      <span>
                        {offre.vendeur.ville} · {paysNom}
                      </span>
                    </div>
                    <h3 className="font-title font-bold text-[16px] text-foreground m-0 leading-snug">
                      <Link
                        href={`/marche/offre/${offre.id}`}
                        className="text-foreground no-underline hover:text-t-brand"
                      >
                        {offre.titre}
                      </Link>
                    </h3>
                    <p className="text-[12.5px] text-muted line-clamp-2 m-0">{offre.description}</p>

                    <div className="pt-1 flex items-center justify-between text-[12px]">
                      <Link
                        href={`/marche/boutique/${offre.vendeur.id}`}
                        className="font-semibold text-foreground no-underline hover:text-t-brand inline-flex items-center gap-1"
                      >
                        <span>{offre.vendeur.nom}</span>
                        {offre.vendeur.verifie && <CheckCircleIcon className="w-3.5 h-3.5 text-t-brand" />}
                      </Link>
                      <span className="inline-flex items-center gap-1 text-muted">
                        <StarIcon className="w-3.5 h-3.5 text-[var(--cul-amber-fg,#B45309)]" />
                        {offre.vendeur.note.toFixed(1)} ({offre.vendeur.nbAvis})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-border/70 bg-background/50 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-title font-bold text-[15px] text-foreground tabular-nums">
                      {v0 ? formatFcfa(v0.prixFcfa) : "Sur devis"}
                    </div>
                    <div className="text-[11px] text-muted">{v0?.libelle}</div>
                  </div>
                  <Link
                    href={`/marche/offre/${offre.id}`}
                    className="cul-focus cul-btn-secondary no-underline text-[12.5px]"
                  >
                    <BagCheckIcon className="w-4 h-4 text-t-brand" />
                    <span>Voir l&apos;offre</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Aperçu Demandes inversées #JeCherche */}
      <section className="border-t border-border bg-surface">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-title font-bold text-[20px] m-0">
                Demandes d&apos;achat actives (#JeCherche)
              </h2>
              <p className="text-[13px] text-muted m-0">
                Des hôtels, cantines et grossistes cherchent ces volumes. Répondez seul ou en groupement coopératif.
              </p>
            </div>
            <Link href="/marche/demandes" className="cul-focus cul-btn-primary cul-btn-pill no-underline">
              <span>Voir toutes les demandes &amp; répondre</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {demandesApercu.map((dem) => (
              <div key={dem.id} className="rounded-2xl border border-border bg-background p-4 space-y-2">
                <div className="flex items-center justify-between text-[11.5px] text-muted">
                  <span className="font-semibold text-t-brand">{dem.typeAcheteur}</span>
                  <span>
                    {dem.ville} ({dem.pays})
                  </span>
                </div>
                <div className="font-title font-bold text-[14.5px] text-foreground">{dem.titre}</div>
                <div className="text-[12.5px] text-muted">
                  Plafond :{" "}
                  <strong className="text-foreground">
                    {dem.budgetPlafondFcfaKg ? `${formatFcfa(dem.budgetPlafondFcfaKg)}/kg` : "À négocier"}
                  </strong>{" "}
                  · Délai : {dem.delaiSouhaite}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
