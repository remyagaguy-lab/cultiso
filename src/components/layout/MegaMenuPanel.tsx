"use client";

import React from "react";
import Link from "next/link";
import {
  AltArrowRightIcon,
  ArrowRightIcon,
  BagCheckIcon,
  Book2Icon,
  BoxIcon,
  Buildings2Icon,
  CalculatorIcon,
  Chart2Icon,
  ChatRoundDotsIcon,
  ChecklistMinimalisticIcon,
  DeliveryIcon,
  DocumentTextIcon,
  GraphUpIcon,
  QuestionCircleIcon,
  ShieldCheckIcon,
  Shop2Icon,
  SproutIcon,
  StarsIcon,
  UsersGroupRoundedIcon,
} from "@solar-icons/react/linear";
import type { LienNavigation, SectionMegaMenu } from "./marketing-nav";
import { useRubriques } from "@/components/ui/Rubriques";
function IconeLien({ id }: { id: string }) {
  const cls = "w-5 h-5 shrink-0";
  switch (id) {
    case "projets":
    case "cultiplan":
    case "porteurs":
      return <CalculatorIcon className={cls} />;
    case "gestion":
    case "cultima":
    case "transformateurs":
      return <ChecklistMinimalisticIcon className={cls} />;
    case "cultisia":
      return <StarsIcon className={cls} />;
    case "experts":
      return <ShieldCheckIcon className={cls} />;
    case "place-du-marche":
    case "acheteurs":
      return <Shop2Icon className={cls} />;
    case "cours-des-prix":
    case "mercuriales":
      return <GraphUpIcon className={cls} />;
    case "suivi-marche":
      return <DeliveryIcon className={cls} />;
    case "stockage":
    case "cultistock":
      return <BoxIcon className={cls} />;
    case "producteurs":
      return <SproutIcon className={cls} />;
    case "eleveurs":
      return <UsersGroupRoundedIcon className={cls} />;
    case "blog":
      return <DocumentTextIcon className={cls} />;
    case "guides":
      return <Book2Icon className={cls} />;
    case "demander-une-demo":
      return <Buildings2Icon className={cls} />;
    case "centre-aide":
      return <QuestionCircleIcon className={cls} />;
    case "contact-whatsapp":
      return <ChatRoundDotsIcon className={cls} />;
    default:
      return <Chart2Icon className={cls} />;
  }
}

function ItemMegaMenu({
  lien,
  accent,
  onNavigate,
}: {
  lien: LienNavigation;
  accent: "brand" | "action";
  onNavigate: () => void;
}) {
  const contenu = (
    <>
      <div
        className={`mt-0.5 mr-3.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
          accent === "action"
            ? "bg-[var(--ork-use-background-action-subtle)] text-t-action"
            : "bg-[var(--cul-pill-active-bg)] text-t-brand"
        }`}
      >
        <IconeLien id={lien.id} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-bold text-foreground text-[14.5px] leading-snug group-hover/link:text-t-brand transition-colors">
            {lien.titre}
          </span>
          {lien.badge ? (
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--cul-pill-active-bg)] text-t-brand border border-[var(--cul-pill-active-border)]">
              {lien.badge}
            </span>
          ) : null}
        </div>
        <span className="text-[13px] text-muted leading-snug block">
          {lien.description}
        </span>
      </div>
    </>
  );

  if (lien.externe) {
    return (
      <a
        href={lien.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
        className="group/link flex items-start p-2.5 -mx-2.5 rounded-xl hover:bg-sunken transition-colors no-underline"
      >
        {contenu}
      </a>
    );
  }

  return (
    <Link
      href={lien.href}
      onClick={onNavigate}
      className="group/link flex items-start p-2.5 -mx-2.5 rounded-xl hover:bg-sunken transition-colors no-underline"
    >
      {contenu}
    </Link>
  );
}

export function MegaMenuPanel({
  section,
  isOpen,
  onClose,
  onPointerEnter,
  onPointerLeave,
}: {
  section: SectionMegaMenu;
  isOpen: boolean;
  onClose: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
}) {
  const ouvert = useRubriques();
  if (!isOpen) return null;

  const isCompact = section.cle === "ressources";
  const accent = isCompact ? "action" : "brand";
  const widthClass = isCompact
    ? "w-[min(820px,calc(100vw-2rem))]"
    : "w-[min(980px,calc(100vw-2rem))]";

  return (
    <div
      id={`megamenu-${section.cle}`}
      role="region"
      aria-label={`Menu ${section.label}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 ${widthClass} z-50`}
    >
      <div className="bg-surface border border-border shadow-xl rounded-2xl overflow-hidden">
        <div className="flex flex-col lg:flex-row p-7 xl:p-8 gap-8">
          <div className="lg:w-[62%] grid grid-cols-2 gap-x-8 gap-y-4">
            {section.colonnes.map((col) => (
              <div key={col.titre}>
                <h3 className="text-[11px] font-bold text-muted mb-3.5 uppercase tracking-[0.09em]">
                  {col.titre}
                </h3>
                <div className="space-y-1">
                  {col.liens.filter((lien) => ouvert(lien.href)).map((lien) => (
                    <ItemMegaMenu
                      key={lien.id}
                      lien={lien}
                      accent={accent}
                      onNavigate={onClose}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:w-[38%] lg:pl-8 lg:border-l border-border flex flex-col justify-between">
            <div>
              <h3 className="text-[11px] font-bold text-muted mb-3.5 uppercase tracking-[0.09em]">
                À la une
              </h3>
              <Link
                href={section.vedette.href}
                onClick={onClose}
                className="block group/card no-underline"
              >
                <div className="relative h-[168px] bg-sunken rounded-xl overflow-hidden mb-4 border border-border p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex bg-primary text-on-primary text-[10.5px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full">
                      {section.vedette.etiquette}
                    </span>
                    <BagCheckIcon className="w-5 h-5 text-t-brand opacity-75" />
                  </div>
                  <div>
                    <h4 className="text-[19px] font-title font-bold text-foreground leading-tight m-0 group-hover/card:text-t-brand transition-colors">
                      {section.vedette.titre}
                    </h4>
                    <span className="text-muted text-[12px] mt-1 block font-medium">
                      {section.vedette.sousTitre}
                    </span>
                  </div>
                </div>
                <div className="font-bold text-foreground text-[15px] mb-1 group-hover/card:text-t-brand transition-colors flex items-center gap-1.5">
                  <span>{section.vedette.accroche}</span>
                  <ArrowRightIcon className="w-4 h-4 shrink-0 transition-transform group-hover/card:translate-x-1" />
                </div>
                <p className="text-[13px] text-muted leading-relaxed m-0">
                  {section.vedette.description}
                </p>
              </Link>
            </div>

            <div className="pt-4 mt-4 border-t border-border/70 flex items-center justify-between text-[12px] text-muted">
              <span>Accès rapide</span>
              <Link
                href="/demander-une-demo"
                onClick={onClose}
                className="font-semibold text-t-brand hover:underline inline-flex items-center gap-1 no-underline"
              >
                <span>Demander une démo</span>
                <AltArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
