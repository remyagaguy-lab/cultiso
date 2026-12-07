"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Switch } from "antd";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CopyIcon,
  StarsIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import { Carte } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import { type ProduitBoutiqueEnrichi } from "@/lib/demo/marche";
import type { ConfigCommunauteWhatsappLocale } from "@/lib/local/etat";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";
import type { DonneesKitWhatsApp } from "./KitWhatsAppModal";

export function PanneauWhatsappBoutique({
  entrepriseNom,
  ville,
  produits,
  configWhatsapp,
  onMajConfig,
  onOuvrirKit,
  onOuvrirNoteRapide,
}: {
  entrepriseNom: string;
  ville: string;
  produits: readonly ProduitBoutiqueEnrichi[];
  configWhatsapp: ConfigCommunauteWhatsappLocale;
  onMajConfig: (patch: Partial<ConfigCommunauteWhatsappLocale>) => void;
  onOuvrirKit: (donnees: DonneesKitWhatsApp) => void;
  onOuvrirNoteRapide: () => void;
}) {
  const [lienCommunaute, setLienCommunaute] = useState(configWhatsapp.lienCultisoCommunaute);
  const [telephoneWa, setTelephoneWa] = useState(configWhatsapp.telephoneVendeurWhatsapp ?? "");
  const [biferaActif, setBiferaActif] = useState(configWhatsapp.partenaireBiferaActif);
  const [budgetBooster, setBudgetBooster] = useState<number>(10000);
  const [statutSauvegarde, setStatutSauvegarde] = useState<string>("");

  const clicsEstimes = Math.max(15, Math.round(budgetBooster / 85));
  const commandesPotentielles = Math.max(2, Math.round(clicsEstimes * 0.14));

  function sauvegarderReglages() {
    onMajConfig({
      lienCultisoCommunaute:
        lienCommunaute.trim() || COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation,
      telephoneVendeurWhatsapp: telephoneWa.trim() || undefined,
      partenaireBiferaActif: biferaActif,
    });
    setStatutSauvegarde("Réglages Point B enregistrés sur cet appareil.");
  }

  return (
    <div className="space-y-4">
      {statutSauvegarde && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[12px] border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-semibold text-[var(--cul-pill-active-fg)]"
        >
          <CheckCircleIcon className="w-4 h-4 shrink-0" />
          <span>{statutSauvegarde}</span>
        </div>
      )}

      {/* Partenariat BIFERA x Cultiso & canal Point B */}
      <Carte className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-title font-bold text-[16px] text-foreground m-0">
              Canal WhatsApp Point B &amp; Partenariat BIFERA
            </h2>
            <p className="text-[13px] text-muted m-0 mt-0.5">
              Déploiement immédiat sans API Meta payante ni RCCM bloquant : partage direct vers vos
              statuts et le réseau sous-régional partenaire.
            </p>
          </div>
          <Button onClick={onOuvrirNoteRapide} icon={<StarsIcon className="w-4 h-4 text-[var(--cul-amber-fg)]" />}>
            Publier via note rapide
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-[12px] border border-border bg-sunken/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-wider text-t-brand">
                Partenaire BIFERA (Marque distincte)
              </span>
              <Switch
                size="small"
                checked={biferaActif}
                onChange={setBiferaActif}
                aria-label="Activer le relais communauté partenaire BIFERA"
              />
            </div>
            <p className="text-[13px] font-semibold text-foreground m-0">
              {COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.nom}
            </p>
            <p className="text-[12px] text-muted m-0">
              {COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.relation} · Togo, Bénin, Côte
              d&apos;Ivoire, Sénégal, Guinée.
            </p>
            <a
              href={COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.lienInvitation}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-t-brand no-underline hover:underline"
            >
              <span>Rejoindre / ouvrir le groupe BIFERA</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="rounded-[12px] border border-border bg-sunken/50 p-3.5 space-y-2.5">
            <div>
              <label
                htmlFor="config-lien-cultiso-wa"
                className="block text-[12px] font-semibold text-foreground mb-1"
              >
                Groupe Marché Agricole · Communauté Cultiso (échanges &amp; ventes)
              </label>
              <Input
                id="config-lien-cultiso-wa"
                value={lienCommunaute}
                onChange={(e) => setLienCommunaute(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
              />
            </div>
            <div className="rounded-[8px] border border-border/70 bg-surface px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11.5px] font-semibold text-foreground">
                  {COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.nom}
                </div>
                <div className="text-[11px] text-muted truncate">
                  {COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.relation}
                </div>
              </div>
              <a
                href={
                  configWhatsapp.lienChaineWhatsapp ||
                  COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-t-brand no-underline hover:underline shrink-0"
              >
                <span>Ouvrir la chaîne</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </a>
            </div>
            <div>
              <label
                htmlFor="config-tel-vendeur-wa"
                className="block text-[12px] font-semibold text-foreground mb-1"
              >
                Numéro WhatsApp vendeur pour les liens wa.me (optionnel)
              </label>
              <Input
                id="config-tel-vendeur-wa"
                value={telephoneWa}
                onChange={(e) => setTelephoneWa(e.target.value)}
                placeholder="Ex. +228 ... (laisser vide pour choisir le groupe à chaque envoi)"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button type="primary" onClick={sauvegarderReglages}>
                Enregistrer les liens WhatsApp
              </Button>
              <Link
                href="/marche/demandes"
                className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1"
              >
                <span>Voir les demandes #JeCherche</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </Carte>

      {/* Booster / Ads & Prompts Affiche Pro par lot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Carte className="lg:col-span-5 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <WalletMoneyIcon className="w-4.5 h-4.5 text-t-brand shrink-0" />
            <h3 className="font-title font-bold text-[15px] text-foreground m-0">
              Préparation Booster / Ads WhatsApp
            </h3>
          </div>
          <p className="text-[12.5px] text-muted m-0 leading-relaxed">
            Promesse Point B : <strong className="text-foreground">« Pas de vente, pas de frais »</strong>{" "}
            sur les transactions conclues, et simulateur transparent avant toute campagne sponsorisée.
          </p>
          <div>
            <label
              htmlFor="budget-booster-fcfa"
              className="block text-[12px] font-semibold text-foreground mb-1"
            >
              Budget test hebdomadaire simulé (FCFA)
            </label>
            <InputNumber
              id="budget-booster-fcfa"
              size="large"
              min={2000}
              step={2500}
              className="!w-full"
              value={budgetBooster}
              onChange={(v) => setBudgetBooster(Number(v ?? 10000))}
            />
          </div>
          <div className="rounded-[12px] bg-sunken/70 border border-border p-3 space-y-1.5 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-muted">Clics WhatsApp estimés (ordre de grandeur)</span>
              <strong className="font-mono-numbers text-foreground">~{clicsEstimes}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Commandes directes attendues (hypothèse 14 %)</span>
              <strong className="font-mono-numbers text-t-brand">~{commandesPotentielles} lots</strong>
            </div>
          </div>
        </Carte>

        <Carte className="lg:col-span-7 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title font-bold text-[15px] text-foreground m-0">
              Prompts Affiche Pro (ChatGPT / Gemini) par lot
            </h3>
            <span className="text-[12px] text-muted">{produits.length} produits</span>
          </div>
          <div className="divide-y divide-border">
            {produits.slice(0, 6).map((p) => (
              <div
                key={p.produit.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-foreground truncate">
                    {p.titreCourt}
                  </div>
                  <div className="text-[12px] text-muted">
                    {p.prix ? `${formatFcfa(p.prix.fcfaKg)} / kg` : "Prix à définir"} ·{" "}
                    {p.stockRestantKg !== null ? `${p.stockRestantKg} kg` : p.conditionnement}
                  </div>
                </div>
                <Button
                  size="small"
                  icon={<CopyIcon className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const prix = p.prix?.fcfaKg ?? 500;
                    onOuvrirKit({
                      titreProduit: p.titreCourt,
                      prixFcfa: prix,
                      unite: "kg",
                      prixHorecaFcfa: Math.round(prix * 0.93),
                      prixGrosFcfa: Math.round(prix * 0.87),
                      quantiteDisponible:
                        p.stockRestantKg !== null ? `${p.stockRestantKg} kg` : "Réservation bande",
                      ville,
                      pays: "TG",
                      vendeurNom: entrepriseNom,
                      delaiLivraison: "Livraison 24–48 h",
                      poidsVariable: /poulet|volaille|poisson|tilapia/i.test(p.titreCourt),
                      lienCommunauteWhatsapp: configWhatsapp.lienCultisoCommunaute,
                      telephoneVendeurWhatsapp: configWhatsapp.telephoneVendeurWhatsapp,
                    });
                  }}
                >
                  Kit &amp; Prompt Pro
                </Button>
              </div>
            ))}
          </div>
        </Carte>
      </div>
    </div>
  );
}
