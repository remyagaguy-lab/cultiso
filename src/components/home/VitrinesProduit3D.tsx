import React from "react";
import Link from "next/link";
import {
  CalculatorIcon,
  CheckIcon,
  ChecklistMinimalisticIcon,
  DangerTriangleIcon,
  HomeSmileIcon,
  MapPointIcon,
  ShieldCheckIcon,
  StarsIcon,
} from "@solar-icons/react/linear";
import { Logo } from "@/components/ui/Logo";

function ListePoints({ points }: { points: string[] }) {
  return (
    <div className="flex flex-col gap-4 mb-9 w-full">
      {points.map((point) => (
        <div key={point} className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-brand flex items-center justify-center flex-shrink-0 text-on-brand">
            <CheckIcon className="w-3.5 h-3.5" />
          </div>
          <span className="text-foreground font-bold text-[15px] leading-tight">
            {point}
          </span>
        </div>
      ))}
    </div>
  );
}

function LogoSymbole({ label, accentClass = "text-foreground" }: { label: string; accentClass?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="inline-flex [[data-theme=dark]_&]:hidden">
        <Logo variant="symbol" size="sm" tone="on-light" className="w-9" />
      </span>
      <span className="hidden [[data-theme=dark]_&]:inline-flex">
        <Logo variant="symbol" size="sm" tone="on-dark" className="w-9" />
      </span>
      <span className={`font-title font-bold text-lg tracking-tight ${accentClass}`}>
        {label}
      </span>
    </div>
  );
}

export function VitrinesProduit3D() {
  return (
    <>
      {/* --- 4.1 CULTIPLAN (PROJETS) --- */}
      <section className="w-full bg-surface px-4 sm:px-6 py-20 lg:py-28 overflow-hidden border-t border-border">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            <div className="w-full lg:w-[45%] flex flex-col items-start text-left z-10">
              <div className="flex items-center gap-2.5 mb-5">
                <LogoSymbole label="Cultiplan" />
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11px] font-bold uppercase tracking-wider">
                  Espace Projets
                </span>
              </div>

              <h2 className="text-[clamp(30px,4vw,46px)] font-title font-bold text-foreground leading-[1.1] mb-5">
                Étudiez le marché{" "}
                <span className="text-muted font-semibold">avant d&apos;investir</span>
              </h2>

              <p className="text-[16.5px] text-muted font-sans mb-8 leading-relaxed max-w-lg m-0">
                Analysez la faisabilité et la rentabilité de votre projet en FCFA. Cultiplan s&apos;appuie sur notre référentiel validé et ses 3 scénarios pour générer votre dossier bancable, prêt à être lancé en cycle réel.
              </p>

              <ListePoints
                points={[
                  "Modèles pré-remplis par filière & origine de chaque montant",
                  "Simulateur 3 scénarios (BFR, trésorerie & crédit SYSCOHADA)",
                  "Export PDF professionnel & lancement direct dans Gestion",
                ]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/cultiplan"
                  className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline"
                >
                  <CalculatorIcon className="w-4.5 h-4.5" />
                  <span>Lancer Cultiplan</span>
                </Link>
                <Link
                  href="/explorer"
                  className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
                >
                  Explorer les filières
                </Link>
              </div>
            </div>

            {/* Maquette 3D inclinée restaurée et enrichie */}
            <div className="w-full lg:w-[55%] relative lg:min-h-[540px] flex items-center justify-center lg:[perspective:1200px]">
              <div className="w-full max-w-[660px] transition-transform duration-700 ease-out lg:[transform:rotateY(-8deg)_rotateX(4deg)] lg:[transform-style:preserve-3d]">
                <div className="bg-surface rounded-2xl border border-border shadow-xl w-full flex flex-col overflow-hidden">
                  <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-gradient-to-r from-[var(--ork-ref-primary-15)] to-[var(--ork-ref-primary-25)]">
                    <div className="flex items-center gap-3">
                      <span className="font-title font-bold text-white text-sm">Cultiplan</span>
                      <span className="text-[10.5px] text-white/70 font-medium">
                        Moteur 2.2.0 · Business Plan
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-[var(--cul-hero-sun)] text-[var(--cul-hero-sun-fg)] rounded-full text-[10.5px] font-bold">
                        Exporter PDF
                      </span>
                      <div className="w-7 h-7 rounded-full bg-white/15 text-white flex items-center justify-center text-[10px] font-bold">
                        AM
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-foreground text-[15px] mb-0.5">
                        Culture de Tomate — Contre-saison (Domaine de Kloto)
                      </div>
                      <div className="text-[11px] text-muted flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <MapPointIcon className="w-3.5 h-3.5 text-t-brand" />
                          Kpalimé, Togo
                        </span>
                        <span>1 hectare · Forage</span>
                        <span>3 scénarios vérifiés</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ork-use-background-success-subtle)]">
                      <div className="w-2 h-2 rounded-full bg-[var(--ork-use-background-success-bold)]" />
                      <span className="text-[10.5px] font-bold text-t-success">Rentable</span>
                    </div>
                  </div>

                  <div className="px-5 pt-4 pb-3">
                    <div className="bg-sunken border border-border rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[10px] text-muted font-bold uppercase tracking-wider mb-1 font-mono-numbers">
                          Marge nette prévisionnelle (réaliste)
                        </div>
                        <div className="text-2xl font-black text-foreground font-title font-mono-numbers tracking-tight">
                          529 000 <span className="text-sm text-muted font-bold font-sans">FCFA</span>
                        </div>
                        <div className="text-[11px] text-t-brand font-semibold mt-1">
                          BFR : 399 167 F · Couvert dès l&apos;apport initial
                        </div>
                      </div>
                      <div className="flex flex-col items-center shrink-0">
                        <div className="relative w-16 h-16">
                          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                            <circle
                              cx="18"
                              cy="18"
                              r="14"
                              fill="none"
                              stroke="var(--ork-use-border-default)"
                              strokeWidth="3"
                            />
                            <circle
                              cx="18"
                              cy="18"
                              r="14"
                              fill="none"
                              stroke="var(--ork-use-data-2-mark)"
                              strokeWidth="3"
                              strokeDasharray="69 100"
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-[11px] font-black text-t-action font-mono-numbers">
                              +79%
                            </span>
                          </div>
                        </div>
                        <span className="text-[9px] font-bold text-muted mt-1">Marge / Coûts</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-3 grid grid-cols-3 gap-3">
                    <div className="bg-sunken rounded-xl p-3 border border-border">
                      <div className="text-[9.5px] text-muted font-bold uppercase tracking-wider mb-1">
                        Revenus An 1
                      </div>
                      <div className="text-[15px] font-black text-foreground font-mono-numbers">
                        1,20M <span className="text-[9.5px] text-muted font-sans">F</span>
                      </div>
                    </div>
                    <div className="bg-sunken rounded-xl p-3 border border-border">
                      <div className="text-[9.5px] text-muted font-bold uppercase tracking-wider mb-1">
                        Charges totales
                      </div>
                      <div className="text-[15px] font-black text-foreground font-mono-numbers">
                        671K <span className="text-[9.5px] text-muted font-sans">F</span>
                      </div>
                    </div>
                    <div className="bg-sunken rounded-xl p-3 border border-border">
                      <div className="text-[9.5px] text-muted font-bold uppercase tracking-wider mb-1">
                        Optimiste
                      </div>
                      <div className="text-[15px] font-black text-t-success font-mono-numbers">
                        1,13M <span className="text-[9.5px] text-muted font-sans">F</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-4">
                    <div className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2.5">
                      Traçabilité des postes budgétaires
                    </div>
                    <div className="space-y-2">
                      <div>
                        <div className="flex justify-between text-[10.5px] mb-1">
                          <span className="font-bold text-foreground">
                            Référence validée (Intrants &amp; Main-d&apos;œuvre)
                          </span>
                          <span className="font-bold text-t-brand font-mono-numbers">85%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-sunken">
                          <div
                            className="h-full bg-brand rounded-full"
                            style={{ width: "85%" }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[10.5px] mb-1">
                          <span className="font-bold text-foreground">
                            Ajustements terrain (Irrigation contre-saison)
                          </span>
                          <span className="font-bold text-t-action font-mono-numbers">15%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-sunken">
                          <div
                            className="h-full bg-[var(--ork-use-data-2-mark)] rounded-full"
                            style={{ width: "15%" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 4.2 CULTISIA IA (SECTION SOMBRE INSPIRÉE CLICKUP BRAIN² + MAQUETTE 3D INCLINÉE) --- */}
      <section className="w-full bg-[var(--ork-ref-primary-15)] text-white px-4 sm:px-6 py-20 lg:py-28 overflow-hidden border-t border-white/10">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col lg:flex-row-reverse items-center gap-12 lg:gap-16">
            <div className="w-full lg:w-[45%] flex flex-col items-start text-left z-10">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <StarsIcon className="w-5 h-5 text-[var(--cul-hero-sun)]" />
                </div>
                <span className="font-title font-bold text-white text-lg tracking-tight">
                  Cultisia
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--ork-ref-primary-40)] text-white text-[10.5px] font-bold uppercase tracking-wider">
                  Copilote IA
                </span>
              </div>

              <h2 className="text-[clamp(30px,4vw,46px)] font-title font-bold text-white leading-[1.1] mb-5">
                Votre ingénieur agronome{" "}
                <span className="text-[var(--cul-hero-sun)]">en poche</span>
              </h2>

              <p className="text-[16.5px] text-white/85 mb-8 leading-relaxed max-w-lg m-0">
                Cultisia connaît vos sites, vos cycles, les prix locaux et notre référentiel validé. Elle analyse vos écarts, prépare vos tâches et reste fidèle à la règle d&apos;or :{" "}
                <strong className="text-white">l&apos;IA propose, le code calcule, l&apos;expert valide.</strong>
              </p>

              <div className="flex flex-col gap-4 mb-9 w-full">
                {[
                  "5 rôles complémentaires : experte, analyste, conceptrice, opératrice et guide",
                  "Connectée à votre exploitation, aux cours des prix et au référentiel validé",
                  "Garde-fous stricts : aucune posologie critique improvisée sans expert",
                ].map((pt) => (
                  <div key={pt} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-[var(--cul-hero-sun)] text-[var(--cul-hero-sun-fg)] flex items-center justify-center flex-shrink-0">
                      <CheckIcon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-white font-semibold text-[15px] leading-tight">
                      {pt}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/cultisia"
                  className="px-6 h-11 rounded-full bg-[var(--cul-hero-sun)] hover:bg-[var(--cul-hero-sun-hover)] text-[var(--cul-hero-sun-fg)] font-bold text-[14px] inline-flex items-center gap-2 no-underline transition-colors"
                >
                  <StarsIcon className="w-4 h-4" />
                  <span>Discuter avec Cultisia</span>
                </Link>
                <Link
                  href="/accueil"
                  className="px-5 h-11 rounded-full border border-white/25 bg-white/10 hover:bg-white/15 text-white font-semibold text-[14px] inline-flex items-center gap-2 no-underline transition-colors"
                >
                  Voir en action sur la démo
                </Link>
              </div>
            </div>

            {/* Maquette 3D inclinée Cultisia (style ClickUp Brain sombre haute précision) */}
            <div className="w-full lg:w-[55%] relative lg:min-h-[540px] flex items-center justify-center lg:[perspective:1200px]">
              <div className="w-full max-w-[660px] transition-transform duration-700 ease-out lg:[transform:rotateY(8deg)_rotateX(4deg)] lg:[transform-style:preserve-3d]">
                <div className="bg-[#131716] text-white rounded-2xl border border-white/15 shadow-2xl w-full flex overflow-hidden">
                  {/* Rail latéral */}
                  <div className="w-[50px] bg-black/30 border-r border-white/10 flex flex-col items-center py-4 gap-3.5 flex-shrink-0">
                    <div className="w-7 h-7 rounded-lg bg-[var(--ork-ref-primary-40)] flex items-center justify-center">
                      <StarsIcon className="w-4 h-4 text-white" />
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <CalculatorIcon className="w-4 h-4 text-white/60" />
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <ChecklistMinimalisticIcon className="w-4 h-4 text-white/60" />
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col min-w-0">
                    <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="font-title font-bold text-white text-sm">
                          Cultisia IA
                        </span>
                        <span className="text-[10.5px] text-white/60 font-mono-numbers uppercase tracking-wider">
                          CONTEXTE · DOMAINE DE KLOTO
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-[10px] font-bold">
                        Référentiel actif
                      </span>
                    </div>

                    <div className="p-5 space-y-4">
                      {/* Question utilisateur */}
                      <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 text-[12.5px] text-white/90">
                        <div className="text-[10px] uppercase tracking-wider text-white/50 font-bold mb-1 font-mono-numbers">
                          AKOUVI · DIRECTRICE
                        </div>
                        &ldquo;Je veux passer ma bande de poulets de 500 à 800 sujets. Est-ce que ça passe ?&rdquo;
                      </div>

                      {/* Réponse structurée avec garde-fous */}
                      <div className="rounded-xl bg-white/[0.07] border border-[var(--ork-ref-primary-40)]/50 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--cul-hero-sun)] font-mono-numbers">
                            ANALYSE CULTISIA · OUTIL CALCULER_PROJET
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-200 font-bold">
                            2 bloquants détectés
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                          <div className="rounded-lg bg-black/25 border border-white/10 p-2.5">
                            <div className="text-[10px] text-white/60">Marge estimée bande</div>
                            <div className="font-bold text-white text-[15px] font-mono-numbers">
                              971 800 F
                            </div>
                          </div>
                          <div className="rounded-lg bg-black/25 border border-white/10 p-2.5">
                            <div className="text-[10px] text-white/60">Trésorerie mois 1</div>
                            <div className="font-bold text-red-300 text-[15px] font-mono-numbers">
                              −1 615 000 F
                            </div>
                          </div>
                        </div>

                        <div className="text-[12px] text-white/85 leading-relaxed space-y-1">
                          <div>• Capacité actuelle de <strong>Poulailler 1</strong> : 500 places (extension nécessaire).</div>
                          <div>• Besoin de financement complémentaire de 1,62M FCFA avant vente.</div>
                        </div>
                      </div>

                      {/* Badges capacités */}
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10.5px] text-white/85">
                          Lecture prix locaux
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10.5px] text-white/85">
                          Saisie tâches (confirmée)
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10.5px] text-white/85">
                          Renvoi Expert si critique
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 4.3 CULTIMA (GESTION) --- */}
      <section className="w-full bg-sunken px-4 sm:px-6 py-20 lg:py-28 overflow-hidden border-t border-border">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            <div className="w-full lg:w-[45%] flex flex-col items-start text-left z-10">
              <div className="flex items-center gap-2.5 mb-5">
                <LogoSymbole label="Cultima" accentClass="text-t-action" />
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--ork-use-background-action-subtle)] text-t-action text-[11px] font-bold uppercase tracking-wider">
                  Espace Gestion
                </span>
              </div>

              <h2 className="text-[clamp(30px,4vw,46px)] font-title font-bold text-foreground leading-[1.1] mb-5">
                Gérez votre business{" "}
                <span className="text-muted font-semibold">au quotidien</span>
              </h2>

              <p className="text-[16.5px] text-muted font-sans mb-8 leading-relaxed max-w-lg m-0">
                Pilotez chaque site, activité et cycle selon votre niveau d&apos;aisance (Guidé, Assisté ou Autonome). Suivez les tâches « Aujourd&apos;hui », la trésorerie plan contre réel et les données terrain.
              </p>

              <ListePoints
                points={[
                  "Feuille de route « Aujourd'hui » et fiches techniques pas-à-pas",
                  "Journal des opérations, trésorerie et écarts Plan contre Réel",
                  "Équipe, temps de travail et onglet Terrain (parcelles & météo)",
                ]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/gestion"
                  className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline"
                >
                  <ChecklistMinimalisticIcon className="w-4.5 h-4.5" />
                  <span>Gérer mon business</span>
                </Link>
                <Link
                  href="/demander-une-demo"
                  className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
                >
                  Demander une démo
                </Link>
              </div>
            </div>

            {/* Maquette 3D inclinée Cultima restaurée */}
            <div className="w-full lg:w-[55%] relative lg:min-h-[500px] flex items-center justify-center lg:[perspective:1200px]">
              <div className="w-full max-w-[660px] transition-transform duration-700 ease-out lg:[transform:rotateY(-8deg)_rotateX(4deg)] lg:[transform-style:preserve-3d]">
                <div className="bg-surface rounded-2xl border border-border shadow-xl w-full flex flex-col overflow-hidden">
                  <div className="px-5 py-3 border-b border-border flex items-center justify-between bg-sunken">
                    <div className="flex items-center gap-3">
                      <span className="font-title font-bold text-t-action text-sm">Cultima</span>
                      <span className="text-[10.5px] text-muted font-medium">
                        Gestion · Cycles &amp; Finances
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[10px] font-bold">
                        4 cycles actifs
                      </span>
                      <div className="w-7 h-7 rounded-full bg-[var(--ork-use-background-action-subtle)] text-t-action flex items-center justify-center text-[10px] font-bold">
                        KA
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col gap-4 bg-background">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-surface p-3 rounded-xl border border-border">
                        <div className="text-[10px] text-muted font-bold mb-1 uppercase tracking-wider">
                          Trésorerie
                        </div>
                        <div className="text-[17px] font-bold text-foreground font-mono-numbers">
                          1 850 000 F
                        </div>
                      </div>
                      <div className="bg-surface p-3 rounded-xl border border-border">
                        <div className="text-[10px] text-muted font-bold mb-1 uppercase tracking-wider">
                          Dépenses (Tomate)
                        </div>
                        <div className="text-[17px] font-bold text-t-danger font-mono-numbers">
                          241 000 F
                        </div>
                      </div>
                      <div className="bg-[var(--ork-use-background-action-subtle)] p-3 rounded-xl border border-border">
                        <div className="text-[10px] text-t-action font-bold mb-1 uppercase tracking-wider">
                          Marges prévues
                        </div>
                        <div className="text-[17px] font-bold text-t-action font-mono-numbers">
                          1 487 675 F
                        </div>
                      </div>
                    </div>

                    <div className="bg-surface rounded-xl border border-border p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[13px] font-bold text-foreground m-0">
                          Aujourd&apos;hui · Actions prioritaires
                        </h3>
                        <span className="text-[10.5px] font-semibold text-muted">
                          Guidé &amp; Assisté
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3 p-2.5 bg-sunken/50 rounded-lg border border-border/60">
                          <input
                            type="checkbox"
                            readOnly
                            aria-label="Réserver les acheteurs"
                            className="w-4 h-4 rounded border-border accent-[var(--ork-use-text-brand)]"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-[12px] font-semibold text-foreground block">
                              Réserver les acheteurs (Poulet bande 2)
                            </span>
                            <span className="text-[10.5px] text-muted">
                              Issu du bilan bande 1 · Poulailler 1
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-[var(--ork-use-background-success-subtle)] text-t-success rounded-full shrink-0">
                            Guidé
                          </span>
                        </div>
                        <div className="flex items-center gap-3 p-2.5 rounded-lg border border-border/60">
                          <input
                            type="checkbox"
                            readOnly
                            aria-label="Désherber entre les lignes"
                            className="w-4 h-4 rounded border-border accent-[var(--ork-use-text-brand)]"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-[12px] font-semibold text-foreground block">
                              Désherber entre les lignes (Parcelle P1)
                            </span>
                            <span className="text-[10.5px] text-muted">
                              2 jours de retard · Fiche métier disponible
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-[var(--cul-pill-active-bg)] text-t-brand rounded-full shrink-0">
                            Assisté
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- 4.4 EXPERTS CULTISO & TERRAIN (EX-CULTISEIL) --- */}
      <section className="w-full bg-background px-4 sm:px-6 py-20 lg:py-28 overflow-hidden border-t border-border">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col lg:flex-row-reverse items-center gap-12 lg:gap-16">
            <div className="w-full lg:w-[45%] flex flex-col items-start text-left z-10">
              <div className="flex items-center gap-2.5 mb-5">
                <LogoSymbole label="Experts Cultiso" />
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11px] font-bold uppercase tracking-wider">
                  Conseil &amp; Validation
                </span>
              </div>

              <h2 className="text-[clamp(30px,4vw,46px)] font-title font-bold text-foreground leading-[1.1] mb-5">
                Produisez avec précision,{" "}
                <span className="text-muted font-semibold">validé par des experts</span>
              </h2>

              <p className="text-[16.5px] text-muted font-sans mb-8 leading-relaxed max-w-lg m-0">
                Reliez vos données terrain (météo locale, parcelles, alertes sanitaires) à de vrais conseillers agronomes et vétérinaires. Aucune dose sensible n&apos;est improvisée : chaque décision critique est vérifiée par un humain qualifié.
              </p>

              <ListePoints
                points={[
                  "Demande d'avis contextualisée avec votre dossier chiffré en 1 clic",
                  "Vérification de business plan bancable avant dépôt en institution",
                  "Validation stricte des fiches phytosanitaires et programmes vaccinaux",
                ]}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/experts"
                  className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline"
                >
                  <ShieldCheckIcon className="w-4.5 h-4.5" />
                  <span>Consulter un expert</span>
                </Link>
                <Link
                  href="/cas-clients"
                  className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
                >
                  Voir un dossier type
                </Link>
              </div>
            </div>

            {/* Maquette 3D inclinée Experts / Cultiseil restaurée */}
            <div className="w-full lg:w-[55%] relative lg:min-h-[540px] flex items-center justify-center lg:[perspective:1200px]">
              <div className="w-full max-w-[660px] transition-transform duration-700 ease-out lg:[transform:rotateY(8deg)_rotateX(4deg)] lg:[transform-style:preserve-3d]">
                <div className="bg-surface rounded-2xl border border-border shadow-xl w-full flex overflow-hidden">
                  <div className="w-[44px] sm:w-[50px] bg-[var(--ork-ref-primary-15)] flex flex-col items-center py-4 gap-3.5 flex-shrink-0">
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                      <ShieldCheckIcon className="w-4 h-4 text-white" />
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <HomeSmileIcon className="w-4 h-4 text-white/60" />
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col min-w-0">
                    <div className="px-4 sm:px-5 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-title font-bold text-foreground text-sm">
                          Experts Cultiso
                        </span>
                        <span className="text-[10.5px] text-muted font-medium">
                          Accompagnement Technique
                        </span>
                      </div>
                      <div className="px-2.5 py-0.5 bg-[var(--ork-use-background-danger-subtle)] border border-border rounded-full text-[10px] font-bold text-t-danger flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--ork-use-background-danger-bold)]" />
                        1 validation requise
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 pt-4 pb-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-sunken rounded-xl p-3 border border-border">
                        <div className="font-bold text-foreground text-[12px]">
                          Domaine de Kloto · Parcelle P1
                        </div>
                        <div className="text-[10.5px] text-muted mt-0.5">
                          Tomate contre-saison • 1 ha
                        </div>
                      </div>
                      <div className="bg-sunken rounded-xl p-3 border border-border flex items-center justify-between gap-2">
                        <div>
                          <div className="text-lg font-black text-foreground font-mono-numbers leading-none">
                            32°C
                          </div>
                          <div className="text-[9.5px] text-muted font-bold mt-1">Humid. 78%</div>
                        </div>
                        <div className="px-2.5 py-1 rounded-lg bg-[var(--ork-use-background-danger-subtle)] text-[10px] font-bold text-t-danger inline-flex items-center gap-1">
                          <DangerTriangleIcon className="w-3.5 h-3.5" />
                          <span>Alerte sanitaire</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 pb-3">
                      <div className="bg-sunken rounded-xl border border-border p-4">
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="text-[11.5px] font-bold text-foreground">
                            Itinéraire Technique — Jour 37/73
                          </div>
                          <div className="text-[10.5px] font-bold text-t-brand bg-selected px-2 py-0.5 rounded font-mono-numbers">
                            50%
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-surface border border-border mb-3.5">
                          <div className="h-full bg-brand rounded-full" style={{ width: "50%" }} />
                        </div>
                        <div className="bg-[var(--ork-use-background-danger-subtle)] px-3 py-2 rounded-lg border border-border">
                          <div className="text-[11px] font-bold text-t-danger">
                            Traitement préventif fongique (J+5)
                          </div>
                          <div className="text-[10px] text-muted mt-0.5">
                            Produit, dose et délai avant récolte bloqués jusqu&apos;à validation expert.
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 sm:px-5 pb-4">
                      <div className="bg-sunken rounded-xl border border-border p-3.5">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-[var(--ork-ref-primary-25)] text-white flex items-center justify-center text-[9px] font-bold">
                            CE
                          </div>
                          <div className="text-[11px]">
                            <span className="font-bold text-foreground">Conseiller Experts Cultiso</span>
                            <span className="text-muted ml-1">• Agronome vérificateur</span>
                          </div>
                        </div>
                        <div className="bg-surface rounded-lg p-2.5 border border-border text-[11px] text-muted leading-relaxed">
                          &ldquo;Dossier reçu avec historique parcelle et météo. Validation du programme préventif et du DAR transmise avant application.&rdquo;
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
