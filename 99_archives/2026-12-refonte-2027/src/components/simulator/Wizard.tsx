"use client";

import React, { useState, useEffect } from 'react';
import { ProjectStep } from './steps/ProjectStep';
import { InvestStep } from './steps/InvestStep';
import { OpExStep } from './steps/OpExStep';
import { SalesStep } from './steps/SalesStep';
import { ResultsStep } from './steps/ResultsStep';

const STEPS = [
  { id: 'project', title: 'Le Projet', component: ProjectStep },
  { id: 'invest', title: 'Investissements', component: InvestStep },
  { id: 'opex', title: 'Charges', component: OpExStep },
  { id: 'sales', title: 'Ventes', component: SalesStep },
  { id: 'results', title: 'Bilan', component: ResultsStep },
];

export function Wizard() {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const goToNext = () => {
    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStepIndex(i => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToPrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(i => i - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const CurrentStepComponent = STEPS[currentStepIndex].component;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === STEPS.length - 1;

  if (!isClient) return null;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col h-full">
      <div className="mb-10 mt-4">
        <div className="flex justify-between items-center mb-4 gap-2">
          {STEPS.map((step, index) => {
            const isActive = index === currentStepIndex;
            const isCompleted = index < currentStepIndex;

            return (
              <div key={step.id} className="flex-1">
                <div className="text-[10px] uppercase tracking-widest font-semibold mb-2">
                  <span className={`${isActive || isCompleted ? 'text-white' : 'text-white/45'}`}>
                    {step.title}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 relative overflow-hidden">
                  {(isActive || isCompleted) && (
                    <div
                      className={`absolute inset-0 bg-[var(--ork-ref-primary-70)] ${
                        isActive ? 'w-1/2 transition-all duration-500' : 'w-full'
                      }`}
                    ></div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 bg-[var(--ork-ref-primary-15)]/90 border border-white/12 rounded-2xl p-6 md:p-10 shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <CurrentStepComponent />
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={goToPrev}
          disabled={isFirstStep}
          className={`px-6 min-h-[44px] font-semibold rounded-full border transition-all ${
            isFirstStep
              ? 'opacity-0 pointer-events-none'
              : 'border-white/20 text-white hover:bg-white/10 hover:border-white/40'
          }`}
        >
          Retour
        </button>

        {!isLastStep && (
          <button
            type="button"
            onClick={goToNext}
            className="px-8 min-h-[44px] font-semibold rounded-full bg-[var(--cul-hero-sun)] hover:bg-[var(--cul-hero-sun-hover)] text-[var(--cul-hero-sun-fg)] transition-all active:scale-[0.98] flex items-center gap-2"
          >
            Continuer
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
