"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Select } from "antd";
import {
  CheckCircleIcon,
  DangerTriangleIcon,
  ShieldCheckIcon,
  StarsIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { DEMO, formatFcfa, type Membre } from "@/lib/demo";
import { majDecisionAdminLocal, marketplaceEffective } from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import { parserNoteRapideProduit } from "@/lib/marche/whatsapp-kit";

interface DossierValidation {
  id: string;
  nom: string;
  type: string;
  pays: string;
  piece: string;
  statut: "en_attente" | "approuve" | "rejete";
  estBoutiqueLocale?: boolean;
}

interface LitigeAdmin {
  id: string;
  reference: string;
  motif: string;
  montantSequestreFcfa: number;
  acheteur: string;
  vendeur: string;
  statut: "ouvert" | "libere_vendeur" | "rembourse_acheteur";
}

const VALIDATIONS_INITIALES: readonly DossierValidation[] = [
  {
    id: "val-1",
    nom: "Pharmacie Véto du Mono",
    type: "A2 · Pharmacie Vétérinaire (F3)",
    pays: "TG",
    piece: "Agrément DSV #TG-2026-441",
    statut: "en_attente",
  },
  {
    id: "val-2",
    nom: "Agro-Intrants Kloto",
    type: "A1 · Distributeur Phyto (F3)",
    pays: "TG",
    piece: "Licence Phyto #DRA-2025-118",
    statut: "en_attente",
  },
  {
    id: "val-3",
    nom: "Koffi Transport Froid",
    type: "D3 · Livreur Chaîne Froid",
    pays: "BJ",
    piece: "Permis C + Carte grise camion froid",
    statut: "approuve",
  },
];

const LITIGES_INITIAUX: readonly LitigeAdmin[] = [
  {
    id: "lit-1",
    reference: "#CLT-2026-079",
    motif: "Écart pesée (48 kg au lieu de 50 kg)",
    montantSequestreFcfa: 64000,
    acheteur: "Hôtel Évasion · Lomé",
    vendeur: "Ferme Avicole Agoè",
    statut: "ouvert",
  },
];

function AdminMarcheContenu({ membre }: { membre: Membre }) {
  void membre;
  const { entrepriseCourante, etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const mLocale = marketplaceEffective(etatLocal);

  const [onglet, setOnglet] = useState<
    "controle" | "validations" | "litiges" | "prix" | "finance_ia"
  >("controle");
  const [trocIntrantsFcfa, setTrocIntrantsFcfa] = useState<number>(250000);
  const [prixRecolteKg, setPrixRecolteKg] = useState<number>(280);
  const [dossierCreditGenere, setDossierCreditGenere] = useState(false);
  const [synchroApiInfo, setSynchroApiInfo] = useState<string | null>(null);

  useEffect(() => {
    void appelApiMarche("/api/marche/admin", { requiertSession: true }).then((res) => {
      if (res.ok && res.data && (res.data as { source?: string }).source === "supabase") {
        setSynchroApiInfo("Synchronisé avec les files KYC / litiges Supabase.");
      }
    });
  }, []);

  const prixProposesAModerer = useMemo(() => {
    const statuts = mLocale.adminPrixStatuts ?? {};
    const locaux = (etatLocal.prix ?? []).map((p) => ({
      id: p.id,
      produit: p.produit,
      prixFcfaKg: p.prixFcfaKg,
      referenceFcfaKg: p.referenceFcfaKg,
      origine: "Terrain appareil",
      statut: statuts[p.id] ?? p.statut,
    }));
    const demoPrix = (DEMO.marche.prix_terrain_proposes ?? []).map((s, idx) => {
      const id = `ref-prix-${idx}`;
      return {
        id,
        produit: s.produit,
        prixFcfaKg: s.prix_entreprise_fcfa_kg,
        referenceFcfaKg: s.prix_reference_fcfa_kg,
        origine: "Suggestion terrain",
        statut: statuts[id] ?? ("en_attente_validation" as const),
      };
    });
    return [...locaux, ...demoPrix];
  }, [etatLocal.prix, mLocale.adminPrixStatuts]);

  function envoyerDecisionServeur(
    type: "validation_f3" | "litige" | "prix_observatoire",
    cibleId: string,
    statut: string,
    decisionAdmin?: string,
  ) {
    void appelApiMarche("/api/marche/admin", {
      method: "PATCH",
      requiertSession: true,
      body: { type, cibleId, statut, decisionAdmin },
    });
  }

  const [langueAgent, setLangueAgent] = useState("Français");
  const [messageBrut, setMessageBrut] = useState("150 poulets prêts vendredi à Agoè, 3500 FCFA");
  const analyseOrder = parserNoteRapideProduit(messageBrut);

  // Agrégation dynamique des validations F3 (file base + dossier soumis dans Ma boutique)
  const validations = useMemo<DossierValidation[]>(() => {
    const decisions = mLocale.adminValidations ?? {};
    const liste: DossierValidation[] = VALIDATIONS_INITIALES.map((v) => ({
      ...v,
      statut: decisions[v.id] ?? v.statut,
    }));

    const pro = mLocale.boutiqueProConfig;
    if (pro && (pro.agrementF3Numero || pro.agrementF3Statut !== "non_requis")) {
      liste.unshift({
        id: "val-boutique-locale",
        nom: entrepriseCourante.entreprise.nom,
        type: "Boutique connectée · Dossier KYC & F3",
        pays: "TG",
        piece: pro.agrementF3Numero || "Dossier F3 en attente",
        statut:
          decisions["val-boutique-locale"] ??
          (pro.agrementF3Statut === "homologue" ? "approuve" : "en_attente"),
        estBoutiqueLocale: true,
      });
    }
    return liste;
  }, [mLocale.adminValidations, mLocale.boutiqueProConfig, entrepriseCourante.entreprise.nom]);

  // Agrégation dynamique des litiges (file base + litiges réels ouverts depuis /marche/commandes)
  const litiges = useMemo<LitigeAdmin[]>(() => {
    const decisions = mLocale.adminLitiges ?? {};
    const reels: LitigeAdmin[] = Object.values(mLocale.receptionsConfirmees ?? {})
      .filter((r) => Boolean(r.litigeMotif))
      .map((r) => ({
        id: `lit-rec-${r.commandeId}`,
        reference: r.commandeId,
        motif: `${r.litigeMotif} — ${r.litigeDescription || "signalé à la réception"}`,
        montantSequestreFcfa: 68000,
        acheteur: entrepriseCourante.entreprise.nom,
        vendeur: "Fournisseur Marché",
        statut: decisions[`lit-rec-${r.commandeId}`] ?? "ouvert",
      }));

    return [
      ...reels,
      ...LITIGES_INITIAUX.map((l) => ({ ...l, statut: decisions[l.id] ?? l.statut })),
    ];
  }, [mLocale.adminLitiges, mLocale.receptionsConfirmees, entrepriseCourante.entreprise.nom]);

  const incidentsFlotte = mLocale.livreurIncidents ?? [];

  return (
    <PageEspace large>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <EnTeteEcran
          signature="Administration Plateforme · Gouvernance, Conformité & IA"
          titre="Tour de contrôle Marché Cultiso"
          etat="Supervisez les agréments F3, le séquestre, la flotte, les prix terrain, le crédit/troc et l'automatisation WhatsApp."
        />
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href="/livreur" className="cul-focus cul-btn-secondary">
            <span>Flotte Livreur</span>
          </Link>
          <Link href="/stockage" className="cul-focus cul-btn-secondary">
            <span>Stockage Cultistock</span>
          </Link>
        </div>
      </div>

      {/* Navigation 5 onglets */}
      {synchroApiInfo && (
        <div className="rounded-xl border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/40 px-3.5 py-2 text-[12px] text-t-brand font-semibold">
          {synchroApiInfo}
        </div>
      )}
      <Carte className="p-2.5 flex flex-wrap gap-1.5">
        {(
          [
            { id: "controle", label: `Tour de contrôle (${incidentsFlotte.length} incident(s))` },
            {
              id: "validations",
              label: `Validations KYC & F3 (${validations.filter((v) => v.statut === "en_attente").length})`,
            },
            {
              id: "litiges",
              label: `Arbitrage Litiges & Séquestre (${litiges.filter((l) => l.statut === "ouvert").length})`,
            },
            {
              id: "prix",
              label: `Modération Prix (${prixProposesAModerer.filter((p) => p.statut === "en_attente_validation").length})`,
            },
            { id: "finance_ia", label: "Crédit IMF, Troc & OrderAgent IA" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={onglet === t.id}
            onClick={() => setOnglet(t.id)}
            className={`cul-focus min-h-10 px-3.5 rounded-full text-[13px] border cursor-pointer ${
              onglet === t.id
                ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand font-semibold"
                : "bg-surface border-border text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </Carte>

      {onglet === "controle" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Carte className="p-4 space-y-1">
              <div className="text-[12px] text-muted">GMV piloté (démo mensuelle)</div>
              <div className="font-title font-bold text-[20px] text-foreground tabular-nums">
                {formatFcfa(4850000)}
              </div>
              <div className="text-[11.5px] text-t-brand">Asset-light · 0 stock propre</div>
            </Carte>
            <Carte className="p-4 space-y-1">
              <div className="text-[12px] text-muted">Séquestre actif</div>
              <div className="font-title font-bold text-[20px] text-t-brand tabular-nums">
                {formatFcfa(620000)}
              </div>
              <div className="text-[11.5px] text-muted">Suivi litiges &amp; OTP temps réel</div>
            </Carte>
            <Carte className="p-4 space-y-1">
              <div className="text-[12px] text-muted">Incidents flotte signalés</div>
              <div className="font-title font-bold text-[20px] text-foreground tabular-nums">
                {incidentsFlotte.length}
              </div>
              <div className="text-[11.5px] text-muted">Remontés en direct depuis /livreur</div>
            </Carte>
            <Carte className="p-4 space-y-1">
              <div className="text-[12px] text-muted">Observatoire des prix</div>
              <div className="font-title font-bold text-[20px] text-foreground tabular-nums">Actif</div>
              <Link href="/marche/prix" className="text-[12px] font-semibold text-t-brand no-underline hover:underline">
                Modérer les relevés →
              </Link>
            </Carte>
          </div>

          {incidentsFlotte.length > 0 && (
            <Carte className="p-4 space-y-2 border-amber-300 bg-amber-50/40">
              <div className="font-title font-bold text-[14.5px] text-foreground">
                Alertes incidents livreurs à traiter
              </div>
              {incidentsFlotte.map((inc) => (
                <div key={inc.id} className="text-[12.5px] flex justify-between gap-2">
                  <span>
                    <strong>{inc.reference}</strong> : {inc.note}
                  </span>
                  <span className="text-muted">{inc.date}</span>
                </div>
              ))}
            </Carte>
          )}

          <Carte className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <WheelIcon className="w-5 h-5 text-t-brand" />
              <div>
                <div className="font-title font-bold text-[15px]">Supervision Flotte &amp; Dispatch</div>
                <div className="text-[12.5px] text-muted">
                  Réaffectez les courses en cas d&apos;incident route ou de rupture chaîne du froid.
                </div>
              </div>
            </div>
            <Link href="/livreur" className="cul-focus cul-btn-primary no-underline">
              Ouvrir la tour de dispatch Livreur
            </Link>
          </Carte>
        </div>
      )}

      {onglet === "validations" && (
        <div className="space-y-3">
          {validations.map((v) => (
            <Carte key={v.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="w-4.5 h-4.5 text-t-brand" />
                  <strong className="text-[15px] text-foreground">{v.nom}</strong>
                  <span className="text-[12px] text-muted">({v.pays})</span>
                </div>
                <div className="text-[12.5px] text-muted">
                  {v.type} · Pièce : <strong className="text-foreground">{v.piece}</strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {v.statut === "en_attente" ? (
                  <>
                    <Button
                      type="primary"
                      onClick={() => {
                        modifier((e) =>
                          majDecisionAdminLocal(e, {
                            validationId: v.id,
                            decisionValidation: "approuve",
                            synchroniserBoutiqueF3: Boolean(v.estBoutiqueLocale),
                          }),
                        );
                        envoyerDecisionServeur("validation_f3", v.id, "approuve");
                      }}
                    >
                      Approuver F3 / KYC
                    </Button>
                    <Button
                      danger
                      onClick={() => {
                        modifier((e) =>
                          majDecisionAdminLocal(e, {
                            validationId: v.id,
                            decisionValidation: "rejete",
                          }),
                        );
                        envoyerDecisionServeur("validation_f3", v.id, "rejete");
                      }}
                    >
                      Rejeter
                    </Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-t-brand capitalize">
                    <CheckCircleIcon className="w-4 h-4" />
                    {v.statut}
                  </span>
                )}
              </div>
            </Carte>
          ))}
        </div>
      )}

      {onglet === "litiges" && (
        <div className="space-y-3">
          {litiges.map((l) => (
            <Carte key={l.id} className="p-4 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div className="flex items-center gap-2">
                  <DangerTriangleIcon className="w-5 h-5 text-[var(--cul-amber-fg,#B45309)]" />
                  <strong className="font-mono-numbers">{l.reference}</strong>
                  <span className="text-muted text-[13px]">· {l.motif}</span>
                </div>
                <strong className="text-t-brand font-mono-numbers">
                  Séquestre : {formatFcfa(l.montantSequestreFcfa)}
                </strong>
              </div>
              <div className="text-[12.5px] text-muted">
                Acheteur : <strong className="text-foreground">{l.acheteur}</strong> · Vendeur :{" "}
                <strong className="text-foreground">{l.vendeur}</strong>
              </div>
              {l.statut === "ouvert" ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="primary"
                    onClick={() => {
                      modifier((e) =>
                        majDecisionAdminLocal(e, {
                          litigeId: l.id,
                          decisionLitige: "libere_vendeur",
                        }),
                      );
                      envoyerDecisionServeur("litige", l.id, "rejete", "Libéré au vendeur par l'administrateur.");
                    }}
                  >
                    Libérer au vendeur
                  </Button>
                  <Button
                    onClick={() => {
                      modifier((e) =>
                        majDecisionAdminLocal(e, {
                          litigeId: l.id,
                          decisionLitige: "rembourse_acheteur",
                        }),
                      );
                      envoyerDecisionServeur(
                        "litige",
                        l.id,
                        "resolu_remboursement",
                        "Remboursement acheteur validé.",
                      );
                    }}
                  >
                    Rembourser l&apos;acheteur
                  </Button>
                </div>
              ) : (
                <div className="text-[12.5px] font-semibold text-t-brand">
                  Décision appliquée : {l.statut.replace(/_/g, " ")}
                </div>
              )}
            </Carte>
          ))}
        </div>
      )}

      {onglet === "prix" && (
        <div className="space-y-3">
          {prixProposesAModerer.map((p) => {
            const ecartPct = Math.round(((p.prixFcfaKg - p.referenceFcfaKg) / p.referenceFcfaKg) * 100);
            return (
              <Carte key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <strong className="text-[15px] text-foreground">{p.produit}</strong>
                    <span className="text-[12px] text-muted">· {p.origine}</span>
                  </div>
                  <div className="text-[12.5px] text-muted tabular-nums">
                    Proposé : <strong className="text-foreground">{formatFcfa(p.prixFcfaKg)} / kg</strong> ·
                    Référence : {formatFcfa(p.referenceFcfaKg)} / kg ({ecartPct >= 0 ? "+" : ""}
                    {ecartPct} %)
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {p.statut === "en_attente_validation" ? (
                    <>
                      <Button
                        type="primary"
                        onClick={() => {
                          modifier((e) =>
                            majDecisionAdminLocal(e, {
                              prixId: p.id,
                              decisionPrix: "approuve",
                            }),
                          );
                          envoyerDecisionServeur("prix_observatoire", p.id, "approuve");
                        }}
                      >
                        Publier à l&apos;observatoire
                      </Button>
                      <Button
                        danger
                        onClick={() => {
                          modifier((e) =>
                            majDecisionAdminLocal(e, {
                              prixId: p.id,
                              decisionPrix: "rejete",
                            }),
                          );
                          envoyerDecisionServeur("prix_observatoire", p.id, "rejete");
                        }}
                      >
                        Écarter
                      </Button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-t-brand">
                      <CheckCircleIcon className="w-4 h-4" />
                      {p.statut === "approuve" ? "Publié" : "Écarté"}
                    </span>
                  )}
                </div>
              </Carte>
            );
          })}
        </div>
      )}

      {onglet === "finance_ia" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Carte className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <WalletMoneyIcon className="w-5 h-5 text-t-brand" />
              <h2 className="font-title font-bold text-[15.5px] m-0">
                Financement IMF &amp; Troc Intrants ↔ Récoltes (Barter)
              </h2>
            </div>
            <p className="text-[12.5px] text-muted m-0">
              Cultiso exporte un dossier scoré vers les banques/IMF ou calcule l&apos;équivalence troc sans porter le risque sur bilan.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="text-[11.5px] text-muted block mb-1">Pack intrants (FCFA)</span>
                <InputNumber
                  min={10000}
                  value={trocIntrantsFcfa}
                  onChange={(v) => setTrocIntrantsFcfa(Number(v ?? 10000))}
                  className="w-full"
                />
              </div>
              <div>
                <span className="text-[11.5px] text-muted block mb-1">Prix grain garanti (FCFA/kg)</span>
                <InputNumber
                  min={50}
                  value={prixRecolteKg}
                  onChange={(v) => setPrixRecolteKg(Number(v ?? 50))}
                  className="w-full"
                />
              </div>
            </div>
            <div className="rounded-xl bg-sunken/50 border border-border p-3 text-[13px]">
              Équivalence troc à la récolte :{" "}
              <strong className="text-t-brand">
                {Math.ceil(trocIntrantsFcfa / Math.max(1, prixRecolteKg))} kg de récolte
              </strong>
            </div>
            <Button type="primary" onClick={() => setDossierCreditGenere(true)}>
              Générer le dossier scoring IMF (Cultiplan + Marché)
            </Button>
            {dossierCreditGenere && (
              <div className="text-[12px] text-t-brand font-semibold">
                Dossier bancable prêt ({mLocale.stockageReservations?.length ?? 0} récépissé(s) Cultistock inclus).
              </div>
            )}
          </Carte>

          <Carte className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <StarsIcon className="w-5 h-5 text-t-brand" />
              <h2 className="font-title font-bold text-[15.5px] m-0">
                Cultisia OrderAgent &amp; Connecteur API Meta (Point A)
              </h2>
            </div>
            <p className="text-[12.5px] text-muted m-0">
              Webhook prêt sur <code>/api/marche/whatsapp-cloud</code> pour convertir les vocaux/messages WhatsApp (Français, Éwé, Kabyè, Mina) en fiches structurées.
            </p>
            <div className="flex gap-2">
              <Select
                value={langueAgent}
                onChange={setLangueAgent}
                style={{ width: 140 }}
                options={[
                  { label: "Français", value: "Français" },
                  { label: "Éwé", value: "Éwé" },
                  { label: "Mina", value: "Mina" },
                  { label: "Kabyè", value: "Kabyè" },
                ]}
              />
              <Input value={messageBrut} onChange={(e) => setMessageBrut(e.target.value)} />
            </div>
            <div className="rounded-xl bg-background border border-border p-3 text-[12px] space-y-1">
              <div>
                <strong>Extraction temps réel ({langueAgent}) :</strong> {analyseOrder.libelle}
              </div>
              <div className="text-muted">
                Catégorie : <strong>{analyseOrder.categorie}</strong> · Pays :{" "}
                <strong>{analyseOrder.pays}</strong> · Stock :{" "}
                <strong>{analyseOrder.stockKg} kg</strong> · Prix :{" "}
                <strong className="text-t-brand">{formatFcfa(analyseOrder.prixFcfaKg)}</strong>
              </div>
            </div>
          </Carte>
        </div>
      )}
    </PageEspace>
  );
}

export default function AdminMarcheClient() {
  return <SiDemo>{(membre) => <AdminMarcheContenu membre={membre} />}</SiDemo>;
}
