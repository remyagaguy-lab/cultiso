"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button, Checkbox, Input, Select, Switch } from "antd";
import {
  ArrowLeft,
  Check,
  Copy,
  Moon,
  Sparkles,
  Sun,
  ShieldCheck,
  Sprout,
  Fish,
  Factory,
  Wrench,
  Store,
  Tractor,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import { setCultisoTheme, type CultisoThemeMode } from "@/components/ui/DsThemeProvider";

function subscribeTheme(cb: () => void) {
  if (typeof document === "undefined") return () => {};
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

function getThemeSnapshot(): CultisoThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): CultisoThemeMode {
  return "light";
}

type SwatchSpec = {
  nom: string;
  token: string;
  cssVar: string;
  hexClair: string;
  hexNuit: string;
  contraste: string;
  usage: string;
};

const SURFACES: SwatchSpec[] = [
  {
    nom: "Canvas Lin Minéral",
    token: "--ork-use-surface-default",
    cssVar: "var(--ork-use-surface-default)",
    hexClair: "#F5F4EF",
    hexNuit: "#131514",
    contraste: "Base 92 %",
    usage: "Fond de l'espace de travail et des pages applicatives.",
  },
  {
    nom: "Carte Élevée",
    token: "--ork-use-surface-raised",
    cssVar: "var(--ork-use-surface-raised)",
    hexClair: "#FFFFFF",
    hexNuit: "#1A1D1B",
    contraste: "Liseré 1px",
    usage: "Cartes de données, formulaires et modules (zéro ombre lourde).",
  },
  {
    nom: "Pierre Douce (Creux)",
    token: "--ork-use-surface-sunken",
    cssVar: "var(--ork-use-surface-sunken)",
    hexClair: "#ECEAE3",
    hexNuit: "#0D0F0E",
    contraste: "Zone neutre",
    usage: "En-têtes de tableaux, zones creuses, rail secondaire.",
  },
  {
    nom: "Superposition (Overlay)",
    token: "--ork-use-surface-overlay",
    cssVar: "var(--ork-use-surface-overlay)",
    hexClair: "#FFFFFF",
    hexNuit: "#222624",
    contraste: "Menus / Modales",
    usage: "Popovers, listes déroulantes et tiroirs latéraux.",
  },
];

const ENCRES: SwatchSpec[] = [
  {
    nom: "Display (Titres)",
    token: "--cul-ink-display",
    cssVar: "var(--cul-ink-display)",
    hexClair: "#151816",
    hexNuit: "#F2F1EC",
    contraste: "16.2:1 / 16.2:1",
    usage: "Titres et montants FCFA majeurs (jamais en remplissage de bouton).",
  },
  {
    nom: "Corps de texte",
    token: "--ork-use-text-default",
    cssVar: "var(--ork-use-text-default)",
    hexClair: "#232724",
    hexNuit: "#DCE0DD",
    contraste: "15.1:1 / 12.8:1",
    usage: "Texte courant, libellés de champs et cellules de tableau.",
  },
  {
    nom: "Encre Secondaire",
    token: "--ork-use-text-subtle",
    cssVar: "var(--ork-use-text-subtle)",
    hexClair: "#525853",
    hexNuit: "#A3ABA6",
    contraste: "7.3:1 / 7.2:1",
    usage: "Descriptions, en-têtes de colonnes et navigation au repos.",
  },
  {
    nom: "Méta Lisible Soleil",
    token: "--cul-ink-muted",
    cssVar: "var(--cul-ink-muted)",
    hexClair: "#636964",
    hexNuit: "#8E9691",
    contraste: "5.1:1 / 5.6:1",
    usage: "Horodatages, unités et sous-titres discrets (WCAG AA plein soleil).",
  },
];

const ROLES_CHROMATIQUES = [
  {
    role: "Action Principale (CTA)",
    nom: "Sarcelle Cultiso",
    bgVar: "var(--cul-action-solid)",
    fgVar: "var(--cul-action-fg)",
    pillBgVar: "var(--cul-pill-active-bg)",
    pillFgVar: "var(--cul-pill-active-fg)",
    hexClair: "#007468",
    hexNuit: "#2EB8A6",
    ratio: "5.7:1 clair · 7.0:1 nuit",
    regle: "Bouton primaire unique par zone (zéro bouton noir, façon intérieur ClickUp). Onglets en pilule teintée.",
  },
  {
    role: "Marque & Sélection",
    nom: "Sarcelle Douce",
    bgVar: "var(--cul-brand-solid)",
    fgVar: "var(--ork-use-text-on-brand-bold)",
    pillBgVar: "var(--cul-brand-subtle)",
    pillFgVar: "var(--ork-use-text-selected)",
    hexClair: "#007468",
    hexNuit: "#3EC4B2",
    ratio: "5.7:1 / 6.8:1 pill",
    regle: "Identité logo, sélection dans les menus et listes, coches et onglets/filtres actifs teintés.",
  },
  {
    role: "Soleil / Terre Cuite",
    nom: "Signature Éditoriale",
    bgVar: "var(--cul-soleil-solid)",
    fgVar: "#FFFFFF",
    pillBgVar: "var(--cul-soleil-subtle)",
    pillFgVar: "var(--cul-soleil-fg)",
    hexClair: "#C8501C",
    hexNuit: "#F28B5E",
    ratio: "4.6:1 / 6.0:1 pill",
    regle: "Soleil du logo (#D0541F), jalons clés et héro marketing (--cul-hero-sun #F0B43A sur sombre).",
  },
  {
    role: "Liens & Focus",
    nom: "Bleu Signal",
    bgVar: "var(--cul-blue-mark)",
    fgVar: "#FFFFFF",
    pillBgVar: "var(--cul-blue-subtle)",
    pillFgVar: "var(--cul-blue-fg)",
    hexClair: "#1463CC",
    hexNuit: "#64A8FF",
    ratio: "5.7:1 / 6.4:1 pill",
    regle: "Liens hypertextes, anneau de focus clavier 2px et filtres contextuels.",
  },
  {
    role: "Intelligence IA",
    nom: "Cultisia Indigo",
    bgVar: "var(--cul-violet-solid)",
    fgVar: "#FFFFFF",
    pillBgVar: "var(--cul-violet-subtle)",
    pillFgVar: "var(--cul-violet-fg)",
    hexClair: "#5B42DF",
    hexNuit: "#A291FF",
    ratio: "6.4:1 / 6.8:1 pill",
    regle: "Réservé exclusivement aux actions, suggestions et chat plein écran de Cultisia.",
  },
  {
    role: "Succès / Au vert",
    nom: "Émeraude Terrain",
    bgVar: "var(--cul-emerald-solid)",
    fgVar: "#FFFFFF",
    pillBgVar: "var(--cul-feu-vert-bg)",
    pillFgVar: "var(--cul-feu-vert-fg)",
    hexClair: "#137A3C",
    hexNuit: "#44C77A",
    ratio: "5.4:1 / 6.1:1 pill",
    regle: "Séparé en teinte du Sarcelle : validations, cycles viables et feux au vert.",
  },
  {
    role: "Attention / Récolte",
    nom: "Ambre Calibré",
    bgVar: "var(--cul-amber-solid)",
    fgVar: "#151816",
    pillBgVar: "var(--cul-feu-orange-bg)",
    pillFgVar: "var(--cul-feu-orange-fg)",
    hexClair: "#9A5504",
    hexNuit: "#F2AA3A",
    ratio: "5.7:1 / 6.2:1 pill",
    regle: "Alertes modérées, hypothèses à confirmer et étoiles de notation (#D4910A).",
  },
  {
    role: "Critique / Danger",
    nom: "Rouge Franc",
    bgVar: "var(--cul-danger-solid)",
    fgVar: "#FFFFFF",
    pillBgVar: "var(--cul-feu-rouge-bg)",
    pillFgVar: "var(--cul-feu-rouge-fg)",
    hexClair: "#C42026",
    hexNuit: "#FF7670",
    ratio: "5.9:1 / 6.0:1 pill",
    regle: "Décalé du Soleil Terre cuite pour signaler sans ambiguïté erreurs, retards et risques.",
  },
];

const TYPES_ACTIVITE = [
  { nom: "Production végétale", accent: "data.4 · Vert", token: "--cul-domain-vegetal", icone: Sprout },
  { nom: "Production animale", accent: "data.6 · Or", token: "--cul-domain-animal", icone: Tractor },
  { nom: "Halieutique", accent: "data.3 · Bleu", token: "--cul-domain-halieutique", icone: Fish },
  { nom: "Transformation", accent: "data.2 · Orange", token: "--cul-domain-transformation", icone: Factory },
  { nom: "Services agricoles", accent: "data.5 · Indigo", token: "--cul-domain-services", icone: Wrench },
  { nom: "Négoce & Intrants", accent: "data.1 · Rose", token: "--cul-domain-negoce", icone: Store },
];

const ORIGINES = [
  { libelle: "Référentiel validé expert", classe: "cul-teinte-reference", role: "Donnée certifiée bancable" },
  { libelle: "Ajustée au terrain", classe: "cul-teinte-ajustee", role: "Calibrée sur le site réel" },
  { libelle: "Mesurée (capteur/relevé)", classe: "cul-teinte-mesure", role: "Observation terrain datée" },
  { libelle: "Estimation / Hypothèse", classe: "cul-teinte-estimation", role: "À valider avant banque" },
  { libelle: "Proposée par Cultisia", classe: "cul-teinte-proposee", role: "Suggestion contextualisée" },
  { libelle: "Saisie utilisateur", classe: "cul-teinte-saisie", role: "Entrée manuelle entrepreneur" },
];

const LIGNES_TABLE_DEMO = [
  { activite: "Tomate Plein Champ · Parcelle B2", cycle: "Campagne sèche", origine: "Référentiel validé", classeOrigine: "cul-teinte-reference", budget: "1 450 000 FCFA", feu: "vert", etat: "Conforme" },
  { activite: "Poulet de chair · Bâtiment 1", cycle: "Bande de mars", origine: "Ajustée terrain", classeOrigine: "cul-teinte-ajustee", budget: "2 890 000 FCFA", feu: "orange", etat: "Marge serrée" },
  { activite: "Transformation Gari · Unité Tsévié", cycle: "Lot semaine 12", origine: "Proposée Cultisia", classeOrigine: "cul-teinte-proposee", budget: "920 000 FCFA", feu: "rouge", etat: "Retard pesée" },
];

function CopyBadge({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      className="cul-focus inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-sunken hover:bg-border text-[11px] font-medium text-[var(--ork-use-text-subtle)] cursor-pointer border-0 transition-colors"
      title={`Copier ${text}`}
    >
      <span className="truncate max-w-[180px]">{text}</span>
      {copied ? <Check className="w-3 h-3 text-[var(--cul-emerald-fg)] shrink-0" /> : <Copy className="w-3 h-3 shrink-0 opacity-70" />}
    </button>
  );
}

export function DesignSystemShowcase() {
  const mode = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const [railActif, setRailActif] = useState("budgets");
  const [tabActif, setTabActif] = useState("tous");
  const [antdSwitch, setAntdSwitch] = useState(true);
  const [antdCheck, setAntdCheck] = useState(true);

  const toggleTheme = () => {
    setCultisoTheme(mode === "dark" ? "light" : "dark");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Barre supérieure sticky de validation */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/accueil"
              className="cul-focus inline-flex items-center gap-1.5 px-3 min-h-9 rounded-full border border-border bg-surface hover:bg-sunken text-[12.5px] font-semibold text-foreground no-underline shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Retour à l&apos;app</span>
            </Link>
            <Logo
              variant="horizontal"
              size="sm"
              tone={mode === "dark" ? "on-dark" : "on-light"}
              className="w-[108px] shrink-0"
            />
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-sunken text-[11px] font-bold tracking-[0.04em] uppercase text-[var(--ork-use-text-subtle)]">
              DS v3 · Lin Minéral &amp; Basalte
            </span>
          </div>

          <nav aria-label="Sections du design system" className="hidden lg:flex items-center gap-1">
            {[
              { href: "#principes", label: "92 / 5 / 3" },
              { href: "#surfaces", label: "Surfaces & Encres" },
              { href: "#roles", label: "Couleurs sémantiques" },
              { href: "#metier", label: "Écosystème" },
              { href: "#composants", label: "Composants" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="cul-focus px-3 py-1.5 rounded-full text-[13px] font-medium text-[var(--ork-use-text-subtle)] hover:text-foreground hover:bg-sunken no-underline transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="cul-focus cul-btn-secondary !min-h-9"
              aria-label={mode === "dark" ? "Passer au mode clair" : "Passer au mode nuit"}
            >
              {mode === "dark" ? (
                <>
                  <Sun className="w-4 h-4 text-[var(--cul-star-gold)]" aria-hidden="true" />
                  <span>Mode clair</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Mode nuit</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {/* En-tête de présentation */}
        <section id="principes" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 cul-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="cul-badge-statut cul-badge-statut--brand">Validation interne</span>
                <span className="cul-badge-statut cul-badge-statut--neutral">WCAG AA vérifié</span>
                <span className="cul-badge-statut cul-badge-statut--violet">Cultisia prête</span>
              </div>
              <h1 className="m-0 font-title text-[clamp(28px,4vw,42px)] leading-[1.08] tracking-[-0.03em] font-bold text-[var(--cul-ink-display)]">
                Lin Minéral &amp; Basalte : le socle chromatique de Cultiso.
              </h1>
              <p className="m-0 text-[15px] leading-6 text-[var(--ork-use-text-subtle)] max-w-2xl">
                Inspiré de l&apos;ergonomie intérieure de ClickUp et de la sobriété de Gleap, Relate, Reworkd, Micro et Buddy : 92 % de neutres minéraux calibrés pour le plein soleil, zéro bouton noir, un CTA Sarcelle net fidèle au logo, des onglets teintés aérés, et chaque statut séparé pour lire vos exploitations en un coup d&apos;œil.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
              <div>
                <p className="m-0 font-title text-2xl font-bold text-[var(--cul-ink-display)] font-mono-numbers">92 %</p>
                <p className="m-0 text-[12px] text-[var(--cul-ink-muted)] mt-0.5">Surfaces minérales &amp; encres</p>
              </div>
              <div>
                <p className="m-0 font-title text-2xl font-bold text-[var(--ork-use-text-brand)] font-mono-numbers">5 %</p>
                <p className="m-0 text-[12px] text-[var(--cul-ink-muted)] mt-0.5">Sarcelle marque &amp; sélection</p>
              </div>
              <div>
                <p className="m-0 font-title text-2xl font-bold text-[var(--cul-soleil-fg)] font-mono-numbers">3 %</p>
                <p className="m-0 text-[12px] text-[var(--cul-ink-muted)] mt-0.5">Signaux métier, IA &amp; soleil</p>
              </div>
            </div>
          </div>

          {/* Carte identité Logo + Aperçu Hero sombre */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="cul-card p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                  Identité préservée (#007468 · #D0541F)
                </span>
                <span className="cul-badge-statut cul-badge-statut--soleil">SVG officiel</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[12px] border border-[#E2DFD5] bg-[#F5F4EF] p-4 flex flex-col items-center justify-center gap-2 min-h-[100px]">
                  <Logo variant="horizontal" size="sm" tone="on-light" className="w-[120px]" />
                  <span className="text-[11px] font-medium text-[#525853]">Sur Lin Minéral #F5F4EF</span>
                </div>
                <div className="rounded-[12px] border border-[#2B302D] bg-[#131514] p-4 flex flex-col items-center justify-center gap-2 min-h-[100px]">
                  <Logo variant="horizontal" size="sm" tone="on-dark" className="w-[120px]" />
                  <span className="text-[11px] font-medium text-[#A3ABA6]">Sur Basalte Nuit #131514</span>
                </div>
              </div>
            </div>

            <div className="rounded-[16px] bg-[var(--ork-ref-primary-15)] p-5 text-white border border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-[0.05em] text-[var(--cul-hero-sun)] block mb-1">
                  Accent marketing sur fond sombre
                </span>
                <p className="m-0 font-title text-[16px] font-bold leading-snug">
                  L&apos;agribusiness, <span className="text-[var(--cul-hero-sun)]">sans improvisation.</span>
                </p>
              </div>
              <button
                type="button"
                className="px-4 h-9 rounded-full bg-[var(--cul-hero-sun)] hover:bg-[var(--cul-hero-sun-hover)] text-[var(--cul-hero-sun-fg)] text-[12.5px] font-bold border-0 shrink-0 cursor-pointer"
              >
                Simuler
              </button>
            </div>
          </div>
        </section>

        {/* Section Surfaces & Encres */}
        <section id="surfaces" className="space-y-6">
          <div>
            <h2 className="m-0 font-title text-[22px] font-bold tracking-[-0.02em] text-[var(--cul-ink-display)]">
              1. Surfaces minérales &amp; hiérarchie d&apos;encres à 4 niveaux
            </h2>
            <p className="m-0 mt-1 text-[14px] text-[var(--ork-use-text-subtle)]">
              Fini les neutres verts plastiques et les textes grisés illisibles au soleil : zéro noir pur (#000000), chaque texte dépasse 5:1.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SURFACES.map((s) => (
              <div key={s.token} className="cul-card p-4 flex flex-col gap-3">
                <div
                  className="h-20 rounded-[10px] border border-border flex items-end justify-between p-2.5"
                  style={{ backgroundColor: s.cssVar }}
                >
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-[6px] bg-surface/90 text-[var(--cul-ink-display)] border border-border">
                    {mode === "dark" ? s.hexNuit : s.hexClair}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--cul-ink-muted)]">{s.contraste}</span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="m-0 font-title text-[14.5px] font-bold text-[var(--cul-ink-display)]">{s.nom}</h3>
                  <p className="m-0 text-[12.5px] leading-[1.45] text-[var(--ork-use-text-subtle)]">{s.usage}</p>
                  <CopyBadge text={s.token} />
                </div>
              </div>
            ))}
          </div>

          <div className="cul-card overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border">
              {ENCRES.map((e) => (
                <div key={e.token} className="p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-border shrink-0"
                        style={{ backgroundColor: e.cssVar }}
                        aria-hidden="true"
                      />
                      <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                        {e.nom}
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold font-mono-numbers text-[var(--cul-emerald-fg)]">
                      {e.contraste}
                    </span>
                  </div>
                  <p className="m-0 font-title text-[18px] font-bold leading-snug" style={{ color: e.cssVar }}>
                    1 450 000 FCFA
                  </p>
                  <p className="m-0 text-[12.5px] text-[var(--ork-use-text-subtle)]">{e.usage}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <CopyBadge text={e.token} />
                    <span className="text-[11px] font-mono-numbers text-[var(--cul-ink-muted)]">
                      {mode === "dark" ? e.hexNuit : e.hexClair}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section Rôles Chromatiques */}
        <section id="roles" className="space-y-6">
          <div>
            <h2 className="m-0 font-title text-[22px] font-bold tracking-[-0.02em] text-[var(--cul-ink-display)]">
              2. Architecture des rôles chromatiques (zéro collision)
            </h2>
            <p className="m-0 mt-1 text-[14px] text-[var(--ork-use-text-subtle)]">
              Chaque couleur porte un sens unique : l&apos;action Basalte n&apos;alerte jamais, le Sarcelle reste identitaire, l&apos;Indigo signe Cultisia, et les trois feux se lisent instantanément.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {ROLES_CHROMATIQUES.map((r) => (
              <div key={r.role} className="cul-card p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                      {r.role}
                    </span>
                    <span className="text-[11px] font-mono-numbers text-[var(--ork-use-text-subtle)]">
                      {mode === "dark" ? r.hexNuit : r.hexClair}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-11 flex-1 rounded-[10px] px-3 flex items-center justify-between text-[13px] font-bold"
                      style={{ backgroundColor: r.bgVar, color: r.fgVar }}
                    >
                      <span>{r.nom}</span>
                      <span className="text-[11px] opacity-90">Plein</span>
                    </div>
                    <div
                      className="h-11 px-3 rounded-[10px] flex items-center justify-center text-[12px] font-bold shrink-0"
                      style={{ backgroundColor: r.pillBgVar, color: r.pillFgVar }}
                    >
                      Badge
                    </div>
                  </div>

                  <p className="m-0 text-[12.5px] leading-[1.45] text-[var(--ork-use-text-subtle)]">{r.regle}</p>
                </div>

                <div className="pt-2.5 border-t border-border flex items-center justify-between text-[11px] text-[var(--cul-ink-muted)] font-mono-numbers">
                  <span>WCAG AA</span>
                  <span>{r.ratio}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section Complexité Métier & Écosystème */}
        <section id="metier" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 6 Types d'activité */}
          <div className="cul-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="m-0 font-title text-[18px] font-bold text-[var(--cul-ink-display)]">
                  Les 6 types d&apos;activité Cultiso
                </h2>
                <p className="m-0 mt-1 text-[13px] text-[var(--ork-use-text-subtle)]">
                  Alignés sur les 6 accents Orkedio daltonisme-sûrs (--ork-use-data-1..6).
                </p>
              </div>
              <span className="cul-badge-statut cul-badge-statut--neutral">Machado OK</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TYPES_ACTIVITE.map((t) => {
                const Icone = t.icone;
                return (
                  <div
                    key={t.nom}
                    className="rounded-[12px] border border-border bg-background p-3 flex items-center gap-3"
                  >
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `var(${t.token}-bg)`,
                        color: `var(${t.token}-fg)`,
                      }}
                    >
                      <Icone className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 text-[13.5px] font-semibold text-[var(--cul-ink-display)] truncate">{t.nom}</p>
                      <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)] truncate">{t.accent}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Origines bancables & Niveaux d'accompagnement */}
          <div className="cul-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="m-0 font-title text-[18px] font-bold text-[var(--cul-ink-display)]">
                  Chaîne de confiance bancable (Cultiplan)
                </h2>
                <p className="m-0 mt-1 text-[13px] text-[var(--ork-use-text-subtle)]">
                  Chaque chiffre du business plan affiche son origine sans surcharger l&apos;écran.
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-[var(--ork-use-icon-brand)] shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-2.5">
              {ORIGINES.map((o) => (
                <div
                  key={o.libelle}
                  className="flex items-center justify-between gap-3 py-1.5 px-3 rounded-[10px] border border-border bg-background"
                >
                  <span className={`cul-pastille ${o.classe}`}>{o.libelle}</span>
                  <span className="text-[12.5px] text-[var(--ork-use-text-subtle)] truncate">{o.role}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section Banc d'essai Composants Réels */}
        <section id="composants" className="space-y-6">
          <div>
            <h2 className="m-0 font-title text-[22px] font-bold tracking-[-0.02em] text-[var(--cul-ink-display)]">
              3. Banc d&apos;essai interactif (Composants CSS + Ant Design 6)
            </h2>
            <p className="m-0 mt-1 text-[14px] text-[var(--ork-use-text-subtle)]">
              Typographie stricte Plus Jakarta Sans + Inter, boutons pilules 9999px Sarcelle (zéro noir), rail et onglets teintés, et tableaux Pierre douce.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Boutons & Contrôles Ant Design */}
            <div className="lg:col-span-5 cul-card p-6 space-y-6">
              <div className="space-y-3">
                <h3 className="m-0 text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                  Boutons CSS Cultiso (Pilules 9999px)
                </h3>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button type="button" className="cul-focus cul-btn-primary">
                    Enregistrer le cycle
                  </button>
                  <button type="button" className="cul-focus cul-btn-secondary">
                    Exporter PDF
                  </button>
                  <button type="button" className="cul-focus cul-btn-ai">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Demander à Cultisia
                  </button>
                  <button type="button" className="cul-focus cul-btn-critical">
                    Clôturer
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <h3 className="m-0 text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                  Contrôles Ant Design 6 synchronisés
                </h3>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button type="primary">Action AntD</Button>
                  <Button>Secondaire AntD</Button>
                  <Switch checked={antdSwitch} onChange={setAntdSwitch} aria-label="Activer le guidage" />
                  <Checkbox checked={antdCheck} onChange={(e) => setAntdCheck(e.target.checked)}>
                    Référentiel validé
                  </Checkbox>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <Input placeholder="Rechercher une parcelle..." aria-label="Rechercher une parcelle" />
                  <Select
                    defaultValue="vegetal"
                    aria-label="Filtrer par filière"
                    options={[
                      { value: "vegetal", label: "Production végétale" },
                      { value: "animal", label: "Élevage avicole" },
                      { value: "transfo", label: "Transformation" },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-border">
                <h3 className="m-0 text-[12px] font-bold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">
                  Navigation secondaire (.cul-rail-item)
                </h3>
                <div className="rounded-[12px] border border-border bg-background p-2 space-y-1">
                  {[
                    { id: "apercu", label: "Aujourd'hui sur le site" },
                    { id: "budgets", label: "Budget & plan contre réel", badge: "3" },
                    { id: "equipe", label: "Équipe & affectations" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRailActif(item.id)}
                      aria-current={railActif === item.id ? "page" : undefined}
                      className="cul-focus cul-rail-item w-full text-left cursor-pointer"
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span
                          className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10.5px] font-bold inline-flex items-center justify-center tabular-nums ${
                            railActif === item.id
                              ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]"
                              : "bg-sunken text-[var(--cul-ink-muted)]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tableau Pierre Douce + Pilules de filtre + Carte Cultisia */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="cul-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrer les cycles">
                    {[
                      { id: "tous", label: "Tous les cycles" },
                      { id: "actifs", label: "En cours" },
                      { id: "alertes", label: "À surveiller" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={tabActif === t.id}
                        onClick={() => setTabActif(t.id)}
                        className="cul-focus cul-pill-tab"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">En-tête Pierre douce</span>
                </div>

                <div className="overflow-x-auto border border-border rounded-[12px]">
                  <table className="cul-table-clean">
                    <thead>
                      <tr>
                        <th>Activité &amp; site</th>
                        <th>Origine</th>
                        <th className="text-right">Budget prévu</th>
                        <th>État</th>
                      </tr>
                    </thead>
                    <tbody>
                      {LIGNES_TABLE_DEMO.map((row) => (
                        <tr key={row.activite}>
                          <td>
                            <div className="font-semibold text-[var(--cul-ink-display)]">{row.activite}</div>
                            <div className="text-[11.5px] text-[var(--cul-ink-muted)]">{row.cycle}</div>
                          </td>
                          <td>
                            <span className={`cul-pastille ${row.classeOrigine}`}>{row.origine}</span>
                          </td>
                          <td className="text-right font-semibold font-mono-numbers text-[var(--cul-ink-display)] whitespace-nowrap">
                            {row.budget}
                          </td>
                          <td>
                            <span
                              className={`cul-pastille ${
                                row.feu === "vert"
                                  ? "cul-teinte-vert"
                                  : row.feu === "orange"
                                    ? "cul-teinte-orange"
                                    : "cul-teinte-rouge"
                              }`}
                            >
                              {row.etat}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Aperçu signature Cultisia IA */}
              <div className="cul-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-[12px] bg-[var(--cul-violet-subtle)] text-[var(--cul-violet-fg)] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-title text-[14.5px] font-bold text-[var(--cul-ink-display)]">
                        Cultisia · Guide proactif
                      </span>
                      <span className="cul-badge-statut cul-badge-statut--violet">IA agricole</span>
                    </div>
                    <p className="m-0 text-[13px] text-[var(--ork-use-text-subtle)]">
                      Pluie annoncée demain sur Tsévié : décaler l&apos;épandage d&apos;engrais sur la parcelle B2 de 48 heures.
                    </p>
                  </div>
                </div>
                <Link href="/cultisia" className="cul-focus cul-btn-ai shrink-0">
                  Ouvrir Cultisia
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
