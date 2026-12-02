import type { ReactNode } from "react";
import { MonoLabel } from "./MonoLabel";

export interface SectionHeaderProps {
  title: string;
  /** Etiqueta mono sobre el título. */
  label?: string;
  description?: string;
  /** Acción alineada a la derecha (botón o enlace). */
  action?: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}

export function SectionHeader({
  title,
  label,
  description,
  action,
  as: Heading = "h2",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className ?? ""}`}
    >
      <div className="max-w-2xl">
        {label && <MonoLabel className="mb-2 block">{label}</MonoLabel>}
        <Heading className="text-on-surface text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
          {title}
        </Heading>
        {description && <p className="text-on-surface-variant mt-2 text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
