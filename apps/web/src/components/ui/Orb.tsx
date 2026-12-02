export interface OrbProps {
  tone?: "primary" | "tertiary";
  /** Posición y tamaño (clases de Tailwind), p. ej. "-top-40 left-1/4 h-96 w-96". */
  className?: string;
}

/** Orbe de luz ambiental difuminado. El padre debe ser `relative overflow-hidden`. */
export function Orb({ tone = "primary", className }: OrbProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full blur-[130px] ${
        tone === "primary" ? "bg-primary/15" : "bg-tertiary/10"
      } ${className ?? ""}`}
    />
  );
}
