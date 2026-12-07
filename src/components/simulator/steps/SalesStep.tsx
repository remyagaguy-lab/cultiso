"use client";
import React, { useEffect } from 'react';
import { useSimulator } from '@/lib/simulator/SimulatorContext';
import { NumberInput } from '../ui';
import { calculateAgronomicYield } from '@/lib/simulator/agronomicEngine';

export function SalesStep() {
  const { state, updateSales } = useSimulator();

  const dynamicYield = calculateAgronomicYield(state);

  useEffect(() => {
    if (state.sales.expectedYield !== dynamicYield) {
      updateSales({ expectedYield: dynamicYield });
    }
  }, [dynamicYield, state.sales.expectedYield, updateSales]);

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="font-title text-2xl text-white font-bold mb-2">Prévisions de Ventes</h2>
        <p className="text-[var(--ork-ref-ink-80)] text-sm">Les revenus sont basés sur le rendement simulé.</p>
      </div>

      <div className="bg-[var(--ork-ref-primary-12)] border border-white/12 rounded-xl p-5 relative overflow-hidden">
        <h3 className="text-white font-medium mb-1">Rendement Agronomique Simulé</h3>
        <p className="text-[var(--ork-ref-ink-80)] text-sm mb-4">Calculé automatiquement selon le sol, la culture et la surface.</p>
        <div className="text-3xl font-title font-bold font-mono-numbers text-[var(--ork-ref-secondary-70)]">
          {dynamicYield} <span className="text-lg text-white font-normal font-sans">Tonnes</span>
        </div>
      </div>

      <NumberInput
        label="Prix de vente unitaire moyen"
        description="Prix estimé sur le marché (FCFA / Tonne)"
        unit="FCFA / T"
        value={state.sales.unitPrice || ''}
        onChange={e => updateSales({ unitPrice: parseFloat(e.target.value) || 0 })}
      />
    </div>
  );
}
