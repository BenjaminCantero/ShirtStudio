export interface Layer {
  id: string;
  name: string;
  /** Token de color CSS para el punto de la capa (ej. accent-600, neutral-400). */
  color: string;
  active: boolean;
}

export interface LayersPanelProps {
  layers: Layer[];
  onLayerSelect: (id: string) => void;
  className?: string;
}

const DEFAULT_LAYERS: Layer[] = [
  { id: "dorsal", name: "Dorsal", color: "bg-accent-600", active: true },
  { id: "escudo", name: "Escudo Club (Pecho)", color: "bg-neutral-400", active: false },
  { id: "sponsor", name: "Sponsor Frontal", color: "bg-neutral-400", active: false },
];

export function LayersPanel({
  layers = DEFAULT_LAYERS,
  onLayerSelect,
  className,
}: LayersPanelProps) {
  return (
    <div className={`flex h-full flex-col ${className ?? ""}`}>
      <div className="border-b border-neutral-200 p-4 dark:border-neutral-800">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Capas del uniforme
        </h3>
        <div className="space-y-2">
          {layers.map((layer) => (
            <button
              key={layer.id}
              onClick={() => onLayerSelect(layer.id)}
              className={`flex cursor-pointer items-center justify-between rounded-xl p-2.5 transition-colors ${
                layer.active
                  ? "bg-accent-50/60 border-accent-200 dark:bg-accent-50/10 dark:border-accent-800 border"
                  : "bg-neutral-0 border border-neutral-200 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:bg-neutral-700"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2 w-2 rounded-full ${layer.color}`} aria-hidden="true" />
                <span
                  className={`text-xs font-medium ${
                    layer.active
                      ? "text-accent-600 dark:text-accent-400"
                      : "text-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  {layer.name}
                </span>
              </div>
              {layer.active && (
                <span className="text-accent-600 dark:text-accent-400 text-[10px] font-semibold">
                  Activa
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
