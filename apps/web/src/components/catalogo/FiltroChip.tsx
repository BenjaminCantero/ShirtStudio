import type { ReactNode } from "react";

interface FiltroChipProps {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** Chip-botón de filtro. Estado expuesto con aria-pressed. */
export function FiltroChip({ activo, onClick, children }: FiltroChipProps) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm font-medium transition-colors ${
        activo
          ? "border-primary bg-primary text-on-primary"
          : "border-outline text-on-surface-variant hover:border-outline-strong hover:bg-surface-high hover:text-on-surface"
      }`}
    >
      {children}
    </button>
  );
}
