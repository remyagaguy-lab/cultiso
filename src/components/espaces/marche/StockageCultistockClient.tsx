"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, InputNumber, Modal, Select } from "antd";
import {
  AddCircleIcon,
  ArrowRightIcon,
  BoxIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa, type Membre } from "@/lib/demo";
import {
  ajouterReservationStockageLocal,
  marketplaceEffective,
  publierLotStockeEnBoutiqueLocal,
  type ReservationStockageLocale,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";

interface EntrepotStockage {
  id: string;
  nom: string;
  type: "Chambre froide solaire" | "Silo grains ventilé" | "Séchoir & entrepôt sec";
  ville: string;
  capaciteTotale: number;
  capaciteOccupee: number;
  unite: string;
  tarifJourFcfa: number;
  tempActuelle: string;
  humidite: string;
  warrantageEligible: boolean;
}

const ENTREPOTS_INITIAUX: readonly EntrepotStockage[] = [
  {
    id: "ent-1",
    nom: "Hub Froid Solaire Agoè-Assiyéyé",
    type: "Chambre froide solaire",
    ville: "Lomé",
    capaciteTotale: 120,
    capaciteOccupee: 74,
    unite: "caisses (25 kg)",
    tarifJourFcfa: 850,
    tempActuelle: "+3,8 °C",
    humidite: "86 %",
    warrantageEligible: false,
  },
  {
    id: "ent-2",
    nom: "Silo Coopératif Kloto",
    type: "Silo grains ventilé",
    ville: "Kpalimé",
    capaciteTotale: 80,
    capaciteOccupee: 52,
    unite: "tonnes",
    tarifJourFcfa: 3500,
    tempActuelle: "+24,2 °C",
    humidite: "11,8 %",
    warrantageEligible: true,
  },
];

function StockageContenu({ membre }: { membre: Membre }) {
  void membre;
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const mLocale = marketplaceEffective(etatLocal);
  const reservations = useMemo(() => mLocale.stockageReservations ?? [], [mLocale.stockageReservations]);

  const entrepots = useMemo(
    () =>
      ENTREPOTS_INITIAUX.map((e) => {
        const ajoutes = reservations
          .filter((r) => r.entrepotId === e.id)
          .reduce((s, r) => s + r.quantite, 0);
        return { ...e, capaciteOccupee: Math.min(e.capaciteTotale, e.capaciteOccupee + ajoutes) };
      }),
    [reservations],
  );

  const [modalResa, setModalResa] = useState<EntrepotStockage | null>(null);
  const [quantite, setQuantite] = useState<number>(10);
  const [dureeJours, setDureeJours] = useState<number>(14);
  const [warrantage, setWarrantage] = useState<string>("Oui — Émettre récépissé IMF");
  const [statutAction, setStatutAction] = useState<string | null>(null);

  useEffect(() => {
    void appelApiMarche("/api/marche/stockage");
  }, []);

  function confirmerReservation() {
    if (!modalResa) return;
    const totalFcfa = quantite * dureeJours * modalResa.tarifJourFcfa;
    const warrantageDemande = warrantage.startsWith("Oui");
    const codeWarrant = warrantageDemande
      ? `WRT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      : "Sans warrantage";
    const debut = new Date().toISOString().slice(0, 10);
    const fin = new Date(Date.now() + dureeJours * 86400000).toISOString().slice(0, 10);

    modifier((e) =>
      ajouterReservationStockageLocal(e, {
        id: `res-${Date.now().toString(36)}`,
        entrepotId: modalResa.id,
        entrepotNom: modalResa.nom,
        quantite,
        unite: modalResa.unite,
        dureeJours,
        codeWarrant,
        totalFcfa,
        creeLe: new Date().toISOString(),
      }),
    );
    void appelApiMarche("/api/marche/stockage", {
      method: "POST",
      requiertSession: true,
      body: {
        entrepotId: modalResa.id,
        typeReservation: "chambre_froide",
        dateDebut: debut,
        dateFin: fin,
        quantite,
        unite: modalResa.unite,
        montantFcfa: totalFcfa,
        warrantageDemande,
      },
    });
    setStatutAction(`Capacité réservée chez ${modalResa.nom} (${codeWarrant}).`);
    setModalResa(null);
  }

  function publierLotEnVente(r: ReservationStockageLocale) {
    const estFroid = r.entrepotNom.toLowerCase().includes("froid");
    const stockKg = estFroid ? r.quantite * 25 : r.quantite * 1000;
    modifier((e) =>
      publierLotStockeEnBoutiqueLocal(e, r.id, {
        id: `prod-stock-${r.id}`,
        libelle: estFroid
          ? `Lot frais conservé (${r.entrepotNom})`
          : `Maïs / Grain stocké warranté (${r.codeWarrant})`,
        categorie: estFroid ? "legumes" : "cereales",
        description: `Lot entreposé sous contrôle Stockage (${r.entrepotNom}, réf. ${r.codeWarrant}).`,
        image: estFroid ? "/images/site/tomates-640.webp" : "/images/marche/mais.jpg",
        stock_kg: stockKg,
        prix_fcfa_kg: estFroid ? 550 : 290,
        delaiLivraison: "Départ entrepôt sous 24 h",
        chaineFroid: estFroid,
        enVitrine: true,
        creeLe: new Date().toISOString(),
      }),
    );
    setStatutAction(`Lot ${r.codeWarrant} publié en direct dans Ma boutique et Place de marché.`);
  }

  return (
    <PageEspace large>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <EnTeteEcran
          signature="Stockage · Conservation post-récolte & Warrantage (F2)"
          titre="Stockage, Chambres froides solaires & Silos"
          etat="Réservez des capacités Pay-as-you-store, suivez les capteurs température/humidité et revendez directement vos lots stockés."
        />
        <Link href="/marche/boutique" className="cul-focus cul-btn-secondary shrink-0">
          <span>Retour Ma boutique</span>
        </Link>
      </div>

      {statutAction && (
        <div
          role="status"
          className="rounded-xl border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/50 px-4 py-2.5 text-[13px] font-semibold text-t-brand"
        >
          {statutAction}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {entrepots.map((e) => {
          const pct = Math.round((e.capaciteOccupee / e.capaciteTotale) * 100);
          return (
            <Carte key={e.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11.5px] font-semibold text-t-brand uppercase tracking-wider">
                    {e.type} · {e.ville}
                  </div>
                  <h2 className="font-title font-bold text-[16.5px] m-0">{e.nom}</h2>
                </div>
                {e.warrantageEligible && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11.5px] font-semibold">
                    <ShieldCheckIcon className="w-3.5 h-3.5" />
                    Warrantage IMF éligible
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-muted">Occupation actuelle</span>
                  <strong className="font-mono-numbers">
                    {e.capaciteOccupee} / {e.capaciteTotale} {e.unite} ({pct} %)
                  </strong>
                </div>
                <div className="cul-barre w-full">
                  <span style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div className="rounded-lg bg-sunken/40 border border-border p-2.5">
                  <div className="text-muted">Température</div>
                  <strong className="text-foreground">{e.tempActuelle}</strong>
                </div>
                <div className="rounded-lg bg-sunken/40 border border-border p-2.5">
                  <div className="text-muted">Humidité</div>
                  <strong className="text-foreground">{e.humidite}</strong>
                </div>
                <div className="rounded-lg bg-sunken/40 border border-border p-2.5">
                  <div className="text-muted">Tarif / jour</div>
                  <strong className="text-t-brand">{formatFcfa(e.tarifJourFcfa)}</strong>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
                <Button
                  type="primary"
                  icon={<AddCircleIcon className="w-4 h-4" />}
                  onClick={() => setModalResa(e)}
                >
                  Réserver une capacité
                </Button>
                <Link
                  href="/marche/catalogue"
                  className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1"
                >
                  <span>Voir les lots en vitrine</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Carte>
          );
        })}
      </div>

      {reservations.length > 0 && (
        <Carte className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 font-title font-bold text-[15.5px]">
            <BoxIcon className="w-5 h-5 text-t-brand" />
            <span>Récépissés de dépôt &amp; réservations actives ({reservations.length})</span>
          </div>
          <div className="divide-y divide-border">
            {reservations.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap justify-between items-center gap-3 text-[13px]">
                <div>
                  <strong>{r.entrepotNom}</strong> · {r.quantite} {r.unite} pendant {r.dureeJours} jours
                  <div className="text-[12px] text-t-brand inline-flex items-center gap-1 ml-2">
                    <CheckCircleIcon className="w-3.5 h-3.5" />
                    Récépissé : {r.codeWarrant}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="font-mono-numbers">{formatFcfa(r.totalFcfa)}</strong>
                  {r.publieEnVente ? (
                    <Link
                      href="/marche/catalogue"
                      className="text-[12px] font-semibold text-t-brand no-underline hover:underline"
                    >
                      En vente sur le Marché →
                    </Link>
                  ) : (
                    <Button size="small" onClick={() => publierLotEnVente(r)}>
                      Mettre en vente directe
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Carte>
      )}

      <Modal
        title={`Réserver · ${modalResa?.nom ?? ""}`}
        open={modalResa !== null}
        onCancel={() => setModalResa(null)}
        onOk={confirmerReservation}
        okText="Confirmer la réservation"
      >
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[12px] font-semibold block mb-1">
                Quantité ({modalResa?.unite})
              </span>
              <InputNumber min={1} value={quantite} onChange={(v) => setQuantite(Number(v ?? 1))} className="w-full" />
            </div>
            <div>
              <span className="text-[12px] font-semibold block mb-1">Durée (jours)</span>
              <InputNumber min={1} value={dureeJours} onChange={(v) => setDureeJours(Number(v ?? 1))} className="w-full" />
            </div>
          </div>
          <div>
            <span className="text-[12px] font-semibold block mb-1">Récépissé de warrantage (crédit IMF)</span>
            <Select
              value={warrantage}
              onChange={setWarrantage}
              className="w-full"
              options={[
                { label: "Oui — Émettre récépissé IMF", value: "Oui — Émettre récépissé IMF" },
                { label: "Non — Stockage simple", value: "Non — Stockage simple" },
              ]}
            />
          </div>
          {modalResa && (
            <div className="rounded-xl bg-sunken/50 p-3 text-[13px] flex justify-between">
              <span>Coût estimé :</span>
              <strong className="text-t-brand">
                {formatFcfa(quantite * dureeJours * modalResa.tarifJourFcfa)}
              </strong>
            </div>
          )}
        </div>
      </Modal>
    </PageEspace>
  );
}

export default function StockageCultistockClient() {
  return <SiDemo>{(membre) => <StockageContenu membre={membre} />}</SiDemo>;
}
