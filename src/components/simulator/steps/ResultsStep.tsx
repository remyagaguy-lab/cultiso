"use client";
import React from 'react';
import { useSimulator } from '@/lib/simulator/SimulatorContext';
import { calculateRevenue, calculateTotalCapex, calculateTotalOpex, calculateROI } from '@/lib/simulator/logic';

export function ResultsStep() {
  const { state } = useSimulator();

  const revenue = calculateRevenue(state);
  const totalCapex = calculateTotalCapex(state);
  const totalOpex = calculateTotalOpex(state);
  const roi = calculateROI(state);

  return (
    <div className="flex flex-col items-center text-center gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pt-8">
      <div>
        <div className="w-16 h-16 rounded-2xl bg-white/10 border border-[var(--ork-ref-primary-70)]/40 flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-[var(--ork-ref-primary-80)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="font-title text-3xl text-white font-bold mb-3">Simulation terminée</h2>
        <p className="text-[var(--ork-ref-ink-80)] text-sm max-w-md mx-auto">
          Vos données ont été analysées. Connectez-vous pour découvrir la viabilité financière de votre projet{' '}
          <strong className="text-white">{state.project.name || "Agricole"}</strong>.
        </p>
      </div>

      <div className="w-full max-w-md bg-white/5 border border-white/12 rounded-2xl p-6 relative overflow-hidden group shadow-xl">
        <div className="absolute inset-0 z-10 backdrop-blur-sm bg-[var(--ork-ref-primary-15)]/70 flex flex-col items-center justify-center transition-all">
          <button
            type="button"
            className="px-8 min-h-[44px] py-3 bg-[var(--ork-ref-secondary-40)] hover:bg-[var(--ork-ref-secondary-35)] text-white rounded-lg font-bold text-sm transition-all active:scale-[0.98]"
          >
            Créer un compte
          </button>
          <div className="text-xs text-[var(--ork-ref-ink-80)] mt-4 hover:text-white transition-colors cursor-pointer">
            Voir un aperçu invité
          </div>
        </div>

        <div className="flex flex-col gap-4 opacity-40 select-none pointer-events-none">
          <div className="flex justify-between items-center pb-4 border-b border-white/10">
            <span className="text-[var(--ork-ref-ink-80)] uppercase text-xs font-semibold tracking-widest">Chiffre d&apos;affaires</span>
            <span className="text-white font-title font-mono-numbers">{new Intl.NumberFormat('fr-FR').format(revenue)} FCFA</span>
          </div>
          <div className="flex justify-between items-center pb-4 border-b border-white/10">
            <span className="text-[var(--ork-ref-ink-80)] uppercase text-xs font-semibold tracking-widest">Investissements (CAPEX)</span>
            <span className="text-white font-title font-mono-numbers">{new Intl.NumberFormat('fr-FR').format(totalCapex)} FCFA</span>
          </div>
          <div className="flex justify-between items-center pb-4 border-b border-white/10">
            <span className="text-[var(--ork-ref-ink-80)] uppercase text-xs font-semibold tracking-widest">Charges (OPEX)</span>
            <span className="text-white font-title font-mono-numbers">{new Intl.NumberFormat('fr-FR').format(totalOpex)} FCFA</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-[var(--ork-ref-primary-80)] uppercase text-sm font-bold tracking-widest">Retour sur investissement</span>
            <span className="text-[var(--ork-ref-primary-80)] font-title font-mono-numbers font-bold text-xl">{roi.toFixed(1)} %</span>
          </div>
        </div>
      </div>
    </div>
  );
}
