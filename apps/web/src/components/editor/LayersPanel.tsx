export interface Layer {
  id: string;
  name: string;
  /** Color real de la capa (hex). Sin color, se muestra un punto neutro. */
  color?: string;
  /** Texto secundario (por defecto el hex). */
  detalle?: string;
}

export interface LayersPanelProps {
  layers: Layer[];
  className?: string;
}

/** Lista informativa de capas del diseño. */
export function LayersPanel({ layers, className }: LayersPanelProps) {
  return (
    <ul className={`flex flex-col ${className ?? ""}`}>
      {layers.map((l) => (
        <li
          key={l.id}
          className="border-outline-variant text-on-surface flex items-center gap-3 border-b py-2 text-sm last:border-b-0"
        >
          <span
            className="border-outline-strong h-4 w-4 shrink-0 rounded-full border"
            style={l.color ? { backgroundColor: l.color } : undefined}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate">{l.name}</span>
          <span className="text-on-surface-variant font-mono text-[11px] uppercase">
            {l.detalle ?? l.color}
          </span>
        </li>
      ))}
    </ul>
  );
}
