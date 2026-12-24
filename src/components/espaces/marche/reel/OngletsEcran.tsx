"use client";

import React from "react";
import { Tabs } from "antd";

/** Les parties d'un écran de l'application. Le compteur dit ce qui attend un geste. */
export function OngletsEcran({ label, items }: { label: string; items: { id: string; label: string; count?: number; content: React.ReactNode }[] }) {
  return (
    <Tabs
      aria-label={label}
      items={items.map((i) => ({
        key: i.id,
        label: (
          <>
            {i.label}
            {i.count ? <span className="ml-1.5 font-mono-numbers text-[13px] text-muted">{i.count}</span> : null}
          </>
        ),
        children: i.content,
      }))}
    />
  );
}
