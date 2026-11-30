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
      className={`bg-neutral-0 rounded-xl border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 ${className ?? ""}`}
    >
      {title && (
        <h3
          className={`border-b border-neutral-200 px-4 pt-4 text-sm font-semibold text-neutral-900 dark:border-neutral-800 dark:text-neutral-50 ${padded ? "pb-2" : ""}`}
        >
          {title}
        </h3>
      )}
      <div className={padded ? "p-4" : "px-4 py-2"}>{children}</div>
    </section>
  );
}
