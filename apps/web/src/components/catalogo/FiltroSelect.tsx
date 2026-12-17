import type { ReactNode } from "react";

interface FiltroSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  children: ReactNode;
}

/** Select nativo con etiqueta mono, para filtros secundarios. */
export function FiltroSelect({ id, label, value, onChange, children }: FiltroSelectProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-none">
      <label
        htmlFor={id}
        className="text-on-surface-variant font-mono text-[11px] uppercase tracking-[0.08em]"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-surface-lowest border-outline text-on-surface hover:border-outline-strong focus-visible:outline-primary min-h-10 w-full appearance-none rounded-lg border py-2 pl-3 pr-9 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-w-40"
        >
          {children}
        </select>
        <svg
          viewBox="0 0 24 24"
          className="text-on-surface-variant pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}
