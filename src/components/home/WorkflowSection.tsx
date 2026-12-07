import React from "react";
import {
  BoxIcon,
  Chart2Icon,
  CpuBoltIcon,
  LeafIcon,
  MagnifierIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";

const ETAPES_PROCESSUS = [
  {
    numero: "01.",
    titre: "Opportunités",
    description:
      "Identifiez et analysez les meilleures opportunités d'investissement agricole.",
    accent: "text-[var(--ork-use-data-3-mark)]",
    icone: "search",
    highlight: false,
  },
  {
    numero: "02.",
    titre: "Rentabilité",
    description:
      "Simulez vos coûts et anticipez la rentabilité financière de votre projet.",
    accent: "text-[var(--ork-use-data-4-mark)]",
    icone: "chart",
    highlight: false,
  },
  {
    numero: "03.",
    titre: "Mise en place",
    description:
      "Faites-vous accompagner par des experts qualifiés pour un lancement réussi.",
    accent: "text-[var(--ork-use-data-2-mark)]",
    icone: "box",
    highlight: false,
  },
  {
    numero: "04.",
    titre: "Pilotage IA",
    description:
      "Pilotez votre exploitation avec précision au quotidien grâce à Cultisia.",
    accent: "text-[var(--ork-use-data-5-mark)]",
    icone: "ai",
    highlight: false,
  },
  {
    numero: "05.",
    titre: "Production",
    description:
      "Menez à bien vos cycles agricoles et produisez en quantité ainsi qu'en qualité.",
    accent: "text-[var(--ork-use-data-6-mark)]",
    icone: "leaf",
    highlight: false,
  },
  {
    numero: "06.",
    titre: "Ventes",
    description:
      "Suivez les cours des prix et vendez vos récoltes au meilleur prix.",
    accent: "text-t-brand",
    icone: "wallet",
    highlight: true,
  },
] as const;

function IconeEtape({ icone, className }: { icone: string; className: string }) {
  switch (icone) {
    case "search":
      return <MagnifierIcon className={className} />;
    case "chart":
      return <Chart2Icon className={className} />;
    case "box":
      return <BoxIcon className={className} />;
    case "ai":
      return <CpuBoltIcon className={className} />;
    case "leaf":
      return <LeafIcon className={className} />;
    default:
      return <WalletMoneyIcon className={className} />;
  }
}

export function WorkflowSection() {
  const ligne1 = ETAPES_PROCESSUS.slice(0, 3);
  const ligne2 = ETAPES_PROCESSUS.slice(3, 6);

  return (
    <section
      id="processus"
      className="w-full bg-surface px-4 sm:px-6 py-20 lg:py-24 border-t border-border"
    >
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-[960px] mx-auto mb-14 md:mb-20">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-background border border-border text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted mb-5 font-mono-numbers">
            De l&apos;idée à la commercialisation
          </span>
          <h2 className="text-[24px] md:text-[clamp(28px,3.6vw,40px)] font-title font-bold text-foreground mb-5 tracking-[-0.02em] leading-[1.18]">
            L&apos;improvisation ruine vos investissements{" "}
            <br className="hidden md:block" />
            <span className="text-t-brand">
              — Cultiso vous donne les outils pour les rentabiliser.
            </span>
          </h2>
          <p className="text-[16px] md:text-[18px] text-muted font-sans max-w-2xl mx-auto leading-relaxed m-0">
            Des outils intelligents pour structurer, piloter et sécuriser chaque maillon de votre agrobusiness, de l&apos;étude financière jusqu&apos;à la vente de vos récoltes.
          </p>
        </div>

        <div className="max-w-[1100px] mx-auto">
          {/* Desktop : 2 rangées de 3 colonnes connectées */}
          <div className="hidden md:flex flex-col gap-16 lg:gap-20 w-full relative">
            {[ligne1, ligne2].map((groupe, gIdx) => (
              <div key={gIdx} className="relative grid grid-cols-3 gap-12 lg:gap-16 w-full">
                <div className="absolute top-[36px] lg:top-[40px] left-[16.66%] right-[16.66%] h-[1px] bg-border z-0" />
                {groupe.map((etape) => (
                  <div
                    key={etape.numero}
                    className="flex flex-col items-start relative group z-10"
                  >
                    <div
                      className={`w-[72px] h-[72px] lg:w-20 lg:h-20 rounded-2xl lg:rounded-3xl shadow-sm flex items-center justify-center relative z-10 group-hover:-translate-y-1.5 transition-transform duration-300 ${
                        etape.highlight
                          ? "bg-selected border-2 border-[var(--ork-use-border-selected)]"
                          : "bg-surface border border-border"
                      }`}
                    >
                      <IconeEtape
                        icone={etape.icone}
                        className={`w-8 h-8 lg:w-9 lg:h-9 ${etape.accent}`}
                      />
                    </div>
                    <div
                      className={`w-[1px] h-8 lg:h-10 ml-9 lg:ml-10 relative z-0 ${
                        etape.highlight
                          ? "bg-[var(--ork-use-border-selected)] opacity-50"
                          : "bg-border"
                      }`}
                    />
                    <div className="pt-2">
                      <div
                        className={`text-[12.5px] font-extrabold tracking-wider mb-1 font-mono-numbers ${
                          etape.highlight ? "text-t-brand" : "text-muted opacity-75"
                        }`}
                      >
                        {etape.numero}
                      </div>
                      <h3 className="font-title font-extrabold text-foreground text-[20px] lg:text-[22px] tracking-tight mb-2 m-0">
                        {etape.titre}
                      </h3>
                      <p className="text-[14px] lg:text-[15px] text-muted font-medium leading-relaxed m-0">
                        {etape.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Mobile : 3 rangées de 2 colonnes connectées */}
          <div className="flex md:hidden flex-col gap-10 w-full relative">
            {[
              ETAPES_PROCESSUS.slice(0, 2),
              ETAPES_PROCESSUS.slice(2, 4),
              ETAPES_PROCESSUS.slice(4, 6),
            ].map((paire, pIdx) => (
              <div key={pIdx} className="relative grid grid-cols-2 gap-5 w-full">
                <div className="absolute top-[28px] left-[25%] right-[25%] h-[1px] bg-border z-0" />
                {paire.map((etape) => (
                  <div
                    key={etape.numero}
                    className="flex flex-col items-center text-center relative z-10"
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl shadow-sm flex items-center justify-center relative z-10 ${
                        etape.highlight
                          ? "bg-selected border-2 border-[var(--ork-use-border-selected)]"
                          : "bg-surface border border-border"
                      }`}
                    >
                      <IconeEtape
                        icone={etape.icone}
                        className={`w-7 h-7 ${etape.accent}`}
                      />
                    </div>
                    <div
                      className={`w-[1px] h-5 mx-auto relative z-0 ${
                        etape.highlight
                          ? "bg-[var(--ork-use-border-selected)] opacity-50"
                          : "bg-border"
                      }`}
                    />
                    <div className="pt-1 flex flex-col items-center">
                      <div
                        className={`text-[11px] font-extrabold tracking-wider mb-1 font-mono-numbers ${
                          etape.highlight ? "text-t-brand" : "text-muted opacity-75"
                        }`}
                      >
                        {etape.numero}
                      </div>
                      <h3 className="font-title font-extrabold text-foreground text-[16px] leading-tight mb-1 m-0">
                        {etape.titre}
                      </h3>
                      <p className="text-[12.5px] text-muted font-medium leading-snug m-0">
                        {etape.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
