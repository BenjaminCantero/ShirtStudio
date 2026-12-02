export interface WordmarkProps {
  className?: string;
  "aria-label"?: string;
}

export function Wordmark({ className, "aria-label": ariaLabel }: WordmarkProps) {
  return (
    <span
      className={`text-on-surface font-sans text-lg font-extrabold tracking-[-0.02em] ${className ?? ""}`}
      aria-label={ariaLabel ?? "CreateShirt"}
    >
      Create<span className="text-primary">Shirt</span>
    </span>
  );
}
