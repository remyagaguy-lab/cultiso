import React from 'react';

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
}

export function TextInput({ label, description, className = '', ...props }: TextInputProps) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-white text-sm font-semibold tracking-wide">
        {label}
      </label>
      {description && <span className="text-[var(--ork-ref-ink-80)] text-xs">{description}</span>}
      <input
        {...props}
        className="min-h-[44px] bg-white/5 border border-white/15 rounded-lg px-4 py-3 text-white placeholder-white/45 focus:outline-none focus:border-[var(--ork-ref-primary-70)] transition-all hover:bg-white/10"
      />
    </div>
  );
}
