"use client";

import { useState } from "react";
import { SharedChat } from "@/components/cultisia/SharedChat";
import { CultiPlanCanvas } from "@/components/cultisia/CultiPlanCanvas";

export default function CultiPlanPage() {
  const [simulationData, setSimulationData] = useState<Record<string, unknown> | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [triggerNewSession, setTriggerNewSession] = useState(0);

  const handleSimulationComplete = (data: Record<string, unknown> | null) => {
    setIsGenerating(true);
    // Simulate a slight delay for better UX
    setTimeout(() => {
      setSimulationData(data);
      if (data) {
        try {
          localStorage.setItem("cultiplan_latest", JSON.stringify(data));
        } catch (e) {
          console.error("Localstorage save failed:", e);
        }
      }
      setIsGenerating(false);
    }, 2000);
  };

  const startNewSimulation = () => {
    setSimulationData(null);
    localStorage.removeItem("cultiplan_latest");
    setTriggerNewSession(Date.now());
  };
  
  return (
    <div className="flex-1 flex h-full flex-col md:flex-row bg-background relative">
      
      {isGenerating && (
        <div className="absolute inset-0 z-50 bg-surface/85 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-300">
          <div className="w-12 h-12 border-[3px] border-[var(--ork-use-border-brand)]/25 border-t-[var(--ork-use-border-brand)] rounded-full animate-spin mb-5"></div>
          <h2 className="text-xl font-title font-bold text-foreground mb-2">Génération en cours...</h2>
          <p className="text-sm text-muted font-medium text-center max-w-md">Nous structurons vos données pour créer un Business Plan professionnel et adapté à la réalité du terrain.</p>
        </div>
      )}

      {/* 1. CANVAS AREA (Only visible when Business Plan is ready) */}
      {simulationData && (
        <main className="flex-1 h-full overflow-y-auto bg-background relative z-10 flex flex-col border-r border-border">
          <header className="h-[52px] shrink-0 bg-surface border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <h1 className="font-title font-bold text-base text-foreground tracking-tight m-0">Business Plan</h1>
              <span className="text-xs text-muted font-medium">Résultat de la simulation</span>
            </div>
            <button 
              type="button"
              onClick={startNewSimulation}
              className="px-3.5 py-1.5 bg-surface border border-border text-foreground text-xs font-semibold rounded-[var(--ork-use-radius-button)] hover:bg-sunken transition-colors"
            >
              Nouvelle simulation
            </button>
          </header>
          
          <div className="p-8 flex-1 flex flex-col items-center">
            <CultiPlanCanvas data={simulationData} />
          </div>
        </main>
      )}

      {/* 2. CHAT AREA (Fullscreen when empty, Sidebar when Canvas is open) */}
      <aside className={`${simulationData ? 'w-full md:w-[450px]' : 'flex-1'} h-full bg-surface flex flex-col flex-shrink-0 z-20 relative transition-all duration-500`}>
        {!simulationData && (
          <h1 className="sr-only">
            Cultiplan — Modélisation de business plan agricole
          </h1>
        )}
        <SharedChat 
          toolContext="cultiplan" 
          title="Modélisation de business agricole" 
          subtitle="(Étude de marché, technique, financière...)"
          isEmbedded={true}
          hideSidebar={!!simulationData}
          headingLevel="h2"
          onSimulationComplete={handleSimulationComplete}
          onNewDiscussion={startNewSimulation}
          triggerNewSession={triggerNewSession}
        />
      </aside>
    </div>
  );
}
