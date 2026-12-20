import { useMemo, useState } from 'react';
import { PriceRecord } from '@/types/prices';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

// Séries ordonnées selon l'étape 1c du design system Orkedio (contraste >= 3:1 en clair et en nuit)
const COLORS = [
  'var(--ork-use-data-1-mark)',
  'var(--ork-use-data-2-mark)',
  'var(--ork-use-data-3-mark)',
  'var(--ork-use-data-4-mark)',
  'var(--ork-use-data-5-mark)',
  'var(--ork-use-data-6-mark)',
  'var(--ork-use-data-other-mark)',
];

interface TooltipPayloadEntry {
  color?: string;
  name?: string;
  value?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface p-4 border border-border rounded-[9px] shadow-lg min-w-[200px] z-50">
        <p className="font-medium text-foreground mb-3 pb-2 border-b border-border">{label}</p>
        <div className="flex flex-col gap-2">
          {payload.map((entry, index) => (
            <div key={`item-${index}`} className="flex justify-between items-center text-[14px] font-mono-numbers gap-4">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                <span className="text-muted font-sans">{entry.name}</span>
              </span>
              <span className="font-bold text-foreground">
                {typeof entry.value === 'number' ? entry.value.toLocaleString('fr-FR') : '—'} F
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

interface ChartDatum {
  date: string;
  fullDate: Date;
  [location: string]: string | Date | number;
}

export default function TrendChart({ data }: { data: PriceRecord[] }) {
  const [activeTimeRange, setActiveTimeRange] = useState('ALL');

  const { chartData, locations, productName, currentPrice, currentUnit } = useMemo(() => {
    if (!data || data.length === 0) {
      return { chartData: [], locations: [], productName: '', currentPrice: null, currentUnit: '' };
    }

    const pName = data[0]?.product?.name || 'Inconnu';
    const currentPrice = data[0]?.price;
    const currentUnit = data[0]?.product?.default_unit || 'unité';

    // 1. Filtrer par plage de temps si nécessaire (simplifié pour ALL pour l'instant)
    const now = new Date();
    const filteredData = data.filter(record => {
      // Une courbe ne mélange pas deux unités : on garde celle du relevé le plus récent.
      if ((record.product?.default_unit || 'unité') !== currentUnit) return false;
      const d = new Date(record.record_date);
      if (activeTimeRange === '7J') return (now.getTime() - d.getTime()) <= 7 * 24 * 3600 * 1000;
      if (activeTimeRange === '1M') return (now.getTime() - d.getTime()) <= 30 * 24 * 3600 * 1000;
      if (activeTimeRange === '3M') return (now.getTime() - d.getTime()) <= 90 * 24 * 3600 * 1000;
      if (activeTimeRange === '1A') return (now.getTime() - d.getTime()) <= 365 * 24 * 3600 * 1000;
      if (activeTimeRange === 'YTD') return d.getFullYear() === now.getFullYear();
      return true; // ALL
    });

    // 2. Trier chronologiquement
    const sortedData = [...filteredData].sort((a, b) => new Date(a.record_date).getTime() - new Date(b.record_date).getTime());

    // 3. Pivoter les données pour Recharts : { date: 'Jan', Lomé: 500, Mango: 350 }
    const dateMap = new Map<string, ChartDatum>();
    const locs = new Set<string>();

    sortedData.forEach(record => {
      const d = new Date(record.record_date);
      const dateKey = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' });
      
      let entry = dateMap.get(dateKey);
      if (!entry) {
        entry = { date: dateKey, fullDate: d };
        dateMap.set(dateKey, entry);
      }
      
      const loc = record.location || 'Inconnu';
      locs.add(loc);
      
      // On affecte le prix pour cette ville à cette date
      entry[loc] = record.price;
    });

    return {
      chartData: Array.from(dateMap.values()),
      locations: Array.from(locs).sort(),
      productName: pName,
      currentPrice,
      currentUnit
    };
  }, [data, activeTimeRange]);

  if (chartData.length === 0) {
    return (
      <div className="w-full bg-surface p-6 rounded-[var(--ork-use-radius-card)] border border-border flex flex-col items-center justify-center" style={{ height: 400 }}>
        <h3 className="font-title font-semibold text-base text-foreground mb-2">Évolution des prix</h3>
        <p className="text-muted text-[14.5px]">Aucune donnée disponible pour la période sélectionnée.</p>
        <button 
          type="button"
          onClick={() => setActiveTimeRange('ALL')} 
          className="mt-4 px-5 py-2 min-h-[44px] text-sm bg-sunken text-foreground rounded-full border border-border hover:bg-selected font-semibold transition"
        >
          Voir tout l&apos;historique
        </button>
      </div>
    );
  }

  const timeRanges = [
    { label: '7J', value: '7J' },
    { label: '1M', value: '1M' },
    { label: '3M', value: '3M' },
    { label: '1A', value: '1A' },
    { label: 'YTD', value: 'YTD' },
    { label: 'TOUT', value: 'ALL' },
  ];

  return (
    <div className="w-full bg-surface p-6 rounded-[var(--ork-use-radius-card)] border border-border flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h3 className="text-muted font-semibold text-xs mb-1 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary inline-block"></span>
            Évolution {productName}
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="font-title font-bold text-3xl text-foreground font-mono-numbers">
              {currentPrice?.toLocaleString('fr-FR')} FCFA
            </span>
            <span className="text-muted text-sm">/ {currentUnit} (dernier relevé)</span>
          </div>
        </div>
        
        <div className="flex gap-1.5 bg-sunken p-1 rounded-lg border border-border self-start overflow-x-auto max-w-full">
          {timeRanges.map(range => (
            <button
              key={range.value}
              type="button"
              onClick={() => setActiveTimeRange(range.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap ${
                activeTimeRange === range.value 
                  ? 'bg-[var(--cul-pill-active-bg)] text-[var(--cul-pill-active-fg)] border-[var(--cul-pill-active-border)]' 
                  : 'border-transparent text-muted hover:text-foreground hover:bg-surface'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full font-mono-numbers relative" style={{ height: 400 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ork-use-border-default)" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 11, fill: 'var(--ork-use-text-subtle)', fontFamily: 'var(--ork-use-font-text)' }}
              axisLine={false}
              tickLine={false}
              dy={15}
              minTickGap={20}
            />
            <YAxis 
              tickFormatter={(val) => `${val}`}
              tick={{ fontSize: 11, fill: 'var(--ork-use-text-subtle)', fontFamily: 'var(--ork-use-font-text)' }}
              axisLine={false}
              tickLine={false}
              dx={-5}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'color-mix(in srgb, var(--ork-use-text-brand) 12%, transparent)', strokeWidth: 40 }} />
            <Legend 
              iconType="circle" 
              wrapperStyle={{ fontSize: '12px', fontFamily: 'var(--ork-use-font-text)', paddingTop: '20px' }} 
            />
            
            {locations.map((loc, index) => (
              <Line
                key={loc}
                type="monotone"
                dataKey={loc}
                name={loc}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={2.5}
                dot={{ r: 3, strokeWidth: 1, fill: 'var(--ork-use-surface-raised)' }}
                activeDot={{ r: 6, strokeWidth: 2 }}
                connectNulls={true}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
