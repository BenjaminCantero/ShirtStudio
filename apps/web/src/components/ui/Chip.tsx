import type { ReactNode } from "react";

export interface ChipProps {
  children: ReactNode;
  /** Color del punto de estado. `none` oculta el punto. */
  tone?: "primary" | "tertiary" | "error" | "muted" | "none";
  className?: string;
}

const DOT = {
  primary: "bg-primary",
  tertiary: "bg-tertiary",
  error: "bg-error",
  muted: "bg-on-surface-variant",
} as const;

/** Etiqueta pequeña con punto de estado y texto mono. */
export function Chip({ children, tone = "primary", className }: ChipProps) {
  return (
    <span
      className={`bg-surface-high border-outline-variant text-on-surface-variant inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.08em] ${className ?? ""}`}
    >
      {tone !== "none" && (
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[tone]}`} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}
