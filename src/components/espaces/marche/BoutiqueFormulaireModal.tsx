"use client";

import React, { useState } from "react";
import { Button, Drawer, Input, InputNumber, Select, Space, Switch } from "antd";
import {
  CheckCircleIcon,
  ClockCircleIcon,
  DangerTriangleIcon,
} from "@solar-icons/react/linear";
import type { ProduitBoutiqueEnrichi } from "@/lib/demo/marche";
import {
  CATEGORIES_MARCHE,
  GALERIE_IMAGES_DISPONIBLES,
  type CategorieMarcheId,
} from "@/lib/demo/marche-catalogue";
import type { ProduitBoutiqueLocal } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";

const ETAPES_CMD = ["Reçue", "Confirmée", "Livrée", "Recette"] as const;

export function BadgeDisponibilite({
  statut,
  jours,
}: {
  statut: ProduitBoutiqueEnrichi["statutDisponibilite"];
  jours?: number;
}) {
  if (statut === "en_stock") {
    return (
      <span className="cul-pastille cul-teinte-vert">
        <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>En stock</span>
      </span>
    );
  }
  if (statut === "stock_bas") {
    return (
      <span className="cul-pastille cul-teinte-orange">
        <DangerTriangleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Stock bas</span>
      </span>
    );
  }
  if (statut === "epuise") {
    return (
      <span className="cul-pastille cul-teinte-rouge">
        <span>Épuisé</span>
      </span>
    );
  }
  return (
    <span className="cul-pastille cul-teinte-estimation">
      <ClockCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{jours !== undefined ? `Récolte J+${jours}` : "À venir"}</span>
    </span>
  );
}

export function StepperCommandeVendeur({ etapeIndex }: { etapeIndex: number }) {
  return (
    <ol
      className="m-0 p-0 list-none grid grid-cols-4 gap-1.5"
      aria-label="Avancement de la commande"
    >
      {ETAPES_CMD.map((label, idx) => {
        const atteint = idx <= etapeIndex;
        const courant = idx === etapeIndex;
        return (
          <li key={label} className="flex flex-col gap-1 min-w-0">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                atteint ? "bg-[var(--cul-brand-solid)]" : "bg-sunken border border-border/60"
              }`}
            />
            <span
              className={`text-[11px] leading-4 truncate ${
                courant
                  ? "font-bold text-t-brand"
                  : atteint
                    ? "font-semibold text-foreground"
                    : "text-muted"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function FormulaireNouveauProduit({
  onPublier,
  onAnnuler,
}: {
  onPublier: (p: ProduitBoutiqueLocal) => void;
  onAnnuler: () => void;
}) {
  const [libelle, setLibelle] = useState("");
  const [categorie, setCategorie] = useState<Exclude<CategorieMarcheId, "toutes">>("legumes");
  const [image, setImage] = useState(GALERIE_IMAGES_DISPONIBLES[1].value);
  const [prixKg, setPrixKg] = useState<number>(450);
  const [stockKg, setStockKg] = useState<number>(80);
  const [remisePct, setRemisePct] = useState<number>(0);
  const [delai, setDelai] = useState("Livraison 24–48 h");
  const [description, setDescription] = useState(
    "Lot frais récolté et trié sur notre exploitation du Domaine de Kloto.",
  );
  const [poidsVariable, setPoidsVariable] = useState(false);
  const [chaineFroid, setChaineFroid] = useState(false);
  const [substanceActive, setSubstanceActive] = useState("");
  const [darJours, setDarJours] = useState<number | null>(null);
  const [consigneLibelle, setConsigneLibelle] = useState("");
  const [consigneFcfa, setConsigneFcfa] = useState<number>(0);
  const [enVitrine, setEnVitrine] = useState(true);

  function soumettre() {
    if (!libelle.trim()) return;
    onPublier({
      id: nouvelId("prod-boutique"),
      libelle: libelle.trim(),
      categorie,
      description: description.trim() || "Lot frais disponible en circuit direct.",
      image,
      stock_kg: Math.max(1, stockKg),
      prix_fcfa_kg: Math.max(50, prixKg),
      remise_pct: remisePct > 0 ? remisePct : undefined,
      delaiLivraison: delai,
      poidsVariable,
      chaineFroid,
      substanceActive: substanceActive.trim() || undefined,
      darJours: darJours ?? undefined,
      consigneLibelle: consigneLibelle.trim() || undefined,
      consigneFcfa: consigneFcfa > 0 ? consigneFcfa : undefined,
      enVitrine,
      creeLe: new Date().toISOString(),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-[12.5px] font-semibold text-foreground mb-1">
          Nom du produit / lot
        </label>
        <Input
          size="large"
          value={libelle}
          onChange={(e) => setLibelle(e.target.value)}
          placeholder="Ex. Ananas Pain de Sucre bio, Tomates cerises…"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[12.5px] font-semibold text-foreground mb-1">
            Rayon / Catégorie
          </label>
          <Select
            size="large"
            className="w-full"
            value={categorie}
            onChange={(v) => setCategorie(v as Exclude<CategorieMarcheId, "toutes">)}
            options={CATEGORIES_MARCHE.filter((c) => c.id !== "toutes").map((c) => ({
              label: c.libelle,
              value: c.id,
            }))}
          />
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-foreground mb-1">
            Délai d&apos;expédition
          </label>
          <Select
            size="large"
            className="w-full"
            value={delai}
            onChange={setDelai}
            options={[
              { label: "Livraison 24 h", value: "Livraison 24 h" },
              { label: "Livraison 24–48 h", value: "Livraison 24–48 h" },
              { label: "Expédition sous 72 h", value: "Expédition sous 72 h" },
            ]}
          />
        </div>
      </div>

      <div>
        <label className="block text-[12.5px] font-semibold text-foreground mb-1.5">
          Photo du produit (galerie vérifiée)
        </label>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
          {GALERIE_IMAGES_DISPONIBLES.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => setImage(g.value)}
              title={g.label}
              className={`cul-focus rounded-[10px] overflow-hidden border-2 aspect-square cursor-pointer p-0 ${
                image === g.value
                  ? "border-[var(--cul-brand-solid)] opacity-100"
                  : "border-border opacity-75 hover:opacity-100"
              }`}
            >
              <img src={g.value} alt={g.label} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[12.5px] font-semibold text-foreground mb-1">
            Tarif unitaire
          </label>
          <Space.Compact className="w-full">
            <InputNumber
              size="large"
              className="w-full"
              min={50}
              step={25}
              value={prixKg}
              onChange={(v) => setPrixKg(Number(v ?? 450))}
            />
            <span className="px-2.5 inline-flex items-center border border-l-0 border-border rounded-r-control bg-sunken text-[12px] text-muted">
              F/kg
            </span>
          </Space.Compact>
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-foreground mb-1">
            Stock disponible
          </label>
          <Space.Compact className="w-full">
            <InputNumber
              size="large"
              className="w-full"
              min={1}
              step={10}
              value={stockKg}
              onChange={(v) => setStockKg(Number(v ?? 50))}
            />
            <span className="px-2.5 inline-flex items-center border border-l-0 border-border rounded-r-control bg-sunken text-[12px] text-muted">
              kg
            </span>
          </Space.Compact>
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-foreground mb-1">
            Remise promo
          </label>
          <Select
            size="large"
            className="w-full"
            value={remisePct}
            onChange={setRemisePct}
            options={[
              { label: "Aucune (0%)", value: 0 },
              { label: "-5 %", value: 5 },
              { label: "-10 %", value: 10 },
              { label: "-15 %", value: 15 },
              { label: "-20 %", value: 20 },
            ]}
          />
        </div>
      </div>

      <div>
        <label className="block text-[12.5px] font-semibold text-foreground mb-1">
          Description commerciale
        </label>
        <Input.TextArea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {/* Options polymorphes métier (Poids variable, Froid, DAR phyto/véto, Consigne) */}
      <div className="p-3.5 rounded-[12px] border border-border bg-sunken/30 space-y-3">
        <div className="text-[12px] font-bold uppercase tracking-wider text-muted">
          Options métier &amp; conformité (facultatif)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
          <label className="flex items-center justify-between gap-2 rounded-lg bg-surface border border-border px-3 py-2">
            <span>Poids variable (pesée avant paiement)</span>
            <Switch size="small" checked={poidsVariable} onChange={setPoidsVariable} />
          </label>
          <label className="flex items-center justify-between gap-2 rounded-lg bg-surface border border-border px-3 py-2">
            <span>Chaîne du froid requise (+4 °C)</span>
            <Switch size="small" checked={chaineFroid} onChange={setChaineFroid} />
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Input
            value={substanceActive}
            onChange={(e) => setSubstanceActive(e.target.value)}
            placeholder="Substance active / souche (si intrant ou véto)"
          />
          <InputNumber
            min={0}
            value={darJours}
            onChange={(v) => setDarJours(v === null ? null : Number(v))}
            placeholder="DAR en jours (si phyto/véto)"
            className="w-full"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Input
            value={consigneLibelle}
            onChange={(e) => setConsigneLibelle(e.target.value)}
            placeholder="Emballage consigné (ex. Caisse plastique 25 kg)"
          />
          <InputNumber
            min={0}
            step={500}
            value={consigneFcfa}
            onChange={(v) => setConsigneFcfa(Number(v ?? 0))}
            placeholder="Montant consigne (FCFA)"
            className="w-full"
          />
        </div>
      </div>

      <div className="p-3.5 rounded-[12px] border border-border bg-sunken/50 flex items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-foreground">
            Publier immédiatement sur la Place de marché
          </div>
          <div className="text-[12px] text-muted">
            Le lot sera visible côté acheteurs avec ses conditionnements 5 kg et 25 kg.
          </div>
        </div>
        <Switch checked={enVitrine} onChange={setEnVitrine} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button size="large" onClick={onAnnuler}>
          Annuler
        </Button>
        <Button
          type="primary"
          size="large"
          disabled={!libelle.trim()}
          onClick={soumettre}
          className="font-semibold"
        >
          Mettre en vente
        </Button>
      </div>
    </div>
  );
}

export function DrawerNouveauProduitBoutique({
  ouvert,
  onFermer,
  onPublier,
}: {
  ouvert: boolean;
  onFermer: () => void;
  onPublier: (prod: ProduitBoutiqueLocal) => void;
}) {
  return (
    <Drawer
      title="Mettre un nouveau produit en vente"
      open={ouvert}
      onClose={onFermer}
      size={560}
      destroyOnHidden
    >
      {ouvert && (
        <FormulaireNouveauProduit
          key="nouveau-produit"
          onAnnuler={onFermer}
          onPublier={onPublier}
        />
      )}
    </Drawer>
  );
}
