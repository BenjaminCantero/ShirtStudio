export interface PropertiesPanelProps {
  layerId: string | null;
  className?: string;
}

/** Opciones de color para el dorsal (colores reales de prenda, no UI). */
const DORSAL_COLORS: Array<{ label: string; value: string }> = [
  { label: "Blanco", value: "#FFFFFF" },
  { label: "Negro", value: "#000000" },
  { label: "Amarillo", value: "#F59E0B" },
  { label: "Rojo", value: "#EF4444" },
  { label: "Índigo", value: "#4F46E5" },
];

export function PropertiesPanel({ layerId, className }: PropertiesPanelProps) {
  const selectedColor = DORSAL_COLORS[0]?.value;

  return (
    <div className={`flex h-full flex-col ${className ?? ""}`}>
      {!layerId ? (
        <div className="p-4 text-center text-neutral-500 dark:text-neutral-400">
          <p className="text-sm">Selecciona una capa para editar sus propiedades</p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto p-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-700 dark:text-neutral-300">
              Tipografía deportiva
            </label>
            <select className="bg-neutral-0 focus:ring-accent-600 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50">
              <option>Oficial Fútbol 2025</option>
              <option>Bloque Deportivo Pro</option>
              <option>Clásica Calcio 90s</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-700 dark:text-neutral-300">
              Número & Nombre
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value="10"
                maxLength={2}
                className="bg-neutral-0 focus:ring-accent-600 rounded-xl border border-neutral-300 px-3 py-2 text-center text-sm font-bold text-neutral-900 focus:outline-none focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
              <input
                type="text"
                value="VIDAL"
                className="bg-neutral-0 focus:ring-accent-600 col-span-2 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-bold uppercase text-neutral-900 focus:outline-none focus:ring-2 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-700 dark:text-neutral-300">
              Color del dorsal
            </label>
            <div className="flex items-center gap-2">
              {DORSAL_COLORS.map((c) => (
                <button
                  key={c.value}
                  className={`focus-visible:ring-accent-600 h-7 w-7 rounded-full border-2 shadow-sm focus-visible:ring-2 ${
                    c.value === selectedColor ? "ring-accent-600" : "border-neutral-200"
                  }`}
                  style={{ backgroundColor: c.value }}
                  aria-label={`Color ${c.label}`}
                  aria-pressed={c.value === selectedColor || undefined}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
