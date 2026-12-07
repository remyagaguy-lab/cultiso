"use client";

import { useState, useEffect, useMemo } from "react";
import { Input } from "antd";
import { CloseIcon, MagnifierIcon, RestartIcon } from "@solar-icons/react/linear";
import { Product, PriceRecord } from "@/types/prices";
import { usePriceFilters } from "@/hooks/usePriceFilters";
import MarketFilters from "./MarketFilters";
import PriceDataTable from "./PriceDataTable";
import MarketPulseStrip from "./MarketPulseStrip";
import TrendChart from "./TrendChart";
import { getFilteredPrices } from "@/app/actions/priceActions";
import "../espaces/marche/marche.css";

interface PriceDashboardProps {
  initialProducts: Product[];
  initialLocations: string[];
  initialData: PriceRecord[];
}

const HIDDEN_CATEGORIES = new Set(["SERVICE AGRICOLE", "CHARGE FIXE", "INTRANT", "SEMENCE"]);

export default function PriceDashboard({
  initialProducts,
  initialLocations,
  initialData,
}: PriceDashboardProps) {
  const { filters, setFilter, resetFilters } = usePriceFilters();
  const [fetched, setFetched] = useState<{ key: string; records: PriceRecord[] } | null>(null);
  const [recherche, setRecherche] = useState("");

  const hasActiveFilters = Boolean(filters.productId || filters.location || filters.category);
  const filterKey = `${filters.productId ?? ""}|${filters.location ?? ""}|${filters.category ?? ""}`;

  useEffect(() => {
    if (!hasActiveFilters) return;
    let cancelled = false;

    void getFilteredPrices({
      productId: filters.productId,
      location: filters.location,
      category: filters.category,
    })
      .then(({ data: records, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Erreur Action:", error);
          setFetched({ key: filterKey, records: [] });
          return;
        }
        setFetched({ key: filterKey, records: records ?? [] });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Erreur inattendue:", err);
        setFetched({ key: filterKey, records: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [hasActiveFilters, filterKey, filters.productId, filters.location, filters.category]);

  const loading = hasActiveFilters && fetched?.key !== filterKey;
  const data = useMemo(
    () => (hasActiveFilters ? (fetched?.key === filterKey ? fetched.records : initialData) : initialData),
    [hasActiveFilters, fetched, filterKey, initialData],
  );

  const categories = useMemo(
    () =>
      Array.from(new Set(initialProducts.map((p) => p.category)))
        .filter((c): c is string => Boolean(c) && !HIDDEN_CATEGORIES.has(c))
        .sort(),
    [initialProducts],
  );

  const visibleData = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return data;
    return data.filter((r) => {
      const pName = r.product?.name?.toLowerCase() ?? "";
      const pCat = r.product?.category?.toLowerCase() ?? "";
      const loc = r.location?.toLowerCase() ?? "";
      return pName.includes(q) || pCat.includes(q) || loc.includes(q);
    });
  }, [data, recherche]);

  const chartProductId = filters.productId ?? visibleData[0]?.product_id;
  const chartData = useMemo(
    () => (chartProductId ? visibleData.filter((r) => r.product_id === chartProductId) : []),
    [visibleData, chartProductId],
  );

  const toutReinitialiser = () => {
    setRecherche("");
    resetFilters();
  };

  const hasAnyActiveFilter = Boolean(filters.category || filters.productId || filters.location || recherche.trim());

  const nomProduitActif = filters.productId
    ? initialProducts.find((p) => p.id === filters.productId)?.name ?? filters.productId
    : undefined;

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full items-start">
      {/* Sidebar (Filtres) */}
      <aside className="w-full lg:w-[270px] xl:w-[290px] flex-shrink-0 lg:sticky lg:top-20">
        <MarketFilters
          products={initialProducts}
          locations={initialLocations}
          filters={filters}
          onFilterChange={setFilter}
          onReset={toutReinitialiser}
        />
      </aside>

      {/* Main Content */}
      <div className="flex-1 w-full flex flex-col gap-5 min-w-0">
        {/* Barre de recherche rapide & facettes catégories */}
        <div className="bg-surface p-3.5 rounded-[var(--ork-use-radius-card)] border border-border flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <Input
                size="middle"
                allowClear
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher un produit, une céréale ou un marché (ex. Maïs, Lomé)…"
                prefix={<MagnifierIcon className="w-4 h-4 text-[var(--cul-ink-muted)]" aria-hidden="true" />}
                aria-label="Rechercher dans les cours des prix"
              />
            </div>
            <div className="text-[12px] font-medium text-[var(--cul-ink-muted)] shrink-0 tabular-nums">
              {visibleData.length} relevé{visibleData.length > 1 ? "s" : ""}
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/60" role="group" aria-label="Filtrer par catégorie">
              <button
                type="button"
                aria-pressed={!filters.category}
                onClick={() => setFilter("category", undefined)}
                className="cul-focus cul-pill-tab"
              >
                Toutes
              </button>
              {categories.map((cat) => {
                const active = filters.category === cat;
                const label = cat.toUpperCase() === "CEREALE" ? "CÉRÉALE" : cat.toUpperCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter("category", active ? undefined : cat)}
                    className="cul-focus cul-pill-tab"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {hasAnyActiveFilter && (
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Filtres actifs">
              <span className="text-[11.5px] font-medium text-muted mr-1">Actifs :</span>
              {recherche.trim() && (
                <button
                  type="button"
                  onClick={() => setRecherche("")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>Recherche : &quot;{recherche.trim()}&quot;</span>
                  <CloseIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
              {filters.category && (
                <button
                  type="button"
                  onClick={() => setFilter("category", undefined)}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>Catégorie : {filters.category}</span>
                  <CloseIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
              {nomProduitActif && (
                <button
                  type="button"
                  onClick={() => setFilter("productId", undefined)}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>Produit : {nomProduitActif}</span>
                  <CloseIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
              {filters.location && (
                <button
                  type="button"
                  onClick={() => setFilter("location", undefined)}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>Marché : {filters.location}</span>
                  <CloseIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={toutReinitialiser}
                className="cul-focus inline-flex items-center gap-1 min-h-7 px-2 text-[12px] font-semibold text-t-brand bg-transparent border-0 cursor-pointer"
              >
                <RestartIcon className="w-3 h-3" aria-hidden="true" />
                <span>Tout effacer</span>
              </button>
            </div>
          )}
        </div>

        <MarketPulseStrip
          data={visibleData}
          selectedProductId={filters.productId}
          onSelectProduct={(pid) => setFilter("productId", filters.productId === pid ? undefined : pid)}
        />

        {chartData.length > 0 && <TrendChart data={chartData} />}

        <PriceDataTable data={visibleData} loading={loading} onReset={hasAnyActiveFilter ? toutReinitialiser : undefined} />
      </div>
    </div>
  );
}
