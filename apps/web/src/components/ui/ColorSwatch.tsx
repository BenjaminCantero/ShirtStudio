export interface ColorSwatchProps {
  color: string;
  /** Nombre del color (accesibilidad y tooltip). */
  label: string;
  selected?: boolean;
  onSelect?: (color: string) => void;
  size?: "sm" | "md";
  className?: string;
}

/** Muestra de color. Con `onSelect` es un botón (radio-like, aria-pressed). */
export function ColorSwatch({
  color,
  label,
  selected = false,
  onSelect,
  size = "md",
  className,
}: ColorSwatchProps) {
  const dim = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const ring = selected ? "outline outline-2 outline-offset-2 outline-primary" : "";
  const base = `${dim} border-outline-strong inline-block shrink-0 rounded-full border ${ring} ${className ?? ""}`;

  if (!onSelect) {
    return (
      <span
        className={base}
        style={{ backgroundColor: color }}
        title={label}
        role="img"
        aria-label={label}
      />
    );
  }
  return (
    <button
      type="button"
      className={`${base} cursor-pointer transition-transform hover:scale-110`}
      style={{ backgroundColor: color }}
      title={label}
      aria-label={label}
      aria-pressed={selected}
      onClick={() => onSelect(color)}
    />
  );
}
