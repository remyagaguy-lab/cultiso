import React from 'react';

interface NumberInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
  unit?: string;
}

export function NumberInput({ label, description, unit, className = '', ...props }: NumberInputProps) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-white text-sm font-semibold tracking-wide">
        {label}
      </label>
      {description && <span className="text-[var(--ork-ref-ink-80)] text-xs">{description}</span>}
      <div className="relative">
        <input
          type="number"
          {...props}
          className={`w-full min-h-[44px] bg-white/5 border border-white/15 rounded-lg px-4 py-3 text-white font-title font-mono-numbers text-lg placeholder-white/45 focus:outline-none focus:border-[var(--ork-ref-primary-70)] transition-all hover:bg-white/10 ${unit ? 'pr-16' : ''}`}
        />
        {unit && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ork-ref-ink-80)] font-medium uppercase tracking-widest text-xs">
            {unit}
          </div>
        )}
      </div>
    </div>
  );
}
