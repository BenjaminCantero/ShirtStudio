export interface WordmarkProps {
  className?: string;
  "aria-label"?: string;
  /** Muestra el isotipo de camiseta. */
  mark?: boolean;
}

export function Wordmark({ className, "aria-label": ariaLabel, mark = true }: WordmarkProps) {
  return (
    <span
      className={`text-on-surface inline-flex items-center gap-2.5 font-sans text-lg font-black tracking-[-0.02em] ${className ?? ""}`}
      aria-label={ariaLabel ?? "CreateShirt"}
    >
      {mark && (
        <span
          className="from-primary to-tertiary text-on-primary flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br shadow-[0_0_14px_rgba(167,139,250,0.35)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d="M8 3 3 6l1.8 4L7 9v11h10V9l2.2 1L21 6l-5-3c-.6 1.6-2 2.4-4 2.4S8.6 4.6 8 3Z" />
          </svg>
        </span>
      )}
      <span aria-hidden="true">
        Create<span className="text-primary">Shirt</span>
      </span>
    </span>
  );
}
