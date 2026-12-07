"use client";

import { useState } from "react";
import { Button, Drawer, Input, InputNumber, Select, Space, Switch } from "antd";
import { CheckCircleIcon, StarsIcon } from "@solar-icons/react/linear";
import {
  CATEGORIES_MARCHE,
  imagePourProduit,
  type CategorieMarcheId,
  type PaysUemoa,
} from "@/lib/demo/marche-catalogue";
import type { ProduitBoutiqueLocal } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { LISTE_PAYS_UEMOA, parserNoteRapideProduit } from "@/lib/marche/whatsapp-kit";

const EXEMPLES_NOTES_RAPIDES = [
  "120 poulets prêts vendredi à Agoè, 3500 FCFA",
  "2 tonnes maïs jaune sec à Bouaké 280 F/kg",
  "30 caisses tilapia frais à Cotonou 1850 FCFA",
  "15 sacs engrais NPK Lomé 24500 FCFA",
] as const;

export function NoteRapideImportModal({
  ouvert,
  onFermer,
  onPublier,
}: {
  ouvert: boolean;
  onFermer: () => void;
  onPublier: (prod: ProduitBoutiqueLocal) => void;
}) {
  const [noteBrute, setNoteBrute] = useState<string>(EXEMPLES_NOTES_RAPIDES[0]);
  const [libelle, setLibelle] = useState<string>("120 poulets prêts vendredi à Agoè");
  const [categorie, setCategorie] = useState<Exclude<CategorieMarcheId, "toutes">>("elevage");
  const [pays, setPays] = useState<PaysUemoa>("TG");
  const [ville, setVille] = useState<string>("Lomé · Agoè");
  const [stockKg, setStockKg] = useState<number>(240);
  const [prixKg, setPrixKg] = useState<number>(3500);
  const [prixHorecaKg, setPrixHorecaKg] = useState<number>(3250);
  const [prixGrosKg, setPrixGrosKg] = useState<number>(3050);
  const [delai, setDelai] = useState<string>("Prêt vendredi");
  const [poidsVariable, setPoidsVariable] = useState<boolean>(true);
  const [enVitrine, setEnVitrine] = useState<boolean>(true);
  const [resumeAnalyse, setResumeAnalyse] = useState<string>(
    "Modifiez librement les champs extraits avant publication en boutique.",
  );

  function analyserTexte(texte: string) {
    setNoteBrute(texte);
    if (!texte.trim()) return;
    const res = parserNoteRapideProduit(texte);
    setLibelle(res.libelle);
    setCategorie(res.categorie);
    setPays(res.pays);
    setVille(res.ville);
    setStockKg(res.stockKg);
    setPrixKg(res.prixFcfaKg);
    setPrixHorecaKg(Math.max(50, Math.round(res.prixFcfaKg * 0.93)));
    setPrixGrosKg(Math.max(50, Math.round(res.prixFcfaKg * 0.87)));
    setDelai(res.delaiLivraison);
    setPoidsVariable(res.poidsVariable);
    setResumeAnalyse(res.resumeAnalyse);
  }

  function validerPublication() {
    if (!libelle.trim()) return;
    onPublier({
      id: nouvelId("prod-note"),
      libelle: libelle.trim(),
      categorie,
      description: `${noteBrute.trim()} · Saisie rapide Point B (${ville}).`,
      image: imagePourProduit(libelle),
      stock_kg: Math.max(1, stockKg),
      prix_fcfa_kg: Math.max(50, prixKg),
      prixHorecaFcfaKg: prixHorecaKg > 0 ? prixHorecaKg : undefined,
      prixGrosFcfaKg: prixGrosKg > 0 ? prixGrosKg : undefined,
      pays,
      ville: ville.trim() || "Lomé",
      poidsVariable,
      delaiLivraison: delai.trim() || "Livraison 24–48 h",
      enVitrine,
      creeLe: new Date().toISOString(),
    });
  }

  return (
    <Drawer
      title="Capture rapide (Note vocale / WhatsApp)"
      open={ouvert}
      onClose={onFermer}
      size={580}
      styles={{ wrapper: { maxWidth: "100vw" } }}
      destroyOnHidden
    >
      <div className="space-y-4 pb-4">
        <div className="rounded-[14px] border border-border bg-sunken/50 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-t-brand">
            <StarsIcon className="w-4 h-4 shrink-0" />
            <span>Publiez un lot en 10 secondes depuis une note vocale ou WhatsApp</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXEMPLES_NOTES_RAPIDES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => analyserTexte(ex)}
                className="cul-focus text-left text-[11.5px] px-2.5 py-1 rounded-full border border-border bg-surface hover:bg-sunken text-muted hover:text-foreground cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="note-rapide-textarea"
            className="block text-[12.5px] font-semibold text-foreground"
          >
            Message WhatsApp ou transcription vocale
          </label>
          <Input.TextArea
            id="note-rapide-textarea"
            rows={3}
            value={noteBrute}
            onChange={(e) => setNoteBrute(e.target.value)}
            placeholder="Ex. 120 poulets prêts vendredi à Agoè, 3500 FCFA"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button onClick={() => analyserTexte(noteBrute)} className="font-semibold">
              Extraire la fiche produit
            </Button>
            <span
              role="status"
              aria-live="polite"
              className="text-[12px] text-t-brand font-medium inline-flex items-center gap-1"
            >
              <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{resumeAnalyse}</span>
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="note-rapide-titre"
              className="block text-[12px] font-semibold text-foreground mb-1"
            >
              Titre de l&apos;offre
            </label>
            <Input
              id="note-rapide-titre"
              size="large"
              value={libelle}
              onChange={(e) => setLibelle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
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
            <label className="block text-[12px] font-semibold text-foreground mb-1">Pays</label>
            <Select
              size="large"
              className="w-full"
              value={pays}
              onChange={(v) => setPays(v as PaysUemoa)}
              options={LISTE_PAYS_UEMOA.map((p) => ({ label: p.nom, value: p.code }))}
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Ville / Quartier
            </label>
            <Input size="large" value={ville} onChange={(e) => setVille(e.target.value)} />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Délai &amp; disponibilité
            </label>
            <Input size="large" value={delai} onChange={(e) => setDelai(e.target.value)} />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Volume estimé
            </label>
            <Space.Compact className="w-full">
              <InputNumber
                size="large"
                min={1}
                className="w-full"
                value={stockKg}
                onChange={(v) => setStockKg(Number(v ?? 50))}
              />
              <span className="px-2.5 inline-flex items-center border border-l-0 border-border rounded-r-control bg-sunken text-[12px] text-muted">
                kg
              </span>
            </Space.Compact>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Tarif Détail (FCFA/kg)
            </label>
            <InputNumber
              size="large"
              min={50}
              className="w-full"
              value={prixKg}
              onChange={(v) => setPrixKg(Number(v ?? 500))}
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Tarif HORECA récurrent
            </label>
            <InputNumber
              size="large"
              min={50}
              className="w-full"
              value={prixHorecaKg}
              onChange={(v) => setPrixHorecaKg(Number(v ?? 450))}
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-foreground mb-1">
              Tarif Gros / Enlèvement
            </label>
            <InputNumber
              size="large"
              min={50}
              className="w-full"
              value={prixGrosKg}
              onChange={(v) => setPrixGrosKg(Number(v ?? 400))}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="p-3 rounded-[12px] border border-border bg-sunken/50 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                Poids variable (confirmation balance avant paiement)
              </div>
              <div className="text-[11.5px] text-muted">
                Recommandé pour volailles vives, poissons ou régimes en vrac.
              </div>
            </div>
            <Switch checked={poidsVariable} onChange={setPoidsVariable} />
          </div>

          <div className="p-3 rounded-[12px] border border-border bg-sunken/50 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                Publier immédiatement sur la Place de marché
              </div>
              <div className="text-[11.5px] text-muted">
                Rendra aussi le lot prêt pour le Kit WhatsApp &amp; Prompt Affiche Pro.
              </div>
            </div>
            <Switch checked={enVitrine} onChange={setEnVitrine} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button size="large" onClick={onFermer}>
            Annuler
          </Button>
          <Button
            type="primary"
            size="large"
            disabled={!libelle.trim()}
            onClick={validerPublication}
            className="font-semibold"
          >
            Publier le lot extrait
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
