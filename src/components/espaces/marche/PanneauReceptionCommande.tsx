"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Modal, Select } from "antd";
import {
  CheckCircleIcon,
  DangerTriangleIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  StarIcon,
} from "@solar-icons/react/linear";
import { Carte } from "@/components/espaces/Structure";
import { formatFcfa, type Cycle } from "@/lib/demo";
import type { CommandeSuivi } from "@/lib/demo/marche-catalogue";
import type { ReceptionCommandeLocale } from "@/lib/local/etat";

interface Props {
  commande: CommandeSuivi;
  reception?: ReceptionCommandeLocale;
  cycles: readonly Cycle[];
  onValiderOtpEtReception: (patch: Partial<ReceptionCommandeLocale>) => void;
  onInjecterDansGestion: (cycleId: string) => void;
}

const MOTIFS_LITIGE = [
  { value: "poids_manquant", label: "Poids manquant à la pesée" },
  { value: "qualite_non_conforme", label: "Qualité / calibrage non conforme" },
  { value: "chaine_froid_rompue", label: "Rupture de la chaîne du froid" },
  { value: "produit_endommage", label: "Produit endommagé / avarie transport" },
  { value: "retard_critique", label: "Retard critique de livraison" },
] as const;

export function PanneauReceptionCommande({
  commande,
  reception,
  cycles,
  onValiderOtpEtReception,
  onInjecterDansGestion,
}: Props) {
  const [codeOtp, setCodeOtp] = useState(reception?.codeOtpSaisi ?? "482910");
  const [poidsConstate, setPoidsConstate] = useState<number>(reception?.poidsConstateKg ?? 25);
  const [temperatureC, setTemperatureC] = useState<number | null>(reception?.temperatureC ?? null);
  const [caissesRendues, setCaissesRendues] = useState<number>(reception?.consignesCaissesRendues ?? 0);
  const [cycleChoisi, setCycleChoisi] = useState<string>(reception?.cycleGestionId ?? cycles[0]?.id ?? "");

  const [factureOuverte, setFactureOuverte] = useState(false);
  const [litigeOuvert, setLitigeOuvert] = useState(false);
  const [motifLitige, setMotifLitige] = useState<string>("poids_manquant");
  const [descLitige, setDescLitige] = useState("");

  const [noteProduit, setNoteProduit] = useState<number>(reception?.noteProduit ?? 5);
  const [noteLivreur, setNoteLivreur] = useState<number>(reception?.noteLivreur ?? 5);
  const [avisTexte, setAvisTexte] = useState(reception?.avisCommentaire ?? "");

  const otpValide = Boolean(reception?.otpValide);
  const injecteGestion = Boolean(reception?.injecteGestion);

  return (
    <Carte className="p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="w-5 h-5 text-t-brand" />
          <div>
            <h3 className="font-title font-bold text-[15.5px] text-foreground m-0">
              Protocole de réception OTP, Facture &amp; Bouclage Gestion
            </h3>
            <p className="text-[12px] text-muted m-0">
              Libère le séquestre au vendeur/livreur, trace les consignes et injecte l&apos;opération dans votre comptabilité ferme.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            icon={<DocumentTextIcon className="w-4 h-4" />}
            onClick={() => setFactureOuverte(true)}
          >
            Facture / Reçu PDF
          </Button>
          <Button
            danger
            icon={<DangerTriangleIcon className="w-4 h-4" />}
            onClick={() => setLitigeOuvert(true)}
          >
            Signaler un litige
          </Button>
        </div>
      </div>

      {reception?.litigeMotif && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-900">
          <strong>Litige ouvert ({reception.litigeMotif}) :</strong> fonds maintenus sous séquestre en
          attente d&apos;arbitrage — {reception.litigeDescription || "dossier transmis."}
        </div>
      )}

      {/* Validation OTP + Contrôle poids / froid / consignes */}
      <div className="rounded-xl border border-border bg-sunken/40 p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor={`otp-${commande.id}`} className="block text-[11.5px] font-semibold mb-1">
              Code OTP acheteur (6 chiffres)
            </label>
            <Input
              id={`otp-${commande.id}`}
              value={codeOtp}
              onChange={(e) => setCodeOtp(e.target.value)}
              maxLength={6}
              disabled={otpValide}
            />
          </div>
          <div>
            <label htmlFor={`poids-${commande.id}`} className="block text-[11.5px] font-semibold mb-1">
              Poids constaté à réception (kg)
            </label>
            <InputNumber
              id={`poids-${commande.id}`}
              min={0}
              step={0.5}
              value={poidsConstate}
              onChange={(v) => setPoidsConstate(Number(v ?? 0))}
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor={`temp-${commande.id}`} className="block text-[11.5px] font-semibold mb-1">
              Relevé température °C (froid)
            </label>
            <InputNumber
              id={`temp-${commande.id}`}
              min={-25}
              max={45}
              step={0.5}
              placeholder="Ex. 3.5"
              value={temperatureC}
              onChange={(v) => setTemperatureC(v === null ? null : Number(v))}
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor={`caisses-${commande.id}`} className="block text-[11.5px] font-semibold mb-1">
              Caisses / emballages consignés rendus
            </label>
            <InputNumber
              id={`caisses-${commande.id}`}
              min={0}
              value={caissesRendues}
              onChange={(v) => setCaissesRendues(Number(v ?? 0))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {otpValide ? (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-t-brand">
              <CheckCircleIcon className="w-4 h-4" />
              OTP validé ({reception?.codeOtpSaisi}) · Séquestre libéré
            </span>
          ) : (
            <Button
              type="primary"
              onClick={() =>
                onValiderOtpEtReception({
                  otpValide: true,
                  codeOtpSaisi: codeOtp.trim() || "482910",
                  poidsConstateKg: poidsConstate,
                  temperatureC: temperatureC ?? undefined,
                  consignesCaissesRendues: caissesRendues,
                  confirmeeLe: new Date().toISOString(),
                })
              }
            >
              Valider le code OTP &amp; confirmer réception
            </Button>
          )}

          {/* Bouclage Gestion 1 clic */}
          {cycles.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Cycle Gestion cible"
                value={cycleChoisi || cycles[0].id}
                onChange={setCycleChoisi}
                disabled={injecteGestion}
                style={{ minWidth: 190 }}
                options={cycles.map((c) => ({ label: c.nom, value: c.id }))}
              />
              {injecteGestion ? (
                <Link
                  href="/gestion"
                  className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1"
                >
                  <CheckCircleIcon className="w-4 h-4" />
                  <span>Injecté dans Gestion → Voir</span>
                </Link>
              ) : (
                <Button onClick={() => onInjecterDansGestion(cycleChoisi || cycles[0].id)}>
                  Injecter dans {commande.sens === "achat" ? "Dépenses" : "Recettes"} Gestion
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Double notation vérifiée Produit + Livreur */}
      <div className="rounded-xl border border-border p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
          <StarIcon className="w-4 h-4 text-[var(--cul-amber-fg,#B45309)]" />
          <span>Évaluation vérifiée post-réception (Produit &amp; Livreur)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Select
            aria-label="Note produit et vendeur"
            value={noteProduit}
            onChange={setNoteProduit}
            options={[5, 4, 3, 2, 1].map((n) => ({ label: `Produit / Vendeur : ${n}/5 ★`, value: n }))}
          />
          <Select
            aria-label="Note livreur"
            value={noteLivreur}
            onChange={setNoteLivreur}
            options={[5, 4, 3, 2, 1].map((n) => ({ label: `Livreur : ${n}/5 ★`, value: n }))}
          />
          <Input
            value={avisTexte}
            onChange={(e) => setAvisTexte(e.target.value)}
            placeholder="Commentaire qualité, ponctualité..."
          />
        </div>
        <div className="flex justify-end">
          <Button
            size="small"
            onClick={() =>
              onValiderOtpEtReception({
                noteProduit,
                noteLivreur,
                avisCommentaire: avisTexte.trim(),
              })
            }
          >
            {reception?.noteProduit ? "Mettre à jour la double note" : "Enregistrer la double note"}
          </Button>
        </div>
      </div>

      {/* Modal Facture / Reçu imprimable PDF */}
      <Modal
        title={`Facture / Reçu · ${commande.reference}`}
        open={factureOuverte}
        onCancel={() => setFactureOuverte(false)}
        footer={[
          <Button key="close" onClick={() => setFactureOuverte(false)}>
            Fermer
          </Button>,
          <Button
            key="print"
            type="primary"
            onClick={() => {
              if (typeof window !== "undefined") window.print();
            }}
          >
            Imprimer / Enregistrer en PDF
          </Button>,
        ]}
      >
        <div className="space-y-3 text-[13px] py-2">
          <div className="flex justify-between border-b border-border pb-2">
            <div>
              <strong>Cultiso Marché · Orkedio</strong>
              <div className="text-muted text-[12px]">Réf. {commande.reference}</div>
            </div>
            <div className="text-right">
              <div>{commande.dateLabel}</div>
              <div className="text-t-brand font-semibold">{commande.modePaiement}</div>
            </div>
          </div>
          <div>
            <strong>Contrepartie :</strong> {commande.contrepartie}
          </div>
          <div>
            <strong>Destination :</strong> {commande.suivi.destination}
          </div>
          <div className="divide-y divide-border border border-border rounded-lg">
            {commande.articles.map((a) => (
              <div key={`${a.offreId}-${a.varianteLibelle}`} className="p-2 flex justify-between">
                <span>
                  {a.quantite}× {a.titre} ({a.varianteLibelle})
                </span>
                <strong className="font-mono-numbers">{formatFcfa(a.sousTotalFcfa)}</strong>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-2 border-t border-border text-[15px]">
            <strong>Total TTC</strong>
            <strong className="text-t-brand font-mono-numbers">{formatFcfa(commande.totalFcfa)}</strong>
          </div>
        </div>
      </Modal>

      {/* Modal Litige séquestre */}
      <Modal
        title={`Ouvrir un litige séquestre · ${commande.reference}`}
        open={litigeOuvert}
        onCancel={() => setLitigeOuvert(false)}
        onOk={() => {
          onValiderOtpEtReception({
            litigeMotif: motifLitige,
            litigeDescription: descLitige.trim(),
          });
          setLitigeOuvert(false);
        }}
        okText="Bloquer le séquestre & signaler"
      >
        <div className="space-y-3 py-2">
          <div>
            <label className="block text-[12px] font-semibold mb-1">Motif du litige</label>
            <Select
              value={motifLitige}
              onChange={setMotifLitige}
              className="w-full"
              options={MOTIFS_LITIGE.map((m) => ({ label: m.label, value: m.value }))}
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">
              Détails constatés (poids manquant, lot abîmé, température...)
            </label>
            <Input.TextArea
              rows={3}
              value={descLitige}
              onChange={(e) => setDescLitige(e.target.value)}
              placeholder="Décrivez l'écart constaté à la livraison..."
            />
          </div>
        </div>
      </Modal>
    </Carte>
  );
}
