import type { ReactNode } from "react";
import { Orb } from "@/components/ui/Orb";

/** Fondo de página: orbes + rejilla de puntos. Hijos van por encima (relative). */
export function Atmosfera({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative overflow-x-clip">
      <Orb tone="primary" className="-top-32 left-1/4 h-96 w-[32rem]" />
      <Orb tone="tertiary" className="-right-32 top-1/3 h-72 w-72" />
      <div className="bg-dots absolute inset-0" aria-hidden="true" />
      <div className={`relative ${className ?? ""}`}>{children}</div>
    </div>
  );
}

/** Tarjeta con borde degradado para formularios. */
export function TarjetaAuth({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`bg-surface border-outline-variant gradient-border relative rounded-2xl border p-6 shadow-2xl shadow-black/40 sm:p-8 ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

/** Chip HUD: punto + texto mono. */
export function ChipHud({
  children,
  tone = "tertiary",
}: {
  children: ReactNode;
  tone?: "primary" | "tertiary";
}) {
  return (
    <div className="bg-surface-high border-outline-variant inline-flex items-center gap-2 rounded-full border px-3 py-1">
      <span
        className={`${tone === "tertiary" ? "bg-tertiary" : "bg-primary"} h-2 w-2 animate-pulse rounded-full`}
        aria-hidden="true"
      />
      <span
        className={`${tone === "tertiary" ? "text-tertiary" : "text-primary"} font-mono text-[11px] uppercase tracking-wider`}
      >
        {children}
      </span>
    </div>
  );
}
