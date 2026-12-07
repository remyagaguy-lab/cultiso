"use client";

import { useMemo } from "react";
import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from "@solar-icons/react/linear";
import { PriceRecord } from "@/types/prices";

interface MarketPulseStripProps {
  data: PriceRecord[];
  selectedProductId?: string;
  onSelectProduct?: (productId: string) => void;
}

export default function MarketPulseStrip({ data, selectedProductId, onSelectProduct }: MarketPulseStripProps) {
  const pulseData = useMemo(() => {
    const productGroups = new Map<string, PriceRecord[]>();

    data.forEach((record) => {
      if (!record.product) return;
      const hiddenCategories = ["SERVICE AGRICOLE", "CHARGE FIXE", "INTRANT", "SEMENCE"];
      if (hiddenCategories.includes(record.product.category)) return;

      const key = `${record.product.id}-${record.location}`;
      if (!productGroups.has(key)) {
        productGroups.set(key, []);
      }
      productGroups.get(key)!.push(record);
    });

    return Array.from(productGroups.values())
      .map((records) => {
        const current = records[0];
        const previous = records.length > 1 ? records[1] : null;

        let diff = 0;
        let percent = 0;
        if (previous && previous.price > 0) {
          diff = current.price - previous.price;
          percent = (diff / previous.price) * 100;
        }

        return {
          id: `${current.id}`,
          productId: current.product_id,
          productName: current.product?.name ?? "Produit",
          location: current.location,
          price: current.price,
          unit: current.product?.default_unit || "unité",
          diff,
          percent,
        };
      })
      .slice(0, 4);
  }, [data]);

  if (!pulseData.length) return null;

  return (
    <div className="w-full grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {pulseData.map((pulse) => {
        const isUp = pulse.diff > 0;
        const isDown = pulse.diff < 0;
        const isSelected = Boolean(selectedProductId && selectedProductId === pulse.productId);
        const color = isUp
          ? "var(--ork-use-text-brand)"
          : isDown
            ? "var(--ork-use-text-action)"
            : "var(--ork-use-text-subtle)";

        const content = (
          <>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs text-muted truncate font-medium">
                {pulse.productName} • {pulse.location || "Global"}
              </span>
              {isSelected && (
                <span className="text-[10.5px] font-semibold text-t-brand bg-selected px-1.5 py-0.5 rounded-full shrink-0">
                  Sélectionné
                </span>
              )}
            </div>
            <div className="font-mono-numbers tabular-nums flex items-baseline gap-1.5">
              <span className="inline-flex items-center gap-1 text-[20px] leading-7 font-bold" style={{ color }}>
                {isUp ? (
                  <ArrowUpIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : isDown ? (
                  <ArrowDownIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <MinusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{pulse.price.toLocaleString("fr-FR")}</span>
              </span>
              <span className="text-[11.5px] text-muted font-normal">FCFA / {pulse.unit}</span>
            </div>
            {pulse.diff !== 0 ? (
              <div className="text-[11.5px] mt-1 font-mono-numbers tabular-nums font-medium" style={{ color }}>
                {isUp ? "+" : ""}
                {pulse.percent.toFixed(1).replace(".", ",")} % vs précédent
              </div>
            ) : (
              <div className="text-[11.5px] mt-1 text-muted">Prix stable</div>
            )}
          </>
        );

        if (onSelectProduct) {
          return (
            <button
              key={pulse.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectProduct(pulse.productId)}
              className={`cul-focus text-left min-w-0 p-3.5 rounded-[var(--ork-use-radius-card)] border transition-colors cursor-pointer ${
                isSelected
                  ? "border-brand bg-selected/35"
                  : "border-border bg-surface hover:border-[var(--ork-use-border-input)] hover:bg-sunken/40"
              }`}
            >
              {content}
            </button>
          );
        }

        return (
          <div
            key={pulse.id}
            className="min-w-0 p-3.5 rounded-[var(--ork-use-radius-card)] border border-border bg-surface"
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
