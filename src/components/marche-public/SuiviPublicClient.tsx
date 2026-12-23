"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon, MapPointIcon, ShieldCheckIcon } from "@solar-icons/react/linear";
import { formatFcfa } from "@/lib/demo";

interface ResultatSuivi {
  reference: string;
  statut_paiement: string;
  mode_logistique: string;
  total_fcfa: number;
  ville_depart: string;
  destination?: string;
  progression_pct?: number;
  eta_minutes?: number;
  derniere_position?: string;
  etapes: Array<{ reference_lot: string; statut: string; livree_le: string | null }>;
}

export function SuiviPublicClient({ referenceInitiale = "" }: { referenceInitiale?: string }) {
  const [reference, setReference] = useState(referenceInitiale || "#CLT-2026-084");
  const [contact, setContact] = useState("90112233");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [resultat, setResultat] = useState<ResultatSuivi | null>(null);

  async function rechercher(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setChargement(true);
    try {
      const url = `/api/marche/suivi?reference=${encodeURIComponent(reference.trim())}&contact=${encodeURIComponent(contact.trim())}`;
      const res = await fetch(url);
      const data = (await res.json()) as { commande?: ResultatSuivi; error?: string };
      if (!res.ok || !data.commande) {
        setResultat(null);
        setErreur(data.error || "Aucune commande correspondante trouvée.");
      } else {
        setResultat(data.commande);
      }
    } catch {
      setErreur("Impossible de contacter le service de suivi pour le moment.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-14 space-y-6">
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-semibold">
          <ShieldCheckIcon className="w-4 h-4" />
          <span>Suivi de commande sans connexion (acheteur, gérant ou chef cuisinier)</span>
        </div>
        <h1 className="font-title font-bold text-[clamp(26px,3.5vw,38px)] m-0">
          Suivi de livraison en direct
        </h1>
        <p className="text-[14.5px] text-muted max-w-xl mx-auto m-0">
          Saisissez la référence reçue sur WhatsApp ou par SMS (ex. <code>#CLT-2026-084</code>) et le téléphone associé.
        </p>
      </div>

      <form
        onSubmit={rechercher}
        className="rounded-2xl border border-border bg-surface p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5 space-y-1">
          <label htmlFor="suivi-ref" className="block text-[12px] font-semibold text-foreground">
            Référence commande
          </label>
          <input
            id="suivi-ref"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            required
            placeholder="#CLT-2026-084"
            className="w-full min-h-(--cible-tactile) px-3 rounded-xl border border-border bg-background text-[14px] text-foreground"
          />
        </div>
        <div className="sm:col-span-4 space-y-1">
          <label htmlFor="suivi-contact" className="block text-[12px] font-semibold text-foreground">
            Téléphone ou e-mail
          </label>
          <input
            id="suivi-contact"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            required
            placeholder="+228 90 11 22 33"
            className="w-full min-h-(--cible-tactile) px-3 rounded-xl border border-border bg-background text-[14px] text-foreground"
          />
        </div>
        <button
          type="submit"
          disabled={chargement}
          className="sm:col-span-3 cul-focus cul-btn-primary min-h-(--cible-tactile) justify-center cursor-pointer"
        >
          <span>{chargement ? "Recherche..." : "Suivre"}</span>
          <ArrowRightIcon className="w-4 h-4" />
        </button>
      </form>

      {erreur && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--ork-use-border-danger)] bg-[var(--ork-use-background-danger-subtle)] px-4 py-3 text-[13px] text-t-danger"
        >
          {erreur}
        </div>
      )}

      {resultat && (
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <div className="text-[12px] text-muted">Commande {resultat.reference}</div>
              <div className="font-title font-bold text-[18px] text-foreground tabular-nums">
                {formatFcfa(resultat.total_fcfa)}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12.5px] font-semibold">
              <CheckCircleIcon className="w-4 h-4" />
              {resultat.statut_paiement}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-xl bg-background border border-border/70 p-3 space-y-1">
              <div className="text-[11.5px] text-muted">Trajet logistique</div>
              <div className="font-semibold text-foreground inline-flex items-center gap-1">
                <MapPointIcon className="w-4 h-4 text-t-brand" />
                <span>
                  {resultat.ville_depart}
                  {resultat.destination ? ` → ${resultat.destination}` : ""}
                </span>
              </div>
              {resultat.derniere_position && (
                <div className="text-[12px] text-muted">{resultat.derniere_position}</div>
              )}
            </div>
            <div className="rounded-xl bg-background border border-border/70 p-3 space-y-1">
              <div className="text-[11.5px] text-muted">Mode &amp; ETA</div>
              <div className="font-semibold text-foreground">{resultat.mode_logistique}</div>
              {typeof resultat.eta_minutes === "number" && (
                <div className="text-[12px] text-t-brand font-semibold">
                  Arrivée estimée : ~{resultat.eta_minutes} min
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-foreground">Lots vendeurs suivis :</div>
            {resultat.etapes.map((et) => (
              <div
                key={et.reference_lot}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-background border border-border/60 text-[12.5px]"
              >
                <span className="font-medium text-foreground">{et.reference_lot}</span>
                <span className="text-t-brand font-semibold capitalize">{et.statut.replace(/_/g, " ")}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap justify-between items-center gap-3 text-[12.5px]">
            <span className="text-muted">Vous disposez d&apos;un compte Cultiso ?</span>
            <Link href="/marche/commandes" className="font-semibold text-t-brand no-underline hover:underline">
              Gérer la réception OTP &amp; factures dans l&apos;app →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
