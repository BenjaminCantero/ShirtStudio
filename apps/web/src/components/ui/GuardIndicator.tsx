export interface GuardIndicatorProps {
  guarded?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function GuardIndicator({ guarded = false, size = "md", className }: GuardIndicatorProps) {
  const sizes = {
    sm: "w-2 h-2 text-[10px]",
    md: "w-3 h-3 text-xs",
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border font-medium ${sizes[size]} ${
        guarded
          ? "bg-accent-600 border-accent-600 text-neutral-0"
          : "border-neutral-300 bg-neutral-200 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400"
      } ${className ?? ""}`}
      role="status"
      aria-label={guarded ? "Diseño protegido" : "Diseño no protegido"}
      aria-hidden="true"
    >
      {guarded ? "✓" : "•"}
    </span>
  );
}
