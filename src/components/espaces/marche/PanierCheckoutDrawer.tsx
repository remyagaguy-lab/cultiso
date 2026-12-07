"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Drawer, Empty, Input, Radio, Select, Steps, Switch } from "antd";
import {
  AddCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BagCheckIcon,
  CheckCircleIcon,
  CloseCircleIcon,
  MapPointIcon,
  MinusIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import { formatFcfa, formatNombre, nomSansFictif } from "@/lib/demo";
import type { PaysUemoa } from "@/lib/demo/marche-catalogue";
import type { CommandeAcheteurLocale, LignePanierLocal } from "@/lib/local/etat";
import {
  LISTE_PAYS_UEMOA,
  PAYS_UEMOA_CONFIG,
  calculerAcompteEtSolde,
  construireLienWaMe,
  genererMessageCommandeWhatsApp,
  type CanalFinalisationCommande,
  type ModeLivraisonMarche,
} from "@/lib/marche/whatsapp-kit";

interface Props {
  ouvert: boolean;
  panier: LignePanierLocal[];
  adresseInitiale: string;
  sitesDisponibles: string[];
  onFermer: () => void;
  onModifierQte: (offreId: string, varianteId: string, qte: number) => void;
  onViderPanier: () => void;
  onValiderCommande: (commande: CommandeAcheteurLocale) => void;
}

const MODES_PAIEMENT = [
  {
    value: "Mobile Money (Flooz / TMoney)",
    titre: "Mobile Money (Flooz / TMoney)",
    detail: "Paiement instantané sécurisé avec reçu Cultiso.",
  },
  {
    value: "Paiement à la livraison",
    titre: "Paiement à la livraison",
    detail: "Règlement au livreur après contrôle des lots.",
  },
  {
    value: "Virement / Bon validé (Pro)",
    titre: "Virement / Bon de commande B2B",
    detail: "Réservé aux exploitations, hôtels et restaurants vérifiés.",
  },
] as const;

/**
 * Tunnel d'achat large en 2 colonnes inspiré des captures Shopping Cart (aa3f2f),
 * Checkout (1fb29c) et Order Completed (d5fd51).
 */
function ContenuPanierCheckout({
  panier,
  adresseInitiale,
  sitesDisponibles,
  onFermer,
  onModifierQte,
  onViderPanier,
  onValiderCommande,
}: Omit<Props, "ouvert">) {
  const router = useRouter();
  const [etape, setEtape] = useState<0 | 1 | 2>(0);
  const [codePromo, setCodePromo] = useState("");
  const [promoAppliquee, setPromoAppliquee] = useState(false);
  const [pays, setPays] = useState<PaysUemoa>("TG");
  const [modeLivraison, setModeLivraison] = useState<ModeLivraisonMarche>("tournee_cluster");
  const [canalFinalisation, setCanalFinalisation] =
    useState<CanalFinalisationCommande>("mobile_money_lien");
  const [poidsAConfirmer, setPoidsAConfirmer] = useState<boolean>(() =>
    panier.some((l) => /poulet|volaille|tilapia|poisson|vif/i.test(l.titre)),
  );
  const [adresse, setAdresse] = useState(adresseInitiale);
  const [telephoneNote, setTelephoneNote] = useState("");
  const [modePaiement, setModePaiement] = useState<string>(MODES_PAIEMENT[0].value);
  const [soumissionEnCours, setSoumissionEnCours] = useState(false);
  const [confirmationSandboxEnCours, setConfirmationSandboxEnCours] = useState(false);
  const [paiementServeur, setPaiementServeur] = useState<{
    agregateur: string;
    mode: string;
    transactionReference: string;
    lienPaiementUrl: string;
    otpCodes: Array<{ referenceLot: string; codeOtpReception: string; enginRecommande: string }>;
    statutPaiement: "en_attente" | "paye_sequestre";
    montantDuMaintenantFcfa: number;
  } | null>(null);
  const [commandeCreee, setCommandeCreee] = useState<CommandeAcheteurLocale | null>(null);

  const paysConfig = PAYS_UEMOA_CONFIG[pays];

  const {
    nbArticles,
    sousTotal,
    poidsTotalKg,
    remiseFcfa,
    fraisLivraison,
    totalFcfa,
    vendeurs,
  } = useMemo(() => {
    const count = panier.reduce((s, x) => s + x.quantite, 0);
    const sous = panier.reduce((s, x) => s + x.prixUnitaireFcfa * x.quantite, 0);
    const poids = panier.reduce((s, x) => s + x.poidsKg * x.quantite, 0);
    const rem = promoAppliquee ? Math.round(sous * 0.1) : 0;
    const basePays = PAYS_UEMOA_CONFIG[pays].fraisBaseFcfa;
    const frais =
      panier.length === 0
        ? 0
        : modeLivraison === "retrait_ferme"
          ? 0
          : modeLivraison === "tournee_cluster"
            ? Math.round(basePays * 0.6)
            : sous >= 80000
              ? Math.round(basePays * 0.8)
              : basePays + 1000;
    const nomsVendeurs = Array.from(new Set(panier.map((p) => p.vendeurNom)));
    return {
      nbArticles: count,
      sousTotal: sous,
      poidsTotalKg: poids,
      remiseFcfa: rem,
      fraisLivraison: frais,
      totalFcfa: Math.max(0, sous - rem + frais),
      vendeurs: nomsVendeurs,
    };
  }, [modeLivraison, panier, pays, promoAppliquee]);

  const { acompteFcfa, soldeFcfa } = useMemo(
    () => calculerAcompteEtSolde(totalFcfa, 30),
    [totalFcfa],
  );

  function appliquerPromo() {
    if (codePromo.trim().toUpperCase() === "CULTISO10") {
      setPromoAppliquee(true);
    }
  }

  async function confirmerCommande() {
    setSoumissionEnCours(true);
    const maintenant = new Date().toISOString();
    const num = String(Math.floor(100 + Math.random() * 900));
    let refFinale = `#CLT-2026-${num}`;

    const modeLogistiqueSql =
      modeLivraison === "retrait_ferme"
        ? "retrait_ferme"
        : modeLivraison === "tournee_cluster"
          ? "cluster_quartier"
          : "express_24h";

    const modePaiementSql =
      canalFinalisation === "acompte_30"
        ? "acompte_30_solde"
        : canalFinalisation === "whatsapp_direct"
          ? "whatsapp_direct"
          : modePaiement.includes("livraison")
            ? "paiement_livraison"
            : modePaiement.includes("Bon")
              ? "bon_commande_b2b"
              : "mobile_money_total";

    try {
      const res = await fetch("/api/marche/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientNom: "Acheteur Cultiso",
          clientTelephone: telephoneNote.trim() || "+228 90 11 22 33",
          pays,
          adresseLivraison: adresse.trim() || adresseInitiale,
          modeLogistique: modeLogistiqueSql,
          modePaiement: modePaiementSql,
          operateurMobileMoney: paysConfig.operateursMobileMoney[0],
          lignes: panier.map((l) => ({
            offreId: l.offreId,
            boutiqueId: l.vendeurNom.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            titre: l.titre,
            quantite: l.quantite,
            poidsTotalKg: l.poidsKg,
            prixUnitaireFcfa: l.prixUnitaireFcfa,
            consigneMontantFcfa: 0,
            chaineFroidRequise: /poulet|volaille|tilapia|poisson|froid/i.test(l.titre),
            animauxVifs: /vif|poussin|alevin/i.test(l.titre),
          })),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          reference?: string;
          acompteFcfa?: number;
          paiement?: {
            mode: string;
            agregateur: string;
            transactionReference: string;
            lienPaiementUrl: string;
          } | null;
          sousCommandes?: Array<{
            referenceLot: string;
            codeOtpReception: string;
            enginRecommande: string;
          }>;
        };
        if (data.reference) refFinale = data.reference;
        if (data.paiement) {
          setPaiementServeur({
            agregateur: data.paiement.agregateur,
            mode: data.paiement.mode,
            transactionReference: data.paiement.transactionReference,
            lienPaiementUrl: data.paiement.lienPaiementUrl,
            otpCodes: data.sousCommandes ?? [],
            statutPaiement: "en_attente",
            montantDuMaintenantFcfa: data.acompteFcfa ?? totalFcfa,
          });
        } else if (data.sousCommandes) {
          setPaiementServeur({
            agregateur: "manuel",
            mode: "sandbox_local",
            transactionReference: refFinale,
            lienPaiementUrl: `/marche/suivi?ref=${encodeURIComponent(refFinale)}`,
            otpCodes: data.sousCommandes,
            statutPaiement: "en_attente",
            montantDuMaintenantFcfa: data.acompteFcfa ?? totalFcfa,
          });
        }
      }
    } catch {
      // Fallback silencieux local si hors ligne
    } finally {
      setSoumissionEnCours(false);
    }

    const libelleMode =
      canalFinalisation === "acompte_30"
        ? `Acompte 30 % (${paysConfig.operateursMobileMoney[0]}) + solde`
        : canalFinalisation === "whatsapp_direct"
          ? `Finalisation WhatsApp (${paysConfig.nom})`
          : `${modePaiement} · ${paysConfig.nom}`;

    const cmd: CommandeAcheteurLocale = {
      id: `cmd-ach-${Date.now()}`,
      reference: refFinale,
      sens: "achat",
      contrepartie: vendeurs.join(" · ") || "Producteurs Cultiso",
      destination: adresse.trim() || adresseInitiale,
      modePaiement: libelleMode,
      dateLabel: "À l'instant",
      creeLe: maintenant,
      statut: "passee",
      articles: panier.map((l) => ({
        offreId: l.offreId,
        titre: l.titre,
        image: l.image,
        varianteLibelle: l.varianteLibelle,
        quantite: l.quantite,
        sousTotalFcfa: l.prixUnitaireFcfa * l.quantite,
      })),
      sousTotalFcfa: sousTotal,
      fraisLivraisonFcfa: fraisLivraison,
      remiseFcfa,
      totalFcfa,
      vehicule:
        modeLivraison === "retrait_ferme"
          ? "Retrait / Point relais"
          : modeLivraison === "tournee_cluster"
            ? "Tournée Cluster (Mar/Ven)"
            : "Livraison Express 24 h",
      livreur: "Transporteur vérifié Cultiso",
      pays,
      modeLivraison,
      acompteFcfa: canalFinalisation === "acompte_30" ? acompteFcfa : undefined,
      soldeLivraisonFcfa: canalFinalisation === "acompte_30" ? soldeFcfa : undefined,
      poidsAConfirmer,
      canalFinalisation,
    };
    setCommandeCreee(cmd);
    setEtape(2);
    onValiderCommande(cmd);
  }

  async function simulerConfirmationPaiementSandbox() {
    if (!paiementServeur || !commandeCreee) return;
    setConfirmationSandboxEnCours(true);
    try {
      const res = await fetch("/api/marche/paiements/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCommande: commandeCreee.reference,
          agregateur: paiementServeur.agregateur,
          montantFcfa: paiementServeur.montantDuMaintenantFcfa,
        }),
      });
      if (res.ok) {
        setPaiementServeur((prev) => (prev ? { ...prev, statutPaiement: "paye_sequestre" } : null));
      }
    } finally {
      setConfirmationSandboxEnCours(false);
    }
  }

  const carteRecapitulatif = (
    <aside className="dash-carte p-4 space-y-3 md:sticky md:top-2">
      <h3 className="font-title font-bold text-[15px] text-foreground m-0 pb-2.5 border-b border-border">
        Récapitulatif de commande
      </h3>
      <dl className="m-0 space-y-2 text-[13px]">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Lots sélectionnés</dt>
          <dd className="m-0 font-semibold text-foreground font-mono-numbers tabular-nums">
            {nbArticles} ({formatNombre(poidsTotalKg)} kg)
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Sous-total lots</dt>
          <dd className="m-0 font-semibold text-foreground font-mono-numbers tabular-nums">
            {formatFcfa(sousTotal)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">Acheminement estimé</dt>
          <dd className="m-0 font-semibold text-foreground font-mono-numbers tabular-nums">
            {formatFcfa(fraisLivraison)}
          </dd>
        </div>
        {remiseFcfa > 0 && (
          <div className="flex justify-between gap-2 text-t-brand">
            <dt>Code CULTISO10 (-10 %)</dt>
            <dd className="m-0 font-semibold font-mono-numbers tabular-nums">
              -{formatFcfa(remiseFcfa)}
            </dd>
          </div>
        )}
      </dl>
      <div className="pt-2.5 border-t border-border flex justify-between items-baseline">
        <span className="font-bold text-[13.5px] text-foreground">Total estimé</span>
        <span className="font-title font-bold text-[19px] text-foreground font-mono-numbers tabular-nums">
          {formatFcfa(totalFcfa)}
        </span>
      </div>
    </aside>
  );

  return (
    <div className="flex flex-col gap-6 pb-2">
      <Steps
        size="small"
        current={etape}
        items={[
          { title: "Panier" },
          { title: "Livraison & Paiement" },
          { title: "Confirmation" },
        ]}
      />

      {/* ÉTAPE 0 : PANIER (Capture aa3f2f) */}
      {etape === 0 && (
        <>
          {panier.length === 0 ? (
            <div className="py-10">
              <Empty
                description="Votre panier est vide. Ajoutez des lots depuis la Place de marché."
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Colonne Tableau articles + Code promo (8/12) */}
              <div className="md:col-span-8 space-y-4">
                <div className="border border-border rounded-[14px] overflow-hidden bg-surface">
                  {/* En-tête tableau façon aa3f2f */}
                  <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-4 py-2.5 marche-table-head text-[11.5px] font-bold uppercase tracking-wider">
                    <div className="col-span-6">Produit</div>
                    <div className="col-span-2 text-right">Prix</div>
                    <div className="col-span-2 text-center">Qté</div>
                    <div className="col-span-2 text-right">Sous-total</div>
                  </div>

                  <div className="divide-y divide-border">
                    {panier.map((item) => (
                      <div
                        key={`${item.offreId}-${item.varianteId}`}
                        className="p-3.5 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                      >
                        <div className="sm:col-span-6 flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => onModifierQte(item.offreId, item.varianteId, 0)}
                            aria-label={`Retirer ${item.titre}`}
                            className="cul-focus text-muted hover:text-foreground bg-transparent border-0 p-1 cursor-pointer shrink-0"
                          >
                            <CloseCircleIcon className="w-4 h-4" />
                          </button>
                          <div className="w-14 h-14 p-1 rounded-[10px] marche-product-stage shrink-0 overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.titre}
                              className="w-full h-full object-cover rounded-[7px]"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-bold text-foreground truncate">
                              {item.titre}
                            </div>
                            <div className="text-[12px] text-muted truncate">
                              {item.varianteLibelle} · {nomSansFictif(item.vendeurNom)}
                            </div>
                          </div>
                        </div>

                        <div className="hidden sm:block sm:col-span-2 text-right text-[13px] font-medium text-muted font-mono-numbers tabular-nums">
                          {formatFcfa(item.prixUnitaireFcfa)}
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between sm:justify-center">
                          <span className="text-[12px] text-muted sm:hidden">Quantité</span>
                          <div className="inline-flex items-center rounded-full border border-border bg-sunken/70 p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                onModifierQte(item.offreId, item.varianteId, item.quantite - 1)
                              }
                              aria-label="Diminuer"
                              className="cul-focus w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface border-0 bg-transparent cursor-pointer"
                            >
                              <MinusIcon className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-[12.5px] font-bold font-mono-numbers tabular-nums">
                              {item.quantite}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onModifierQte(item.offreId, item.varianteId, item.quantite + 1)
                              }
                              aria-label="Augmenter"
                              className="cul-focus w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface border-0 bg-transparent cursor-pointer"
                            >
                              <AddCircleIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between sm:justify-end">
                          <span className="text-[12px] text-muted sm:hidden">Sous-total</span>
                          <span className="text-[13.5px] font-bold text-foreground font-mono-numbers tabular-nums">
                            {formatFcfa(item.prixUnitaireFcfa * item.quantite)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pied du tableau : Code avantage + Vider */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 flex-1 max-w-sm">
                    <Input
                      value={codePromo}
                      onChange={(e) => setCodePromo(e.target.value)}
                      placeholder="Code promo (ex. CULTISO10)"
                      disabled={promoAppliquee}
                    />
                    <Button
                      onClick={appliquerPromo}
                      disabled={promoAppliquee || !codePromo.trim()}
                    >
                      {promoAppliquee ? "Appliqué (-10 %)" : "Appliquer"}
                    </Button>
                  </div>

                  <button
                    type="button"
                    onClick={onViderPanier}
                    className="cul-focus text-[12.5px] font-semibold text-t-brand hover:underline bg-transparent border-0 p-1 cursor-pointer self-start sm:self-auto"
                  >
                    Vider le panier
                  </button>
                </div>
              </div>

              {/* Colonne Récapitulatif + CTA (4/12) */}
              <div className="md:col-span-4 space-y-3">
                {carteRecapitulatif}
                <Button
                  type="primary"
                  size="large"
                  block
                  onClick={() => setEtape(1)}
                  className="min-h-11 font-semibold"
                  icon={<ArrowRightIcon className="w-4 h-4" />}
                  iconPlacement="end"
                >
                  Passer à la commande
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ÉTAPE 1 : LIVRAISON & PAIEMENT (Capture 1fb29c) */}
      {etape === 1 && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-8 space-y-4">
            <div className="dash-carte p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[14px] font-title font-bold text-foreground">
                  <MapPointIcon className="w-4 h-4 text-t-brand" />
                  <span>Pays, zone Cluster &amp; mode de livraison</span>
                </div>
                <Select
                  aria-label="Pays de livraison"
                  value={pays}
                  onChange={(v) => {
                    const code = v as PaysUemoa;
                    setPays(code);
                    setAdresse(PAYS_UEMOA_CONFIG[code].zonesCluster[0] ?? adresseInitiale);
                  }}
                  className="w-44"
                  options={LISTE_PAYS_UEMOA.map((p) => ({
                    label: `${p.nom} (${p.indicatif})`,
                    value: p.code,
                  }))}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[...paysConfig.zonesCluster, ...sitesDisponibles].slice(0, 6).map((site) => {
                  const actif = adresse === site;
                  return (
                    <button
                      key={site}
                      type="button"
                      onClick={() => setAdresse(site)}
                      className={`cul-focus min-h-8 px-3 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                        actif
                          ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                          : "border-border bg-sunken/50 text-muted hover:text-foreground"
                      }`}
                    >
                      {site}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: "tournee_cluster",
                      titre: "Tournée Cluster",
                      detail: "Mar/Ven · frais réduits",
                    },
                    {
                      id: "express_24h",
                      titre: "Express 24 h",
                      detail: "Livraison directe rapide",
                    },
                    {
                      id: "retrait_ferme",
                      titre: "Point relais / Retrait",
                      detail: "0 FCFA de port",
                    },
                  ] as const
                ).map((mode) => {
                  const actif = modeLivraison === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={actif}
                      onClick={() => setModeLivraison(mode.id)}
                      className={`cul-focus p-2.5 rounded-[11px] border text-left cursor-pointer transition-colors ${
                        actif
                          ? "border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/60"
                          : "border-border bg-surface hover:bg-sunken/50"
                      }`}
                    >
                      <div className="text-[12.5px] font-bold text-foreground">{mode.titre}</div>
                      <div className="text-[11px] text-muted">{mode.detail}</div>
                    </button>
                  );
                })}
              </div>

              <Input
                size="large"
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder="Site, quartier ou adresse précise"
              />
              <Input
                size="large"
                value={telephoneNote}
                onChange={(e) => setTelephoneNote(e.target.value)}
                placeholder="Consigne au chauffeur (ex. portail nord, entre 9 h et 12 h)"
              />

              <div className="p-3 rounded-[11px] border border-border bg-sunken/50 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12.5px] font-semibold text-foreground">
                    Lot à poids variable : confirmer poids &amp; stock avant lien Mobile Money
                  </div>
                  <div className="text-[11px] text-muted">
                    Idéal pour volaille vive, poisson frais ou vrac pesé au chargement.
                  </div>
                </div>
                <Switch
                  checked={poidsAConfirmer}
                  onChange={setPoidsAConfirmer}
                  aria-label="Confirmer poids et stock avant lien de paiement"
                />
              </div>
            </div>

            <div className="dash-carte p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[14px] font-title font-bold text-foreground">
                  <WalletMoneyIcon className="w-4 h-4 text-t-brand" />
                  <span>Règlement {paysConfig.nom} (Point B sans RCCM bloquant)</span>
                </div>
                <span className="text-[11.5px] text-muted">
                  {paysConfig.agregateursSansRccm.join(" · ")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: "mobile_money_lien",
                      titre: "Mobile Money direct",
                      detail: paysConfig.operateursMobileMoney.join(", "),
                    },
                    {
                      id: "acompte_30",
                      titre: `Acompte 30 % (${formatFcfa(acompteFcfa)})`,
                      detail: `Solde ${formatFcfa(soldeFcfa)} à la livraison`,
                    },
                    {
                      id: "whatsapp_direct",
                      titre: "Finaliser sur WhatsApp",
                      detail: "Validation stock & paiement wa.me",
                    },
                  ] as const
                ).map((c) => {
                  const actif = canalFinalisation === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={actif}
                      onClick={() => setCanalFinalisation(c.id)}
                      className={`cul-focus p-2.5 rounded-[11px] border text-left cursor-pointer transition-colors ${
                        actif
                          ? "border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/60"
                          : "border-border bg-surface hover:bg-sunken/50"
                      }`}
                    >
                      <div className="text-[12.5px] font-bold text-foreground">{c.titre}</div>
                      <div className="text-[11px] text-muted">{c.detail}</div>
                    </button>
                  );
                })}
              </div>

              {canalFinalisation === "mobile_money_lien" && (
                <Radio.Group
                  value={modePaiement}
                  onChange={(e) => setModePaiement(e.target.value)}
                  className="flex flex-col gap-2 w-full pt-1"
                >
                  {[
                    {
                      value: paysConfig.operateursMobileMoney.join(" / "),
                      titre: `${paysConfig.operateursMobileMoney.join(" / ")} (${paysConfig.nom})`,
                      detail: `Lien sécurisé ${paysConfig.agregateursSansRccm[0]} avec reçu Cultiso.`,
                    },
                    ...MODES_PAIEMENT.slice(1),
                  ].map((m) => (
                    <label
                      key={m.value}
                      className={`p-3 rounded-[12px] border cursor-pointer flex items-start gap-2.5 transition-colors ${
                        modePaiement === m.value
                          ? "border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/60"
                          : "border-border bg-surface hover:bg-sunken/50"
                      }`}
                    >
                      <Radio value={m.value} className="mt-0.5" />
                      <div>
                        <div className="text-[13px] font-semibold text-foreground">{m.titre}</div>
                        <div className="text-[11.5px] text-muted">{m.detail}</div>
                      </div>
                    </label>
                  ))}
                </Radio.Group>
              )}
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            {carteRecapitulatif}
            <Button
              type="primary"
              size="large"
              block
              loading={soumissionEnCours}
              onClick={confirmerCommande}
              className="min-h-11 font-semibold"
              icon={<BagCheckIcon className="w-4 h-4" />}
            >
              Confirmer la commande
            </Button>
            <Button
              size="large"
              block
              onClick={() => setEtape(0)}
              icon={<ArrowLeftIcon className="w-4 h-4" />}
              className="min-h-11"
            >
              Retour au panier
            </Button>
          </div>
        </div>
      )}

      {/* ÉTAPE 2 : COMMANDE ENREGISTRÉE (Capture d5fd51 Order Completed) */}
      {etape === 2 && commandeCreee && (
        <div className="max-w-[700px] mx-auto w-full space-y-5">
          <div className="text-center space-y-2 py-2">
            <div className="w-12 h-12 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center mx-auto border border-[var(--cul-pill-active-border)]">
              <CheckCircleIcon className="w-7 h-7" />
            </div>
            <h3 className="font-title font-bold text-[20px] text-foreground m-0">
              Votre commande est enregistrée
            </h3>
            <p className="text-[13.5px] text-muted m-0">
              Transmise à {nomSansFictif(commandeCreee.contrepartie)}. Suivez la préparation et le trajet en direct.
            </p>
          </div>

          {/* Bandeau récapitulatif 4 colonnes signature d5fd51 */}
          <div className="marche-bandeau-recap rounded-[14px] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px]">
            <div>
              <div className="text-[11px] opacity-80">Référence</div>
              <div className="font-bold font-mono-numbers truncate">{commandeCreee.reference}</div>
            </div>
            <div>
              <div className="text-[11px] opacity-80">Règlement</div>
              <div className="font-bold truncate">{commandeCreee.modePaiement}</div>
            </div>
            <div>
              <div className="text-[11px] opacity-80">Destination</div>
              <div className="font-bold truncate">{commandeCreee.destination}</div>
            </div>
            <div>
              <div className="text-[11px] opacity-80">Total confirmé</div>
              <div className="font-bold font-mono-numbers">{formatFcfa(commandeCreee.totalFcfa)}</div>
            </div>
          </div>

          {/* Liste des lots confirmés */}
          <div className="dash-carte overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between text-[12.5px] font-bold text-foreground">
              <span>Détail des lots</span>
              <span>Sous-total</span>
            </div>
            <div className="divide-y divide-border">
              {commandeCreee.articles.map((art) => (
                <div
                  key={`${art.offreId}-${art.varianteLibelle}`}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={art.image}
                      alt={art.titre}
                      className="w-10 h-10 rounded-[8px] object-cover border border-border shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground truncate">{art.titre}</div>
                      <div className="text-[12px] text-muted">
                        {art.varianteLibelle} × {art.quantite}
                      </div>
                    </div>
                  </div>
                  <span className="font-bold font-mono-numbers text-foreground shrink-0">
                    {formatFcfa(art.sousTotalFcfa)}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 bg-sunken/40 border-t border-border space-y-1">
              <div className="flex justify-between items-baseline text-[13.5px]">
                <span className="font-bold text-foreground">Total TTC estimé</span>
                <span className="font-title font-bold text-[17px] text-t-brand font-mono-numbers">
                  {formatFcfa(commandeCreee.totalFcfa)}
                </span>
              </div>
              {commandeCreee.acompteFcfa !== undefined && (
                <div className="text-[12px] text-muted flex justify-between">
                  <span>Acompte 30 % à régler maintenant :</span>
                  <strong className="text-foreground font-mono-numbers">
                    {formatFcfa(commandeCreee.acompteFcfa)} · Solde{" "}
                    {formatFcfa(commandeCreee.soldeLivraisonFcfa ?? 0)} à la livraison
                  </strong>
                </div>
              )}
              {commandeCreee.poidsAConfirmer && (
                <div className="text-[12px] text-[var(--cul-amber-fg)]">
                  Lot à poids variable : le vendeur confirmera la pesée exacte avant envoi du lien
                  Mobile Money définitif.
                </div>
              )}
            </div>
          </div>

          {paiementServeur && (
            <div className="dash-carte p-4 space-y-3 border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[12px] font-bold uppercase tracking-wider text-t-brand">
                    Passerelle Paiement ({paiementServeur.agregateur.toUpperCase()} · {paiementServeur.mode})
                  </div>
                  <div className="text-[12.5px] text-muted">
                    Réf. transaction : <strong className="text-foreground">{paiementServeur.transactionReference}</strong>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[12px] font-bold bg-surface border border-border text-foreground">
                  {paiementServeur.statutPaiement === "paye_sequestre"
                    ? "Payé & Séquestre bloqué ✓"
                    : `En attente (${formatFcfa(paiementServeur.montantDuMaintenantFcfa)})`}
                </span>
              </div>

              {paiementServeur.otpCodes.length > 0 && (
                <div className="rounded-xl bg-surface border border-border p-3 space-y-1 text-[12.5px]">
                  <div className="font-semibold text-foreground">
                    Code(s) OTP de réception à remettre au livreur après contrôle :
                  </div>
                  {paiementServeur.otpCodes.map((otp) => (
                    <div key={otp.referenceLot} className="flex justify-between items-center">
                      <span className="text-muted">
                        {otp.referenceLot} ({otp.enginRecommande})
                      </span>
                      <strong className="font-mono-numbers text-t-brand text-[14px]">
                        OTP : {otp.codeOtpReception}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {paiementServeur.statutPaiement !== "paye_sequestre" && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="primary"
                    loading={confirmationSandboxEnCours}
                    onClick={simulerConfirmationPaiementSandbox}
                  >
                    Simuler paiement Mobile Money reçu (Test Sandbox)
                  </Button>
                  <a
                    href={paiementServeur.lienPaiementUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline"
                  >
                    Ouvrir le lien de paiement généré →
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={construireLienWaMe({
                message: genererMessageCommandeWhatsApp({
                  reference: commandeCreee.reference,
                  articles: commandeCreee.articles,
                  pays: commandeCreee.pays ?? "TG",
                  destination: commandeCreee.destination,
                  modePaiement: commandeCreee.modePaiement,
                  modeLivraison: commandeCreee.modeLivraison ?? "tournee_cluster",
                  totalFcfa: commandeCreee.totalFcfa,
                  acompteFcfa: commandeCreee.acompteFcfa,
                  poidsAConfirmer: commandeCreee.poidsAConfirmer,
                }),
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-secondary flex-1 justify-center no-underline min-h-11"
            >
              <span>Envoyer sur WhatsApp (wa.me)</span>
            </a>
            <Button
              type="primary"
              size="large"
              icon={<MapPointIcon className="w-4 h-4" />}
              onClick={() => {
                onFermer();
                router.push("/marche/commandes");
              }}
              className="flex-1 min-h-11 font-semibold"
            >
              Suivre ma livraison en direct
            </Button>
            <Button size="large" onClick={onFermer} className="min-h-11">
              Continuer mes achats
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function PanierCheckoutDrawer(props: Props) {
  return (
    <Drawer
      title="Panier & Commande · Place de marché"
      open={props.ouvert}
      onClose={props.onFermer}
      size={860}
      destroyOnHidden
    >
      {props.ouvert && (
        <ContenuPanierCheckout
          key={`panier-${props.ouvert ? "open" : "closed"}`}
          panier={props.panier}
          adresseInitiale={props.adresseInitiale}
          sitesDisponibles={props.sitesDisponibles}
          onFermer={props.onFermer}
          onModifierQte={props.onModifierQte}
          onViderPanier={props.onViderPanier}
          onValiderCommande={props.onValiderCommande}
        />
      )}
    </Drawer>
  );
}
