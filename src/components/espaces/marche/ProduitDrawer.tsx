"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Drawer, Input, InputNumber, Radio, Select, Space, Switch } from "antd";
import {
  ArrowRightIcon,
  BoxIcon,
  CheckCircleIcon,
  ClockCircleIcon,
  CopyIcon,
  DangerTriangleIcon,
  RestartIcon,
} from "@solar-icons/react/linear";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { formatFcfa, formatNombre, jourRelatif, type CommandeBoutique } from "@/lib/demo";
import { ecartPrix, type ProduitBoutiqueEnrichi } from "@/lib/demo/marche";
import type { BonCommandeLocal } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";

interface ProduitDrawerProps {
  produit: ProduitBoutiqueEnrichi | null;
  commandes: readonly CommandeBoutique[];
  remisePct?: number;
  enVitrine?: boolean;
  onFermer: () => void;
  onEnregistrerPrix: (produitId: string, prixFcfaKg: number | null) => void;
  onChangerRemise?: (produitId: string, remisePct: number) => void;
  onChangerEnVitrine?: (produitId: string, enVitrine: boolean) => void;
  onAjouterBon: (bon: BonCommandeLocal) => void;
}

function ProduitDrawerContenu({
  produit,
  commandes,
  remisePct = 0,
  enVitrine = true,
  onEnregistrerPrix,
  onChangerRemise,
  onChangerEnVitrine,
  onAjouterBon,
}: {
  produit: ProduitBoutiqueEnrichi;
  commandes: readonly CommandeBoutique[];
  remisePct?: number;
  enVitrine?: boolean;
  onEnregistrerPrix: (produitId: string, prixFcfaKg: number | null) => void;
  onChangerRemise?: (produitId: string, remisePct: number) => void;
  onChangerEnVitrine?: (produitId: string, enVitrine: boolean) => void;
  onAjouterBon: (bon: BonCommandeLocal) => void;
}) {
  const estSac25 = /sac de 25\s*kg/i.test(produit.conditionnement);
  const [prixSaisi, setPrixSaisi] = useState<number | null>(produit.prix?.fcfaKg ?? null);
  const [uniteSac25, setUniteSac25] = useState(estSac25);
  const [quantite, setQuantite] = useState<number>(estSac25 ? 2 : 25);
  const [client, setClient] = useState("");
  const [typeClient, setTypeClient] = useState<"pro" | "particulier">("pro");
  const [modeBon, setModeBon] = useState<"commande" | "devis">("commande");
  const [note, setNote] = useState("");
  const [messageAction, setMessageAction] = useState<string | null>(null);
  const [erreurBon, setErreurBon] = useState<string | null>(null);

  const quantiteKgEffective = useMemo(() => {
    const q = quantite || 0;
    return uniteSac25 && estSac25 ? q * 25 : q;
  }, [quantite, uniteSac25, estSac25]);

  const prixActif = prixSaisi ?? produit.prix?.fcfaKg ?? 0;
  const totalFcfa = Math.round(quantiteKgEffective * prixActif);
  const ecartSimule = useMemo(() => {
    if (!produit.prixReference || !prixSaisi || prixSaisi <= 0) return null;
    return ecartPrix(prixSaisi, produit.prixReference.prix_fcfa_kg);
  }, [produit, prixSaisi]);

  const commandesProduit = useMemo(
    () => commandes.filter((c) => c.produit === produit.produit.id),
    [produit, commandes],
  );

  const sauvegarderPrix = () => {
    if (!prixSaisi || prixSaisi <= 0) return;
    onEnregistrerPrix(produit.produit.id, prixSaisi);
    setMessageAction("Tarif mis à jour localement sur cet appareil.");
  };

  const reinitialiserPrix = () => {
    onEnregistrerPrix(produit.produit.id, null);
    setPrixSaisi(produit.produit.prix_fcfa_kg ?? produit.produit.prix_indicatif_fcfa_kg ?? null);
    setMessageAction("Tarif d'origine restauré.");
  };

  const creerBon = () => {
    if (!client.trim()) {
      setErreurBon("Indique le nom du client ou de l'acheteur.");
      return;
    }
    if (quantiteKgEffective <= 0 || prixActif <= 0) {
      setErreurBon("Indique une quantité et un tarif valides.");
      return;
    }
    setErreurBon(null);
    onAjouterBon({
      id: nouvelId("cmd-local"),
      produitId: produit.produit.id,
      client: client.trim(),
      typeClient,
      quantiteKg: quantiteKgEffective,
      prixUnitaireFcfa: prixActif,
      montantFcfa: totalFcfa,
      mode: modeBon,
      note: note.trim() || undefined,
      creeLe: new Date().toISOString(),
    });
    setClient("");
    setNote("");
    setMessageAction(
      modeBon === "devis"
        ? "Demande de devis enregistrée dans la liste des commandes (statut À confirmer)."
        : "Bon de commande enregistré (statut À livrer).",
    );
  };

  const copierRecap = async () => {
    const lignes = [
      `CULTISO · ${modeBon === "devis" ? "DEVIS" : "BON DE COMMANDE"}`,
      `Produit : ${produit.produit.libelle}`,
      `Client : ${client.trim() || "À préciser"} (${typeClient === "pro" ? "Professionnel" : "Particulier"})`,
      `Quantité : ${formatNombre(quantiteKgEffective)} kg${uniteSac25 && estSac25 ? ` (${quantite} sacs de 25 kg)` : ""}`,
      `Tarif : ${formatFcfa(prixActif)} / kg`,
      `Total : ${formatFcfa(totalFcfa)}`,
      note.trim() ? `Note : ${note.trim()}` : "",
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lignes.join("\n"));
      setMessageAction("Récapitulatif copié dans le presse-papiers.");
    } catch {
      setMessageAction("Copie impossible sur ce navigateur ; enregistre plutôt le bon ci-dessous.");
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Résumé produit & disponibilité */}
      <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/50 p-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">
            {produit.activiteNom} · {produit.conditionnement}
          </span>
          {produit.statutDisponibilite === "en_stock" ? (
            <span className="cul-pastille cul-teinte-vert">
              <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>En stock</span>
            </span>
          ) : produit.statutDisponibilite === "stock_bas" ? (
            <span className="cul-pastille cul-teinte-orange">
              <DangerTriangleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Stock bas</span>
            </span>
          ) : (
            <span className="cul-pastille cul-teinte-estimation">
              <ClockCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {produit.produit.disponible_jour !== undefined
                  ? `Disponible ${jourRelatif(produit.produit.disponible_jour)}`
                  : "À venir"}
              </span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="m-0 font-title font-bold text-[22px] leading-7 text-foreground font-mono-numbers tabular-nums">
            {produit.prix ? formatFcfa(produit.prix.fcfaKg) : "À définir"}
            <span className="text-[13px] font-normal text-muted font-sans"> / kg</span>
          </p>
          {produit.prix && (
            <OrigineBadge
              origine={produit.prix.personnalise ? "saisie" : produit.prix.indicatif ? "estimation" : "saisie"}
              detail={
                produit.prix.personnalise
                  ? "Tarif ajusté sur cet appareil."
                  : produit.prix.indicatif
                    ? "Prix indicatif issu du référentiel."
                    : "Prix fixé par l'entreprise."
              }
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <BoxIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
            {produit.stockRestantKg !== null && produit.stock ? (
              <span>
                Stock relié à Gestion :{" "}
                <strong className="text-foreground font-mono-numbers tabular-nums">
                  {formatNombre(produit.stockRestantKg)} {produit.stock.unite}
                </strong>
              </span>
            ) : (
              <span>Aucun stock fini enregistré pour l&apos;instant.</span>
            )}
          </span>
          <Link href="/gestion/ressources" className="text-t-brand font-semibold no-underline inline-flex items-center gap-1">
            <span>Ressources</span>
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Éditeur de tarif & comparaison au marché */}
      <section aria-labelledby="titre-tarif-drawer" className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 id="titre-tarif-drawer" className="m-0 font-title text-[15px] font-bold text-foreground">
            Tarif de vente &amp; marché
          </h3>
          {produit.prix?.personnalise && (
            <button
              type="button"
              onClick={reinitialiserPrix}
              className="cul-focus inline-flex items-center gap-1 text-[12px] font-semibold text-t-brand bg-transparent border-0 cursor-pointer p-0"
            >
              <RestartIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tarif initial</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Space.Compact className="flex-1 min-w-[180px]">
            <InputNumber<number>
              size="large"
              min={1}
              step={25}
              value={prixSaisi}
              onChange={setPrixSaisi}
              className="!flex-1"
              aria-label="Prix de vente en FCFA par kg"
            />
            <span className="inline-flex items-center px-3 border border-l-0 border-border rounded-r-[var(--ork-use-radius-control)] bg-sunken text-[12.5px] font-medium text-muted whitespace-nowrap">
              FCFA / kg
            </span>
          </Space.Compact>
          <Button size="large" onClick={sauvegarderPrix} disabled={!prixSaisi || prixSaisi <= 0}>
            Appliquer
          </Button>
        </div>

        {(onChangerRemise || onChangerEnVitrine) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
            {onChangerRemise && (
              <div>
                <label className="block text-[12px] font-semibold text-muted mb-1">
                  Remise vitrine
                </label>
                <Select
                  size="large"
                  className="w-full"
                  value={remisePct}
                  onChange={(v) => onChangerRemise(produit.produit.id, v)}
                  options={[
                    { label: "Aucune (0%)", value: 0 },
                    { label: "-5 %", value: 5 },
                    { label: "-10 %", value: 10 },
                    { label: "-15 %", value: 15 },
                    { label: "-20 %", value: 20 },
                  ]}
                />
              </div>
            )}
            {onChangerEnVitrine && (
              <div className="flex items-center justify-between gap-2 rounded-[10px] border border-border bg-sunken/50 px-3 py-2">
                <div>
                  <div className="text-[12.5px] font-semibold text-foreground">En vitrine</div>
                  <div className="text-[11px] text-muted">Visible sur Place de marché</div>
                </div>
                <Switch
                  checked={enVitrine}
                  onChange={(checked) => onChangerEnVitrine(produit.produit.id, checked)}
                  aria-label="Afficher en vitrine Place de marché"
                />
              </div>
            )}
          </div>
        )}

        {produit.prixReference && (
          <div className="rounded-[var(--ork-use-radius-control)] bg-sunken/70 border border-border/70 px-3 py-2 text-[13px] flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted">
                Référence marché :{" "}
                <strong className="text-foreground font-mono-numbers tabular-nums">
                  {formatFcfa(produit.prixReference.prix_fcfa_kg)} / kg
                </strong>
              </span>
              {ecartSimule && (
                <span
                  className={`font-mono-numbers tabular-nums font-semibold ${
                    ecartSimule.aRelire ? "text-[var(--cul-feu-orange-fg)]" : "text-t-brand"
                  }`}
                >
                  {ecartSimule.pct > 0 ? "+" : ""}
                  {ecartSimule.pct} % vs réf.
                </span>
              )}
            </div>
            {ecartSimule?.aRelire && (
              <p className="m-0 text-[12px] text-[var(--cul-feu-orange-fg)]">
                Écart supérieur à 50 % par rapport à la référence. Vérifie l&apos;unité (kg vs sac) ou propose ton prix à l&apos;observatoire.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Calculateur de lot & Bon de commande / Devis */}
      <section aria-labelledby="titre-bon-drawer" className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-3">
        <h3 id="titre-bon-drawer" className="m-0 font-title text-[15px] font-bold text-foreground">
          Préparer un bon de commande ou devis
        </h3>

        <Radio.Group
          value={modeBon}
          onChange={(e) => setModeBon(e.target.value)}
          optionType="button"
          buttonStyle="solid"
          size="middle"
          options={[
            { label: "Bon de commande", value: "commande" },
            { label: "Demande de devis", value: "devis" },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[12px] font-semibold text-muted mb-1">Client / Acheteur</label>
            <Input
              size="large"
              placeholder="Ex. Restaurant de la colline"
              value={client}
              onChange={(e) => setClient(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-muted mb-1">Profil client</label>
            <Radio.Group
              value={typeClient}
              onChange={(e) => setTypeClient(e.target.value)}
              className="w-full flex"
              options={[
                { label: "Pro", value: "pro" },
                { label: "Particulier", value: "particulier" },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
          <div>
            <label className="block text-[12px] font-semibold text-muted mb-1">
              Quantité {uniteSac25 && estSac25 ? "(sacs de 25 kg)" : "(kg)"}
            </label>
            <InputNumber<number>
              size="large"
              min={1}
              className="!w-full"
              value={quantite}
              onChange={(v) => setQuantite(v ?? 1)}
            />
          </div>

          {estSac25 && (
            <Radio.Group
              value={uniteSac25 ? "sac" : "kg"}
              onChange={(e) => {
                const versSac = e.target.value === "sac";
                setUniteSac25(versSac);
                setQuantite(versSac ? Math.max(1, Math.round((quantite || 25) / 25)) : Math.max(1, (quantite || 1) * 25));
              }}
              optionType="button"
              size="large"
              options={[
                { label: "Sacs 25 kg", value: "sac" },
                { label: "En kg", value: "kg" },
              ]}
            />
          )}
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-muted mb-1">Note de livraison ou condition (optionnel)</label>
          <Input
            size="middle"
            placeholder="Ex. Enlèvement ferme jeudi matin"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="rounded-[var(--ork-use-radius-control)] bg-sunken p-3 flex items-center justify-between gap-2">
          <div className="text-[12.5px] text-muted">
            Total estimé ({formatNombre(quantiteKgEffective)} kg × {formatFcfa(prixActif)})
          </div>
          <div className="font-title font-bold text-[18px] text-foreground font-mono-numbers tabular-nums">
            {formatFcfa(totalFcfa)}
          </div>
        </div>

        {erreurBon && (
          <p className="m-0 text-[13px] text-[var(--cul-feu-orange-fg)]" role="alert">
            {erreurBon}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <Button type="primary" size="large" onClick={creerBon} className="flex-1">
            {modeBon === "devis" ? "Enregistrer le devis" : "Enregistrer la commande"}
          </Button>
          <Button size="large" icon={<CopyIcon className="w-4 h-4" />} onClick={copierRecap}>
            Copier
          </Button>
        </div>

        {messageAction && (
          <p className="m-0 text-[13px] text-t-brand font-medium" role="status">
            {messageAction}
          </p>
        )}
      </section>

      {/* Commandes liées */}
      <section aria-labelledby="titre-cmds-produit" className="flex flex-col gap-2">
        <h3 id="titre-cmds-produit" className="m-0 font-title text-[14px] font-bold text-foreground">
          Commandes liées ({commandesProduit.length})
        </h3>
        {commandesProduit.length === 0 ? (
          <p className="m-0 text-[13px] text-muted">Aucune commande enregistrée pour ce produit.</p>
        ) : (
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {commandesProduit.map((c) => (
              <li
                key={c.id}
                className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3 py-2.5 flex items-center justify-between gap-2 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="m-0 font-semibold text-foreground truncate">{c.client}</p>
                  <p className="m-0 text-[12px] text-muted">
                    {formatNombre(c.quantite_kg)} kg · {jourRelatif(c.jour)}
                  </p>
                </div>
                <span className="font-mono-numbers tabular-nums font-bold text-foreground shrink-0">
                  {formatFcfa(c.montant_fcfa)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function ProduitDrawer({
  produit,
  commandes,
  remisePct,
  enVitrine,
  onFermer,
  onEnregistrerPrix,
  onChangerRemise,
  onChangerEnVitrine,
  onAjouterBon,
}: ProduitDrawerProps) {
  return (
    <Drawer
      open={Boolean(produit)}
      onClose={onFermer}
      title={produit ? produit.titreCourt : "Fiche produit"}
      size="default"
      styles={{ wrapper: { maxWidth: "100vw", width: 520 } }}
    >
      {produit && (
        <ProduitDrawerContenu
          key={produit.produit.id}
          produit={produit}
          commandes={commandes}
          remisePct={remisePct}
          enVitrine={enVitrine}
          onEnregistrerPrix={onEnregistrerPrix}
          onChangerRemise={onChangerRemise}
          onChangerEnVitrine={onChangerEnVitrine}
          onAjouterBon={onAjouterBon}
        />
      )}
    </Drawer>
  );
}
