import type { ReactNode } from "react";

interface FiltroChipProps {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** Chip-pastilla de filtro. Estado expuesto con aria-pressed. */
export function FiltroChip({ activo, onClick, children }: FiltroChipProps) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`focus-visible:outline-primary inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] ${
        activo
          ? "border-primary bg-primary text-on-primary shadow-[0_0_20px_-4px_rgba(167,139,250,0.6)]"
          : "border-outline text-on-surface-variant hover:border-outline-strong hover:bg-surface-high hover:text-on-surface"
      }`}
    >
      {children}
    </button>
  );
}
