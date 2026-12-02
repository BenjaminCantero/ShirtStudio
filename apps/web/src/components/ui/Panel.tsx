import type { ReactNode } from "react";

export interface PanelProps {
  title?: string;
  children?: ReactNode;
  padded?: boolean;
  className?: string;
}

export function Panel({ title, children, padded = false, className }: PanelProps) {
  return (
    <section
      className={`bg-surface border-outline-variant rounded-xl border ${className ?? ""}`}
    >
      {title && (
        <h3
          className={`border-outline-variant text-on-surface border-b px-4 pt-4 text-sm font-semibold ${padded ? "pb-2" : ""}`}
        >
          {title}
        </h3>
      )}
      <div className={padded ? "p-4" : "px-4 py-2"}>{children}</div>
    </section>
  );
}
