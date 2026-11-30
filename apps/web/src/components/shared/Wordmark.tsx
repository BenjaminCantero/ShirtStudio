export interface WordmarkProps {
  className?: string;
  "aria-label"?: string;
}

export function Wordmark({ className, "aria-label": ariaLabel }: WordmarkProps) {
  return (
    <span
      className={`font-sans text-[1rem] font-semibold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50 ${className ?? ""}`}
      aria-label={ariaLabel ?? "CreateShirt"}
    >
      createshirt<span className="text-accent-600 dark:text-accent-400">.</span>
    </span>
  );
}
