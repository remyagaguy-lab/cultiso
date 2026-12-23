"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Input, Segmented } from "antd";
import {
  ArrowRightIcon,
  BagCheckIcon,
  BoxIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  ClockCircleIcon,
  MagnifierIcon,
  MapPointIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa, cyclesActuels, nomSansFictif, type Membre } from "@/lib/demo";
import {
  COMMANDES_SUIVI_DEMO,
  type CommandeSuivi,
  type StatutSuiviCommande,
} from "@/lib/demo/marche-catalogue";
import {
  avancerStatutCommandeLocale,
  enregistrerReceptionCommandeLocal,
  injecterReceptionDansGestionLocal,
  marketplaceEffective,
  type CommandeAcheteurLocale,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import { PanneauReceptionCommande } from "./PanneauReceptionCommande";
import "./marche.css";

const ORDRE_STATUTS: readonly StatutSuiviCommande[] = [
  "passee",
  "confirmee",
  "en_preparation",
  "en_livraison",
  "livree",
];

const INFO_STATUT: Record<
  StatutSuiviCommande,
  { libelle: string; teinte: string; etapeIndex: number; progression: number }
> = {
  passee: { libelle: "Passée", teinte: "cul-teinte-estimation", etapeIndex: 0, progression: 12 },
  confirmee: { libelle: "Confirmée", teinte: "cul-teinte-reference", etapeIndex: 1, progression: 28 },
  en_preparation: {
    libelle: "En préparation",
    teinte: "cul-teinte-proposee",
    etapeIndex: 2,
    progression: 48,
  },
  en_livraison: {
    libelle: "En livraison",
    teinte: "cul-teinte-orange",
    etapeIndex: 3,
    progression: 76,
  },
  livree: { libelle: "Livrée", teinte: "cul-teinte-vert", etapeIndex: 4, progression: 100 },
};

const ETAPES_VISUELLES = [
  { key: "passee", titre: "Passée", icone: BagCheckIcon },
  { key: "confirmee", titre: "Confirmée", icone: ClipboardCheckIcon },
  { key: "en_preparation", titre: "Préparation", icone: BoxIcon },
  { key: "en_livraison", titre: "En transit", icone: WheelIcon },
  { key: "livree", titre: "Livrée", icone: CheckCircleIcon },
] as const;

function pointSurCourbe(t: number): { x: number; y: number } {
  const u = 1 - t;
  const x = u * u * 64 + 2 * u * t * 220 + t * t * 416;
  const y = u * u * 172 + 2 * u * t * 40 + t * t * 86;
  return { x, y };
}

/**
 * Frise visuelle horizontale inspirée de la capture Track Your Order (a9eb07) :
 * icônes par étape, barre de progression continue et statut clair.
 */
function StepperSuiviVisuel({ statut }: { statut: StatutSuiviCommande }) {
  const etapeCourante = INFO_STATUT[statut].etapeIndex;
  const pctLigne = Math.round((etapeCourante / (ETAPES_VISUELLES.length - 1)) * 100);

  return (
    <div className="relative pt-1 pb-2" aria-label="Progression de la commande">
      {/* Ligne de fond et de progression (visible sm+) */}
      <div className="hidden sm:block absolute top-[44px] left-[10%] right-[10%] h-0.5 bg-border pointer-events-none">
        <div
          className="h-full bg-[var(--cul-brand-solid)] transition-all duration-300"
          style={{ width: `${pctLigne}%` }}
        />
      </div>

      <ol className="m-0 p-0 list-none grid grid-cols-5 gap-1.5 relative z-10">
        {ETAPES_VISUELLES.map((etape, idx) => {
          const Icone = etape.icone;
          const atteint = idx <= etapeCourante;
          const courant = idx === etapeCourante;
          return (
            <li key={etape.key} className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <Icone
                className={`w-4.5 h-4.5 transition-colors ${
                  atteint ? "text-t-brand" : "text-muted/60"
                }`}
                aria-hidden="true"
              />
              <span
                className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-bold transition-colors ${
                  atteint
                    ? "bg-[var(--cul-brand-solid)] border-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]"
                    : "bg-surface border-border text-muted"
                }`}
              >
                {atteint ? "✓" : idx + 1}
              </span>
              <span
                className={`text-[11px] sm:text-[12px] leading-tight truncate max-w-full ${
                  courant
                    ? "font-bold text-t-brand"
                    : atteint
                      ? "font-semibold text-foreground"
                      : "text-muted"
                }`}
              >
                {etape.titre}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function CarteTrajetLive({ commande }: { commande: CommandeSuivi }) {
  const pct = Math.max(8, Math.min(100, commande.suivi.progressionPct));
  const pos = pointSurCourbe(pct / 100);
  const livree = commande.statut === "livree";

  return (
    <div className="dash-carte overflow-hidden p-0">
      <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-sunken/35">
        <div className="flex items-center gap-2">
          <MapPointIcon className="w-4.5 h-4.5 text-t-brand" />
          <span className="font-title font-bold text-[14px] text-foreground">
            Suivi du trajet en direct
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted font-mono-numbers tabular-nums">
            {commande.suivi.distanceKm} km
          </span>
          <span className={`cul-pastille ${livree ? "cul-teinte-vert" : "cul-teinte-orange"}`}>
            {livree
              ? "Arrivée confirmée"
              : `Arrivée estimée : ${commande.suivi.etaMinutes} min`}
          </span>
        </div>
      </div>

      {/* Carte vectorielle */}
      <div className="relative bg-sunken/65 border-b border-border">
        <svg
          viewBox="0 0 480 210"
          className="w-full h-[195px] sm:h-[220px] block"
          role="img"
          aria-label={`Trajet de livraison entre ${commande.suivi.depart} et ${commande.suivi.destination}`}
        >
          <g stroke="currentColor" className="text-border" strokeWidth="1" opacity="0.55">
            <line x1="0" y1="55" x2="480" y2="55" />
            <line x1="0" y1="115" x2="480" y2="115" />
            <line x1="0" y1="175" x2="480" y2="175" />
            <line x1="95" y1="0" x2="95" y2="210" />
            <line x1="210" y1="0" x2="210" y2="210" />
            <line x1="340" y1="0" x2="340" y2="210" />
          </g>

          <path
            d="M 20 192 Q 160 155 300 180 T 465 135"
            fill="none"
            stroke="currentColor"
            className="text-border-strong"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.35"
          />

          <path
            d="M 64 166 Q 220 36 416 82"
            fill="none"
            stroke="currentColor"
            className="text-border-strong"
            strokeWidth="5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity="0.65"
          />

          <path
            d={`M 64 166 Q ${(64 + pos.x) / 2} ${Math.min(pos.y, 166) - 24} ${pos.x} ${pos.y}`}
            fill="none"
            stroke="var(--ork-use-text-brand)"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <circle
            cx="64"
            cy="166"
            r="8"
            fill="var(--ork-use-surface-raised)"
            stroke="var(--ork-use-text-brand)"
            strokeWidth="3"
          />
          <text
            x="64"
            y="192"
            textAnchor="middle"
            className="fill-current text-foreground text-[10.5px] font-semibold"
          >
            {commande.suivi.depart.split("·")[0].trim()}
          </text>

          <circle
            cx="416"
            cy="82"
            r="9"
            fill={livree ? "var(--ork-use-text-brand)" : "var(--cul-amber-solid)"}
            stroke="var(--ork-use-surface-raised)"
            strokeWidth="2.5"
          />
          <text
            x="416"
            y="56"
            textAnchor="end"
            className="fill-current text-foreground text-[10.5px] font-bold"
          >
            {commande.suivi.destination.split("·")[0].trim()}
          </text>

          <g transform={`translate(${pos.x}, ${pos.y})`}>
            {!livree && (
              <circle r="16" fill="var(--ork-use-text-brand)" opacity="0.2" />
            )}
            <circle
              r="10"
              fill="var(--ork-use-text-brand)"
              stroke="var(--ork-use-surface-raised)"
              strokeWidth="2.5"
            />
            <circle r="3.5" fill="white" />
          </g>
        </svg>
      </div>

      {/* Bandeau position actuelle sous la carte (sans masquer les nœuds du trajet) */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface text-[12px]">
        <span className="font-semibold text-foreground truncate">
          Position : {commande.suivi.dernierePosition}
        </span>
        <span className="text-muted shrink-0">{commande.suivi.horodatagePosition}</span>
      </div>

      {/* Infos transporteur & progression */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
        <div className="flex items-start gap-2">
          <WheelIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
          <div>
            <div className="text-muted">Transporteur &amp; véhicule</div>
            <div className="font-semibold text-foreground">{commande.suivi.livreur}</div>
            <div className="text-muted">{commande.suivi.vehicule}</div>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPointIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
          <div>
            <div className="text-muted">Itinéraire</div>
            <div className="font-semibold text-foreground">{commande.suivi.depart}</div>
            <div className="text-muted">→ {commande.suivi.destination}</div>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <ClockCircleIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="text-muted">Avancement</div>
            <div className="font-bold text-t-brand font-mono-numbers">{pct} % du trajet</div>
            <div className="cul-barre mt-1.5 w-full">
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function convertirCommandeLocale(
  c: CommandeAcheteurLocale,
  affectation?: { vehicule: string; livreur: string },
): CommandeSuivi {
  const info = INFO_STATUT[c.statut];
  return {
    id: c.id,
    reference: c.reference,
    sens: c.sens,
    contrepartie: c.contrepartie,
    modePaiement: c.modePaiement,
    dateLabel: c.dateLabel,
    statut: c.statut,
    articles: c.articles,
    sousTotalFcfa: c.sousTotalFcfa,
    fraisLivraisonFcfa: c.fraisLivraisonFcfa,
    remiseFcfa: c.remiseFcfa,
    totalFcfa: c.totalFcfa,
    suivi: {
      depart: "Producteur · Plateaux / Kloto",
      destination: c.destination,
      distanceKm: 36,
      etaMinutes: c.statut === "livree" ? 0 : Math.max(8, Math.round((100 - info.progression) * 0.6)),
      progressionPct: info.progression,
      vehicule: affectation?.vehicule ?? c.vehicule ?? "Camionnette plateau bâchée",
      livreur: affectation?.livreur ?? c.livreur ?? "Transporteur Cultiso",
      dernierePosition:
        c.statut === "livree"
          ? `Livré et validé à ${c.destination}`
          : c.statut === "en_livraison"
            ? "En transit sur l'axe principal"
            : "En cours de préparation chez l'expéditeur",
      horodatagePosition: "Mis à jour à l'instant",
    },
  };
}

function SuiviContenu({ membre }: { membre: Membre }) {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const cycles = useMemo(() => cyclesActuels(), []);

  const [filtreStatut, setFiltreStatut] = useState<"toutes" | StatutSuiviCommande>("toutes");
  const [filtreSens, setFiltreSens] = useState<"tous" | "achat" | "vente">("tous");
  const [recherche, setRecherche] = useState("");
  const [selectionId, setSelectionId] = useState<string | null>(null);

  const mLocale = marketplaceEffective(etatLocal);

  const toutesCommandes = useMemo<CommandeSuivi[]>(() => {
    const locales = mLocale.commandesAcheteur.map((c) =>
      convertirCommandeLocale(c, mLocale.affectationsLivraison[c.id]),
    );

    const demoMaj = COMMANDES_SUIVI_DEMO.map((c) => {
      const statutEff = mLocale.statutsCommandes[c.id] ?? c.statut;
      const affectation = mLocale.affectationsLivraison[c.id];
      const info = INFO_STATUT[statutEff];
      return {
        ...c,
        statut: statutEff,
        suivi: {
          ...c.suivi,
          vehicule: affectation?.vehicule ?? c.suivi.vehicule,
          livreur: affectation?.livreur ?? c.suivi.livreur,
          progressionPct: statutEff === c.statut ? c.suivi.progressionPct : info.progression,
          etaMinutes:
            statutEff === "livree"
              ? 0
              : statutEff === c.statut
                ? c.suivi.etaMinutes
                : Math.max(8, Math.round((100 - info.progression) * 0.55)),
          dernierePosition:
            statutEff === "livree"
              ? `Réceptionné et signé · ${c.suivi.destination}`
              : c.suivi.dernierePosition,
        },
      };
    });

    return [...locales, ...demoMaj];
  }, [mLocale.affectationsLivraison, mLocale.commandesAcheteur, mLocale.statutsCommandes]);

  const commandesFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return toutesCommandes.filter((c) => {
      if (filtreSens !== "tous" && c.sens !== filtreSens) return false;
      if (filtreStatut !== "toutes" && c.statut !== filtreStatut) return false;
      if (q) {
        const hay = `${c.reference} ${c.contrepartie} ${c.articles.map((a) => a.titre).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filtreSens, filtreStatut, recherche, toutesCommandes]);

  const active = useMemo(() => {
    if (selectionId) {
      const found = commandesFiltrees.find((c) => c.id === selectionId);
      if (found) return found;
    }
    return commandesFiltrees[0] ?? toutesCommandes[0] ?? null;
  }, [commandesFiltrees, selectionId, toutesCommandes]);

  function passerEtapeSuivante(cmd: CommandeSuivi) {
    const idx = ORDRE_STATUTS.indexOf(cmd.statut);
    if (idx < 0 || idx >= ORDRE_STATUTS.length - 1) return;
    const suivant = ORDRE_STATUTS[idx + 1];
    modifier((e) => avancerStatutCommandeLocale(e, cmd.id, suivant));
  }

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Logistique & Traçabilité · Marché Cultiso"
        titre="Suivi des commandes & livraisons"
        etat="Suivez chaque achat et vente de la validation jusqu'à la réception sur site."
        action={{ libelle: "Commander sur Place de marché", href: "/marche/catalogue" }}
      />

      {/* Barre de filtrage unifiée DS v3 */}
      <Carte className="p-3 sm:p-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer par statut">
            {(
              [
                { id: "toutes", label: `Toutes (${toutesCommandes.length})` },
                { id: "passee", label: "Passées" },
                { id: "confirmee", label: "Confirmées" },
                { id: "en_preparation", label: "Préparation" },
                { id: "en_livraison", label: "En transit" },
                { id: "livree", label: "Livrées" },
              ] as const
            ).map((tab) => {
              const courant = filtreStatut === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={courant}
                  onClick={() => setFiltreStatut(tab.id)}
                  className="cul-focus cul-pill-tab !min-h-(--cible-min) !px-3.5 !text-[12.5px]"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Segmented
              value={filtreSens}
              onChange={(v) => setFiltreSens(v as "tous" | "achat" | "vente")}
              options={[
                { label: "Tout", value: "tous" },
                { label: "Achats", value: "achat" },
                { label: "Ventes", value: "vente" },
              ]}
            />
            <Input
              allowClear
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Référence, client, lot…"
              prefix={<MagnifierIcon className="w-4 h-4 text-muted" />}
              className="w-full sm:w-[215px]"
            />
          </div>
        </div>
      </Carte>

      {commandesFiltrees.length === 0 ? (
        <EtatVide
          pourquoi="Aucune commande pour ce filtre. Passez une commande depuis la Place de marché ou élargissez vos critères."
          action={{ libelle: "Ouvrir Place de marché", href: "/marche/catalogue" }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Liste des commandes (cartes structurées style 3e4f30 My Orders) */}
          <div className="lg:col-span-5 space-y-3">
            {commandesFiltrees.map((c) => {
              const info = INFO_STATUT[c.statut];
              const estActive = active?.id === c.id;
              const premierArticle = c.articles[0];

              return (
                <button
                  key={c.id}
                  type="button"
                  aria-current={estActive ? "true" : undefined}
                  onClick={() => setSelectionId(c.id)}
                  className={`cul-focus w-full text-left rounded-[16px] border overflow-hidden transition-all cursor-pointer p-0 ${
                    estActive
                      ? "border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/45 shadow-xs"
                      : "border-border bg-surface hover:bg-sunken/40"
                  }`}
                >
                  {/* Mini-bandeau d'en-tête structuré */}
                  <div
                    className={`px-3.5 py-2 border-b border-border/70 flex items-center justify-between gap-2 text-[12px] ${
                      estActive ? "bg-[var(--cul-pill-active-bg)]" : "bg-sunken/50"
                    }`}
                  >
                    <span className="font-mono-numbers font-bold text-t-brand">{c.reference}</span>
                    <span className="text-muted truncate">{c.dateLabel}</span>
                    <span className="font-bold text-foreground font-mono-numbers tabular-nums">
                      {formatFcfa(c.totalFcfa)}
                    </span>
                  </div>

                  {/* Corps carte */}
                  <div className="p-3.5 flex items-center gap-3">
                    {premierArticle && (
                      <div className="w-13 h-13 p-1 rounded-[10px] marche-product-stage shrink-0 overflow-hidden">
                        <img
                          src={premierArticle.image}
                          alt={premierArticle.titre}
                          className="w-full h-full object-cover rounded-[7px]"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-foreground truncate">
                          {nomSansFictif(c.contrepartie)}
                        </span>
                        <span className={`cul-pastille shrink-0 ${info.teinte}`}>
                          {info.libelle}
                        </span>
                      </div>
                      <div className="text-[12px] text-muted truncate">
                        {c.articles.map((a) => `${a.quantite}× ${a.titre}`).join(", ")}
                      </div>
                      <div className="text-[11.5px] font-medium text-t-brand">
                        {c.sens === "achat" ? "Achat entrant" : "Vente boutique"} · {c.suivi.distanceKm} km
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Panneau détaillé style a9eb07 + d5fd51 */}
          {active && (
            <div className="lg:col-span-7 space-y-4">
              <Carte className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-numbers text-[13px] font-bold text-t-brand">
                        {active.reference}
                      </span>
                      <span className={`cul-pastille ${INFO_STATUT[active.statut].teinte}`}>
                        {INFO_STATUT[active.statut].libelle}
                      </span>
                      <span className="text-[12px] text-muted">· {active.dateLabel}</span>
                    </div>
                    <h2 className="font-title font-bold text-[19px] text-foreground m-0 mt-1">
                      {nomSansFictif(active.contrepartie)}
                    </h2>
                  </div>

                  {active.statut !== "livree" ? (
                    <Button
                      type="primary"
                      onClick={() => passerEtapeSuivante(active)}
                      icon={<ArrowRightIcon className="w-4 h-4" />}
                      iconPlacement="end"
                      className="font-semibold"
                    >
                      Avancer le statut
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-t-brand">
                      <CheckCircleIcon className="w-4.5 h-4.5" />
                      Réception confirmée
                    </span>
                  )}
                </div>

                {/* Bandeau 4 colonnes signature d5fd51 / 3e4f30 */}
                <div className="marche-bandeau-recap rounded-[14px] px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
                  <div className="min-w-0">
                    <div className="opacity-80">Référence</div>
                    <div className="font-bold font-mono-numbers truncate">{active.reference}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="opacity-80">Canal</div>
                    <div className="font-bold truncate">
                      {active.sens === "achat" ? "Achat entrant" : "Vente boutique"}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="opacity-80">Règlement</div>
                    <div className="font-bold truncate">{active.modePaiement}</div>
                  </div>
                  <div className="min-w-0 sm:text-right">
                    <div className="opacity-80">Montant total</div>
                    <div className="font-bold font-mono-numbers">{formatFcfa(active.totalFcfa)}</div>
                  </div>
                </div>

                {/* Stepper visuel 5 étapes style a9eb07 */}
                <StepperSuiviVisuel statut={active.statut} />
              </Carte>

              {/* Carte trajet */}
              <CarteTrajetLive commande={active} />

              {/* Détail des articles */}
              <Carte className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-title font-bold text-[15px] text-foreground">
                    <BoxIcon className="w-4.5 h-4.5 text-t-brand" />
                    <span>Articles commandés ({active.articles.length})</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[12px] text-muted">
                    <WalletMoneyIcon className="w-4 h-4" />
                    <span>{active.modePaiement}</span>
                  </div>
                </div>

                <div className="divide-y divide-border border border-border rounded-[12px] bg-surface overflow-hidden">
                  {active.articles.map((art) => (
                    <div
                      key={`${art.offreId}-${art.varianteLibelle}`}
                      className="p-3 flex items-center gap-3"
                    >
                      <div className="w-12 h-12 p-1 rounded-[10px] marche-product-stage shrink-0 overflow-hidden">
                        <img
                          src={art.image}
                          alt={art.titre}
                          className="w-full h-full object-cover rounded-[7px]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold text-foreground truncate">
                          {art.titre}
                        </div>
                        <div className="text-[12px] text-muted">
                          {art.varianteLibelle} × {art.quantite}
                        </div>
                      </div>
                      <div className="font-bold text-foreground font-mono-numbers text-[13.5px] shrink-0">
                        {formatFcfa(art.sousTotalFcfa)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 space-y-1.5 text-[13px]">
                  <div className="flex justify-between text-muted">
                    <span>Sous-total articles</span>
                    <span className="font-mono-numbers">{formatFcfa(active.sousTotalFcfa)}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Frais d&apos;acheminement</span>
                    <span className="font-mono-numbers">
                      {formatFcfa(active.fraisLivraisonFcfa)}
                    </span>
                  </div>
                  {active.remiseFcfa > 0 && (
                    <div className="flex justify-between text-t-brand">
                      <span>Remise appliquée</span>
                      <span className="font-mono-numbers">-{formatFcfa(active.remiseFcfa)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-border flex justify-between items-baseline">
                    <span className="font-bold text-foreground">Total réglé</span>
                    <span className="font-title font-bold text-[18px] text-t-brand font-mono-numbers">
                      {formatFcfa(active.totalFcfa)}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <Link
                    href="/marche/catalogue"
                    className="cul-focus cul-btn-secondary"
                  >
                    <BagCheckIcon className="w-4 h-4 text-t-brand" />
                    <span>Recommander ces lots</span>
                  </Link>
                  {active.sens === "vente" && (
                    <Link
                      href="/marche/boutique"
                      className="cul-focus cul-btn-secondary"
                    >
                      <span>Gérer dans Ma boutique</span>
                      <ArrowRightIcon className="w-3.5 h-3.5 text-t-brand" />
                    </Link>
                  )}
                </div>
              </Carte>

              {/* Protocole Réception OTP, Pesée, Facture & Bouclage Gestion */}
              <PanneauReceptionCommande
                commande={active}
                reception={marketplaceEffective(etatLocal).receptionsConfirmees?.[active.id]}
                cycles={cycles}
                onValiderOtpEtReception={(patch) => {
                  modifier((e) => {
                    let suivant = enregistrerReceptionCommandeLocal(e, active.id, patch);
                    if (patch.otpValide && active.statut !== "livree") {
                      suivant = avancerStatutCommandeLocale(suivant, active.id, "livree");
                    }
                    return suivant;
                  });
                  if (patch.otpValide && patch.codeOtpSaisi) {
                    void appelApiMarche("/api/marche/receptions", {
                      method: "POST",
                      requiertSession: true,
                      body: {
                        sousCommandeId: active.id,
                        referenceLot: active.reference,
                        codeOtp: patch.codeOtpSaisi,
                        poidsPeseKg: patch.poidsConstateKg,
                        tempReceptionC: patch.temperatureC,
                        caissesRendues: patch.consignesCaissesRendues,
                        injecterGestion: true,
                      },
                    });
                  }
                }}
                onInjecterDansGestion={(cycleId) => {
                  modifier((e) =>
                    injecterReceptionDansGestionLocal(e, {
                      commandeId: active.id,
                      cycleId,
                      libelle: `${active.sens === "achat" ? "Achat Marché" : "Vente Marché"} ${active.reference} — ${nomSansFictif(active.contrepartie)}`,
                      montantFcfa: active.totalFcfa,
                      sens: active.sens,
                      membreId: membre.id,
                      creeLe: new Date().toISOString(),
                    }),
                  );
                }}
              />
            </div>
          )}
        </div>
      )}
    </PageEspace>
  );
}

export default function SuiviLivraisonClient() {
  return <SiDemo>{(membre) => <SuiviContenu membre={membre} />}</SiDemo>;
}
