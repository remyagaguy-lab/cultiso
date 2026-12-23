import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";

interface ActionPage {
  label: string;
  href: string;
  variante?: "primary" | "secondary";
  externe?: boolean;
}

export function PageEditoriale({
  badge,
  titre,
  sousTitre,
  actions,
  children,
}: {
  badge: string;
  titre: string;
  sousTitre: string;
  actions?: ActionPage[];
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background text-foreground py-10 lg:py-16">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-12">
        <header className="rounded-2xl border border-border bg-surface p-6 sm:p-10 space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-semibold">
            {badge}
          </span>
          <h1 className="font-title font-extrabold text-[clamp(28px,4vw,44px)] leading-[1.1] tracking-tight text-foreground m-0">
            {titre}
          </h1>
          <p className="text-[16px] sm:text-[17.5px] text-muted max-w-3xl leading-relaxed m-0">
            {sousTitre}
          </p>
          {actions && actions.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {actions.map((action) => {
                const cls =
                  action.variante === "secondary"
                    ? "cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
                    : "cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline";
                return action.externe ? (
                  <a
                    key={action.href + action.label}
                    href={action.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cls}
                  >
                    <span>{action.label}</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </a>
                ) : (
                  <Link key={action.href + action.label} href={action.href} className={cls}>
                    <span>{action.label}</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                );
              })}
            </div>
          )}
        </header>

        {children}
      </div>
    </div>
  );
}
