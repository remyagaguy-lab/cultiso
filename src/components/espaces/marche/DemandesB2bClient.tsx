"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Modal, Select } from "antd";
import {
  AddCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  DocumentTextIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa, type Membre } from "@/lib/demo";
import {
  ajouterDevisB2bLocal,
  majStatutDevisB2bLocal,
  marketplaceEffective,
  type DevisB2bLocal,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import { LISTE_PAYS_UEMOA } from "@/lib/marche/whatsapp-kit";
import type { PaysUemoa } from "@/lib/demo/marche-catalogue";

const CONTRATS_B2B_REFERENCE: readonly DevisB2bLocal[] = [
  {
    id: "b2b-demo-1",
    produitLibelle: "Tomates fraîches calibrées HORECA",
    typeDemande: "contrat_recurrent",
    quantiteParEcheance: 180,
    unite: "kg",
    frequence: "hebdomadaire",
    prixCibleFcfa: 520,
    fournisseurNom: "Coopérative Maraîchère d'Atakpamé",
    pays: "TG",
    statut: "active",
    creeLe: "2026-11-28T09:00:00Z",
  },
  {
    id: "b2b-demo-2",
    produitLibelle: "Poulets de chair abattus & conditionnés (chaîne froid)",
    typeDemande: "prevision_12_semaines",
    quantiteParEcheance: 350,
    unite: "kg",
    frequence: "bihebdomadaire",
    prixCibleFcfa: 2050,
    contreOffreFcfa: 2100,
    fournisseurNom: "Domaine de Kloto (Kpalimé)",
    pays: "TG",
    statut: "contre_offre",
    creeLe: "2026-12-01T14:20:00Z",
  },
  {
    id: "b2b-demo-3",
    produitLibelle: "Maïs grain sec (< 13 % humidité) pour provenderie",
    typeDemande: "prevision_12_semaines",
    quantiteParEcheance: 4000,
    unite: "kg",
    frequence: "mensuel",
    prixCibleFcfa: 270,
    fournisseurNom: "Provenderie du Mono · Cotonou",
    pays: "BJ",
    statut: "envoyee",
    creeLe: "2026-12-02T11:10:00Z",
  },
];

function DemandesB2bContenu({ membre }: { membre: Membre }) {
  void membre;
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const mLocale = marketplaceEffective(etatLocal);

  const [filtreType, setFiltreType] = useState<"tous" | DevisB2bLocal["typeDemande"]>("tous");
  const [modalOuvert, setModalOuvert] = useState(false);
  const [produitLibelle, setProduitLibelle] = useState("");
  const [typeDemande, setTypeDemande] = useState<DevisB2bLocal["typeDemande"]>("contrat_recurrent");
  const [quantite, setQuantite] = useState<number>(200);
  const [unite, setUnite] = useState("kg");
  const [frequence, setFrequence] = useState<DevisB2bLocal["frequence"]>("hebdomadaire");
  const [prixCible, setPrixCible] = useState<number>(550);
  const [fournisseurNom, setFournisseurNom] = useState("Domaine de Kloto");
  const [pays, setPays] = useState<PaysUemoa>("TG");

  const tous = useMemo(() => {
    const ajoutes = mLocale.devisB2bAjoutes ?? [];
    const idsAjoutes = new Set(ajoutes.map((d) => d.id));
    const liste = [...ajoutes, ...CONTRATS_B2B_REFERENCE.filter((d) => !idsAjoutes.has(d.id))];
    return filtreType === "tous" ? liste : liste.filter((d) => d.typeDemande === filtreType);
  }, [mLocale.devisB2bAjoutes, filtreType]);

  const previsions12Semaines = useMemo(
    () =>
      tous
        .filter((d) => d.typeDemande === "prevision_12_semaines" || d.typeDemande === "contrat_recurrent")
        .map((d) => {
          const multiplicateur =
            d.frequence === "hebdomadaire" ? 12 : d.frequence === "bihebdomadaire" ? 6 : 3;
          return {
            ...d,
            volume12Semaines: Math.round(d.quantiteParEcheance * multiplicateur),
          };
        }),
    [tous],
  );

  useEffect(() => {
    void appelApiMarche("/api/marche/devis-b2b", { requiertSession: true });
  }, []);

  function creerDemande() {
    if (!produitLibelle.trim()) return;
    const id = `b2b-${Date.now().toString(36)}`;
    modifier((e) =>
      ajouterDevisB2bLocal(e, {
        id,
        produitLibelle: produitLibelle.trim(),
        typeDemande,
        quantiteParEcheance: quantite,
        unite: unite.trim() || "kg",
        frequence,
        prixCibleFcfa: prixCible,
        fournisseurNom: fournisseurNom.trim() || "Fournisseurs vérifiés UEMOA",
        pays,
        statut: "envoyee",
        creeLe: new Date().toISOString(),
      }),
    );
    void appelApiMarche("/api/marche/devis-b2b", {
      method: "POST",
      requiertSession: true,
      body: {
        boutiqueId: "b-kloto-ferme",
        typeDemande,
        produitLibelle: produitLibelle.trim(),
        quantiteParEcheance: quantite,
        unite: unite.trim() || "kg",
        frequence,
        prixProposeFcfa: prixCible,
      },
    });
    setProduitLibelle("");
    setModalOuvert(false);
  }

  return (
    <PageEspace large>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <EnTeteEcran
          signature="B2B HORECA & Industries · Approvisionnements récurrents"
          titre="Devis B2B, Contrats récurrents & Prévisions 12 semaines"
          etat="Sécurisez vos livraisons hebdomadaires et partagez vos prévisions à 12 semaines avec les producteurs Cultiplan."
        />
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/marche/demandes" className="cul-focus cul-btn-secondary">
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Mur #JeCherche</span>
          </Link>
          <button
            type="button"
            onClick={() => setModalOuvert(true)}
            className="cul-focus cul-btn-primary"
          >
            <AddCircleIcon className="w-4 h-4" />
            <span>Nouveau devis / contrat B2B</span>
          </button>
        </div>
      </div>

      {/* Filtres */}
      <Carte className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "tous", label: "Tout voir" },
              { id: "contrat_recurrent", label: "Contrats récurrents HORECA" },
              { id: "prevision_12_semaines", label: "Prévisions 12 semaines" },
              { id: "devis_ponctuel", label: "Devis ponctuels" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={filtreType === t.id}
              onClick={() => setFiltreType(t.id)}
              className={`cul-focus min-h-9 px-3.5 rounded-full text-[12.5px] border cursor-pointer ${
                filtreType === t.id
                  ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand font-semibold"
                  : "bg-surface border-border text-muted hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <Link
          href="/projets"
          className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1"
        >
          <CalendarIcon className="w-4 h-4" />
          <span>Caler un cycle Cultiplan sur ces prévisions →</span>
        </Link>
      </Carte>

      {/* Liste devis & contrats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tous.map((d) => (
          <Carte key={d.id} className="p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-semibold text-t-brand uppercase tracking-wider">
                  {d.typeDemande === "contrat_recurrent"
                    ? "Contrat récurrent"
                    : d.typeDemande === "prevision_12_semaines"
                      ? "Prévision 12 sem."
                      : "Devis ponctuel"}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sunken border border-border text-foreground font-semibold capitalize">
                  {d.statut.replace("_", " ")}
                </span>
              </div>
              <h2 className="font-title font-bold text-[15.5px] text-foreground m-0">
                {d.produitLibelle}
              </h2>
              <div className="text-[12.5px] text-muted">{d.fournisseurNom}</div>
              <div className="text-[13px] font-semibold text-foreground tabular-nums">
                {d.quantiteParEcheance} {d.unite} · {d.frequence} · Cible {formatFcfa(d.prixCibleFcfa)}/
                {d.unite}
              </div>
              {d.contreOffreFcfa && (
                <div className="text-[12px] text-[var(--cul-amber-fg,#B45309)] font-semibold">
                  Contre-proposition vendeur : {formatFcfa(d.contreOffreFcfa)}/{d.unite}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-border/70 flex flex-wrap gap-2">
              {d.statut !== "active" && d.statut !== "acceptee" ? (
                <Button
                  type="primary"
                  size="small"
                  icon={<CheckCircleIcon className="w-3.5 h-3.5" />}
                  onClick={() => {
                    modifier((e) => majStatutDevisB2bLocal(e, d.id, "active"));
                    void appelApiMarche("/api/marche/devis-b2b", {
                      method: "PATCH",
                      requiertSession: true,
                      body: { id: d.id, statut: "active" },
                    });
                  }}
                >
                  Activer le contrat
                </Button>
              ) : (
                <span className="text-[12px] font-semibold text-t-brand inline-flex items-center gap-1">
                  <CheckCircleIcon className="w-4 h-4" />
                  Échéancier actif
                </span>
              )}
              <Link
                href="/marche/catalogue"
                className="text-[12px] font-semibold text-muted hover:text-foreground no-underline ml-auto"
              >
                Voir le catalogue
              </Link>
            </div>
          </Carte>
        ))}
      </div>

      {/* Tableau Prévisions 12 semaines (façon Consentio) */}
      <Carte className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <DocumentTextIcon className="w-5 h-5 text-t-brand" />
          <h2 className="font-title font-bold text-[16px] m-0">
            Demande prévisionnelle consolidée à 12 semaines (signal pour producteurs Cultiplan)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {previsions12Semaines.map((p) => (
            <div key={`prev-${p.id}`} className="rounded-xl bg-sunken/40 border border-border p-3 space-y-1">
              <div className="text-[12.5px] font-semibold text-foreground truncate">{p.produitLibelle}</div>
              <div className="font-title font-bold text-[18px] text-t-brand tabular-nums">
                {p.volume12Semaines.toLocaleString("fr-FR")} {p.unite}
              </div>
              <div className="text-[11.5px] text-muted">
                Sur 12 semaines ({p.frequence}) · Prix cible {formatFcfa(p.prixCibleFcfa)}/{p.unite}
              </div>
            </div>
          ))}
        </div>
      </Carte>

      <Modal
        title="Nouvelle demande de devis ou contrat récurrent B2B"
        open={modalOuvert}
        onCancel={() => setModalOuvert(false)}
        onOk={creerDemande}
        okText="Publier la demande B2B"
      >
        <div className="space-y-3 py-2">
          <div>
            <label className="block text-[12px] font-semibold mb-1">Produit &amp; spécifications</label>
            <Input
              value={produitLibelle}
              onChange={(e) => setProduitLibelle(e.target.value)}
              placeholder="Ex. 200 kg tomates fermes chaque semaine"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1">Type</label>
              <Select
                value={typeDemande}
                onChange={setTypeDemande}
                className="w-full"
                options={[
                  { label: "Contrat récurrent HORECA", value: "contrat_recurrent" },
                  { label: "Prévision 12 semaines", value: "prevision_12_semaines" },
                  { label: "Devis ponctuel", value: "devis_ponctuel" },
                ]}
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Fréquence</label>
              <Select
                value={frequence}
                onChange={setFrequence}
                className="w-full"
                options={[
                  { label: "Hebdomadaire", value: "hebdomadaire" },
                  { label: "Bi-hebdomadaire", value: "bihebdomadaire" },
                  { label: "Mensuel", value: "mensuel" },
                  { label: "Ponctuel", value: "ponctuel" },
                ]}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[12px] font-semibold mb-1">Quantité</label>
              <InputNumber min={1} value={quantite} onChange={(v) => setQuantite(Number(v ?? 1))} className="w-full" />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Unité</label>
              <Input value={unite} onChange={(e) => setUnite(e.target.value)} />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Prix cible (FCFA)</label>
              <InputNumber min={50} value={prixCible} onChange={(v) => setPrixCible(Number(v ?? 50))} className="w-full" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1">Fournisseur visé</label>
              <Input value={fournisseurNom} onChange={(e) => setFournisseurNom(e.target.value)} />
            </div>
            <div>
              <label className="block text-[12px] font-semibold mb-1">Pays</label>
              <Select
                value={pays}
                onChange={setPays}
                className="w-full"
                options={LISTE_PAYS_UEMOA.map((p) => ({ label: p.nom, value: p.code }))}
              />
            </div>
          </div>
        </div>
      </Modal>
    </PageEspace>
  );
}

export default function DemandesB2bClient() {
  return <SiDemo>{(membre) => <DemandesB2bContenu membre={membre} />}</SiDemo>;
}
