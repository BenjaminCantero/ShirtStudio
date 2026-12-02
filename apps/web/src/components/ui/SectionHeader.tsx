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
  /** `lg` = titular display de landing. */
  size?: "md" | "lg";
  className?: string;
}

export function SectionHeader({
  title,
  label,
  description,
  action,
  as: Heading = "h2",
  size = "md",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className ?? ""}`}
    >
      <div className="max-w-2xl">
        {label && <MonoLabel className="text-primary mb-3 block">{`// ${label}`}</MonoLabel>}
        <Heading
          className={`text-on-surface font-black tracking-tight uppercase leading-[1.05] ${
            size === "lg" ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {title}
        </Heading>
        {description && <p className="text-on-surface-variant mt-3 text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
