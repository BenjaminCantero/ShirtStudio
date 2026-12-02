"use client";

import { useState, type ReactNode } from "react";

export interface BottomSheetProps {
  /** Título accesible de la hoja. */
  label?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Hoja inferior para móvil. No modal: el visor queda interactivo encima.
 * Se expande/colapsa con el asa (botón con aria-expanded).
 */
export function BottomSheet({ label = "Herramientas", children, className }: BottomSheetProps) {
  const [expanded, setExpanded] = useState(true);
  return (
    <section
      aria-label={label}
      className={`bg-surface border-outline-variant flex shrink-0 flex-col rounded-t-2xl border-t transition-[max-height] duration-200 motion-reduce:transition-none ${expanded ? "max-h-[55%]" : "max-h-14"} ${className ?? ""}`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="flex h-14 w-full shrink-0 flex-col items-center justify-center gap-1 rounded-t-2xl"
      >
        <span className="bg-outline-strong h-1 w-10 rounded-full" aria-hidden="true" />
        <span className="text-on-surface-variant text-xs">
          {expanded ? "Ocultar herramientas" : "Mostrar herramientas"}
        </span>
      </button>
      <div className={`min-h-0 flex-1 overflow-y-auto ${expanded ? "" : "hidden"}`}>{children}</div>
    </section>
  );
}
