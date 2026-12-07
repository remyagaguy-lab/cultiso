"use client";

import React, { useState } from "react";
import { InputNumber, Select } from "antd";
import {
  calculerBilanMatiere,
  calculerDureeGoutteAGoutte,
  calculerRationTilapia,
  calculerSacsEngrais,
  detecterOutilTache,
  diagnostiquerPoussiniere,
  verifierSecuriteAlimentaireLot,
  type ComportementPoussins,
} from "@/moteurs/calculateurs/terrain";

interface OutilTerrainTacheProps {
  titre: string;
  categorie: string;
  surfaceDefautHa?: number;
}

export function OutilTerrainTache({
  titre,
  categorie,
  surfaceDefautHa = 1,
}: OutilTerrainTacheProps) {
  const outil = detecterOutilTache(titre, categorie);

  const [surfaceHa, setSurfaceHa] = useState<number>(surfaceDefautHa);
  const [doseKgHa, setDoseKgHa] = useState<number>(150);

  const [biomasseKg, setBiomasseKg] = useState<number>(80);
  const [poidsMoyenG, setPoidsMoyenG] = useState<number>(120);
  const [tempEauC, setTempEauC] = useState<number>(28);
  const [oxygeneMgL, setOxygeneMgL] = useState<number>(5.5);

  const [comportement, setComportement] = useState<ComportementPoussins>("repartis");

  const [poidsBrutKg, setPoidsBrutKg] = useState<number>(500);
  const [poidsFiniKg, setPoidsFiniKg] = useState<number>(125);
  const [poidsSousProdKg, setPoidsSousProdKg] = useState<number>(50);

  const [etoMmJ, setEtoMmJ] = useState<number>(5);
  const [kc, setKc] = useState<number>(0.8);
  const [besoinPlantL, setBesoinPlantL] = useState<number>(2.5);
  const [debitGoutteurLh, setDebitGoutteurLh] = useState<number>(2);

  const [phLot, setPhLot] = useState<number>(3.9);
  const [tempLotC, setTempLotC] = useState<number>(82);
  const [dureeLotMin, setDureeLotMin] = useState<number>(5);

  if (!outil) return null;

  return (
    <div className="rounded-[var(--ork-use-radius-card)] border border-[var(--ork-use-border-brand)] bg-[var(--ork-use-surface-selected)]/40 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.04em] text-t-brand">
          Calculateur terrain intégré
        </h2>
        <span className="text-[11px] font-medium text-muted">Référence métier</span>
      </div>

      {outil === "engrais" && (() => {
        const res = calculerSacsEngrais(surfaceHa, doseKgHa, 50);
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Surface (ha)</label>
                <InputNumber
                  className="w-full"
                  min={0.01}
                  step={0.25}
                  value={surfaceHa}
                  onChange={(v) => setSurfaceHa(typeof v === "number" ? v : 1)}
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Dose (kg/ha)</label>
                <InputNumber
                  className="w-full"
                  min={0}
                  step={10}
                  value={doseKgHa}
                  onChange={(v) => setDoseKgHa(typeof v === "number" ? v : 150)}
                />
              </div>
            </div>
            <p className="m-0 text-[13.5px] font-semibold text-foreground">
              Besoin : <span className="text-t-brand">{res.quantiteTotaleKg} kg</span> soit{" "}
              <span className="text-t-brand">{res.nbSacs} sac{res.nbSacs > 1 ? "s" : ""} de 50 kg</span>
            </p>
          </div>
        );
      })()}

      {outil === "tilapia" && (() => {
        const res = calculerRationTilapia(biomasseKg, poidsMoyenG, tempEauC, oxygeneMgL);
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Biomasse (kg)</label>
                <InputNumber className="w-full" min={1} value={biomasseKg} onChange={(v) => setBiomasseKg(typeof v === "number" ? v : 80)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Poids moyen (g)</label>
                <InputNumber className="w-full" min={1} value={poidsMoyenG} onChange={(v) => setPoidsMoyenG(typeof v === "number" ? v : 120)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">T° eau (°C)</label>
                <InputNumber className="w-full" min={10} max={42} value={tempEauC} onChange={(v) => setTempEauC(typeof v === "number" ? v : 28)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">O₂ dissous (mg/L)</label>
                <InputNumber className="w-full" min={0} step={0.5} value={oxygeneMgL} onChange={(v) => setOxygeneMgL(typeof v === "number" ? v : 5.5)} />
              </div>
            </div>
            {res.alerteCritique ? (
              <p className="m-0 text-[13px] font-semibold text-[var(--cul-feu-rouge-fg)]">{res.alerteCritique}</p>
            ) : (
              <p className="m-0 text-[13.5px] font-semibold text-foreground">
                Ration du jour : <span className="text-t-brand">{res.rationJourG} g</span> en{" "}
                <strong>{res.nbRepasConseilles} repas</strong> (ajustement T° : {res.facteurTempPct}&nbsp;%)
              </p>
            )}
          </div>
        );
      })()}

      {outil === "poussiniere" && (() => {
        const diag = diagnostiquerPoussiniere(comportement);
        return (
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11.5px] text-muted mb-1">Comportement observé</label>
              <Select
                className="w-full"
                value={comportement}
                onChange={setComportement}
                options={[
                  { value: "repartis", label: "Poussins répartis uniformément" },
                  { value: "sous_eleveuse", label: "Entassés sous l'éleveuse" },
                  { value: "contre_bord", label: "Collés à la bande de protection" },
                  { value: "en_coin", label: "Regroupés dans un coin" },
                ]}
              />
            </div>
            <p className={`m-0 text-[13px] font-semibold ${diag.statut === "ok" ? "text-[var(--cul-feu-vert-fg)]" : "text-[var(--cul-feu-rouge-fg)]"}`}>
              {diag.titre}
            </p>
            <p className="m-0 text-[12.5px] text-foreground">{diag.actionImmediate}</p>
          </div>
        );
      })()}

      {outil === "bilan_matiere" && (() => {
        const res = calculerBilanMatiere(poidsBrutKg, poidsFiniKg, poidsSousProdKg);
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Matière brute (kg)</label>
                <InputNumber className="w-full" min={1} value={poidsBrutKg} onChange={(v) => setPoidsBrutKg(typeof v === "number" ? v : 500)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Produit fini (kg)</label>
                <InputNumber className="w-full" min={0} value={poidsFiniKg} onChange={(v) => setPoidsFiniKg(typeof v === "number" ? v : 125)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Sous-prod. (kg)</label>
                <InputNumber className="w-full" min={0} value={poidsSousProdKg} onChange={(v) => setPoidsSousProdKg(typeof v === "number" ? v : 50)} />
              </div>
            </div>
            <p className="m-0 text-[13.5px] font-semibold text-foreground">
              Rendement : <span className="text-t-brand">{res.rendementPct}&nbsp;%</span> · Pertes :{" "}
              <strong>{res.pertesKg} kg</strong> ({res.pertesPct}&nbsp;%)
            </p>
          </div>
        );
      })()}

      {outil === "irrigation" && (() => {
        const res = calculerDureeGoutteAGoutte(etoMmJ, kc, 80, besoinPlantL, debitGoutteurLh);
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">ET₀ (mm/j)</label>
                <InputNumber className="w-full" min={0} step={0.5} value={etoMmJ} onChange={(v) => setEtoMmJ(typeof v === "number" ? v : 5)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Kc culture</label>
                <InputNumber className="w-full" min={0.1} max={1.5} step={0.05} value={kc} onChange={(v) => setKc(typeof v === "number" ? v : 0.8)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Besoin/plant (L)</label>
                <InputNumber className="w-full" min={0.1} step={0.5} value={besoinPlantL} onChange={(v) => setBesoinPlantL(typeof v === "number" ? v : 2.5)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Débit goutteur (L/h)</label>
                <InputNumber className="w-full" min={0.5} step={0.5} value={debitGoutteurLh} onChange={(v) => setDebitGoutteurLh(typeof v === "number" ? v : 2)} />
              </div>
            </div>
            <p className="m-0 text-[13.5px] font-semibold text-foreground">
              Durée conseillée : <span className="text-t-brand">{res.dureeMinutes} min</span> · Besoin :{" "}
              <strong>{res.volumeM3HaJ} m³/ha/j</strong>
            </p>
            {res.alerte && (
              <p className="m-0 text-[12.5px] font-semibold text-[var(--cul-feu-rouge-fg)]">{res.alerte}</p>
            )}
          </div>
        );
      })()}

      {outil === "haccp_ph" && (() => {
        const res = verifierSecuriteAlimentaireLot(phLot, tempLotC, dureeLotMin);
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11.5px] text-muted mb-1">pH mesuré</label>
                <InputNumber className="w-full" min={1} max={10} step={0.1} value={phLot} onChange={(v) => setPhLot(typeof v === "number" ? v : 3.9)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Temp. (°C)</label>
                <InputNumber className="w-full" min={20} max={140} value={tempLotC} onChange={(v) => setTempLotC(typeof v === "number" ? v : 82)} />
              </div>
              <div>
                <label className="block text-[11.5px] text-muted mb-1">Durée (min)</label>
                <InputNumber className="w-full" min={0} value={dureeLotMin} onChange={(v) => setDureeLotMin(typeof v === "number" ? v : 5)} />
              </div>
            </div>
            <p className={`m-0 text-[13px] font-semibold ${res.conforme ? "text-[var(--cul-feu-vert-fg)]" : "text-[var(--cul-feu-rouge-fg)]"}`}>
              {res.message}
            </p>
          </div>
        );
      })()}
    </div>
  );
}
