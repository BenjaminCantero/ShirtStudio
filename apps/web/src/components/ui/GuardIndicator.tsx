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
          ? "bg-tertiary border-tertiary text-on-primary"
          : "border-outline bg-surface-high text-on-surface-variant"
      } ${className ?? ""}`}
      role="status"
      aria-label={guarded ? "Diseño protegido" : "Diseño no protegido"}
      aria-hidden="true"
    >
      {guarded ? "✓" : "•"}
    </span>
  );
}
