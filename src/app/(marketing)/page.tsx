import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CalculatorIcon, EyeIcon } from "@solar-icons/react/linear";
import { WorkflowSection } from "@/components/home/WorkflowSection";
import { EspacesSection } from "@/components/home/EspacesSection";
import { VitrinesProduit3D } from "@/components/home/VitrinesProduit3D";
import { MarchePrixSection } from "@/components/home/MarchePrixSection";

export default function Home() {
  return (
    <div className="w-full flex-grow flex flex-col items-center">
      {/* --- 1. HERO SECTION --- */}
      <section className="relative w-full px-4 sm:px-6 pt-14 pb-16 lg:pt-16 lg:pb-24 flex items-center bg-[var(--ork-ref-primary-15)] overflow-hidden">
        {/* Image d'arrière-plan avec voile sarcelle sombre Orkedio */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--ork-ref-primary-15)] via-[var(--ork-ref-primary-15)]/92 to-[var(--ork-ref-primary-15)]/30 z-10" />
          <Image
            src="/hero-bg.jpeg"
            alt="Agriculteur dans une serre"
            fill
            priority
            sizes="100vw"
            className="object-cover object-right md:object-center"
          />
        </div>

        <div className="max-w-[1200px] w-full mx-auto relative z-20">
          <div className="max-w-[820px] flex flex-col items-start">
            {/* Pastille en haut conservée et soignée façon ClickUp */}
            <Link
              href="#processus"
              className="group mb-5 md:mb-6 inline-flex items-center gap-2 sm:gap-3 pr-3 sm:pr-5 pl-1.5 py-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md hover:bg-white/15 hover:border-white/30 transition-all duration-300 w-fit max-w-full overflow-hidden no-underline"
            >
              <span className="bg-[var(--ork-ref-primary-40)] text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-widest px-2.5 sm:px-3 py-0.5 rounded-full shrink-0">
                Cultiso
              </span>
              <span className="text-[11.5px] sm:text-[13.5px] text-white/95 font-medium tracking-wide truncate">
                <span className="sm:hidden">Écosystème intelligent de gestion agrobusiness</span>
                <span className="hidden sm:inline">
                  L&apos;écosystème intelligent de gestion pour l&apos;agrobusiness
                </span>
              </span>
              <ArrowRightIcon className="w-3.5 h-3.5 text-white/75 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            {/* H1 inchangé comme demandé */}
            <h1 className="mb-5 md:mb-6 text-[clamp(36px,6vw,66px)] font-title font-bold text-white leading-[1.05] tracking-[-0.03em]">
              <span className="sm:whitespace-nowrap">L&apos;agribusiness africain,</span>{" "}
              <br className="hidden sm:block" />
              <span className="text-[var(--cul-hero-sun)] sm:whitespace-nowrap">
                sans improvisation.
              </span>
            </h1>

            {/* Sous-titre amélioré : clair, lisible, sans surcharge visuelle */}
            <p className="mb-7 md:mb-9 text-[16.5px] sm:text-[18.5px] leading-[1.55] text-white/90 font-sans max-w-2xl">
              Repérez les meilleures opportunités, simulez la rentabilité de vos projets en FCFA avant d&apos;investir, pilotez votre exploitation au jour le jour et vendez vos récoltes au meilleur prix — dans un seul logiciel pensé pour le terrain.
            </p>

            {/* Deux boutons CTA complémentaires */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3.5 sm:gap-4 w-full sm:w-auto">
              <div className="flex flex-col items-center sm:items-start gap-1.5">
                <Link
                  href="/cultiplan"
                  className="group w-full sm:w-auto px-7 h-[52px] text-[15.5px] font-bold bg-[var(--cul-hero-sun)] hover:bg-[var(--cul-hero-sun-hover)] text-[var(--cul-hero-sun-fg)] rounded-full transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2.5 no-underline whitespace-nowrap"
                >
                  <CalculatorIcon className="w-5 h-5 shrink-0" />
                  <span>Simuler mon projet</span>
                  <ArrowRightIcon className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <span className="text-[11.5px] text-white/70 font-medium pl-2">
                  Compte gratuit · Une simulation offerte
                </span>
              </div>

              <div className="flex flex-col items-center sm:items-start gap-1.5">
                <Link
                  href="/demander-une-demo"
                  className="w-full sm:w-auto px-6 h-[52px] text-[15.5px] font-semibold border border-white/30 bg-white/10 hover:bg-white/15 text-white rounded-full transition-all duration-200 flex items-center justify-center gap-2 no-underline whitespace-nowrap backdrop-blur-sm"
                >
                  <EyeIcon className="w-5 h-5 shrink-0 text-[var(--cul-hero-sun)]" />
                  <span>Demander une démo</span>
                </Link>
                <span className="text-[11.5px] text-white/70 font-medium pl-2">
                  Présentation en réunion, à ta demande
                </span>
              </div>
            </div>

            {/* Repères factuels en pied de hero */}
            <div className="mt-7 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-white/80">
              <span>5 espaces reliés (Projets, Gestion, Marché, Experts, Accueil)</span>
              <span className="hidden sm:inline opacity-40">•</span>
              <Link
                href="/cours-des-prix"
                className="text-white/95 font-semibold hover:underline no-underline"
              >
                Cours des prix en direct
              </Link>
              <span className="hidden sm:inline opacity-40">•</span>
              <Link
                href="/register"
                className="text-[var(--cul-hero-sun)] font-semibold hover:underline no-underline"
              >
                Rejoindre la bêta privée →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- 2. WORKFLOW « L'IMPROVISATION RUINE VOS INVESTISSEMENTS » (RESTAURÉ & AMÉLIORÉ) --- */}
      <WorkflowSection />

      {/* --- 3. MATRICE ARCHITECTURALE 1PX INSPIRÉE CLICKUP (5 ESPACES + COUCHES) --- */}
      <EspacesSection />

      {/* --- 4.1 -> 4.4 VITRINES PRODUITS AVEC MAQUETTES 3D INCLINÉES --- */}
      <VitrinesProduit3D />

      {/* --- 4.5 MARCHÉ : « SUIVEZ LES COURS DES PRIX, VENDEZ ET ACHETEZ MIEUX » (MAQUETTE 3D) --- */}
      <MarchePrixSection />

      {/* --- 5. CTA FINAL --- */}
      <section className="w-full bg-background px-4 sm:px-6 py-20 lg:py-28 border-t border-border">
        <div className="max-w-[960px] mx-auto text-center flex flex-col items-center">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-semibold mb-5">
            Bêta privée ouverte · Outils publics en accès libre
          </span>

          <h2 className="text-[clamp(30px,5vw,52px)] font-title font-bold text-foreground leading-[1.1] mb-5 tracking-[-0.02em]">
            Prêt à structurer votre projet agricole ?
          </h2>

          <p className="text-[16.5px] md:text-[18.5px] text-muted font-sans mb-10 max-w-[620px] leading-relaxed">
            Calculez votre rentabilité sans créer de compte avec Cultiplan, explorez la ferme de démonstration ou demandez votre accès à la bêta privée.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
            <Link
              href="/cultiplan"
              className="group cul-focus cul-btn-primary cul-btn-lg cul-btn-pill !px-8 w-full sm:w-auto no-underline"
            >
              <span>Simuler mon projet</span>
              <ArrowRightIcon className="w-4.5 h-4.5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <Link
              href="/demander-une-demo"
              className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill !px-7 w-full sm:w-auto no-underline"
            >
              Demander une démo
            </Link>
            <Link
              href="/register"
              className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill !px-7 w-full sm:w-auto no-underline"
            >
              Rejoindre la bêta
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
