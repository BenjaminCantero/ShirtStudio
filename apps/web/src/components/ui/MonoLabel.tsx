import type { ElementType, ReactNode } from "react";

export interface MonoLabelProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}

/** Etiqueta mono 11px mayúsculas. Solo para etiquetas, nunca párrafos. */
export function MonoLabel({ children, as: Tag = "span", className }: MonoLabelProps) {
  return (
    <Tag
      className={`text-on-surface-variant font-mono text-[11px] uppercase tracking-[0.08em] ${className ?? ""}`}
    >
      {children}
    </Tag>
  );
}
