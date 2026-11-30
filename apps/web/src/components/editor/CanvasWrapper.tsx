export type CanvasState = "idle" | "loading" | "error" | "empty";

export interface CanvasWrapperProps {
  state?: CanvasState;
  onBackToCatalog?: () => void;
  className?: string;
}

export function CanvasWrapper({ state = "empty", onBackToCatalog, className }: CanvasWrapperProps) {
  return (
    <div
      className={`bg-neutral-0 relative flex h-full flex-col items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 ${className ?? ""}`}
    >
      {state === "loading" && (
        <div className="flex h-full flex-col items-center justify-center text-neutral-500 dark:text-neutral-400">
          <div className="border-t-accent-600 mb-3 h-12 w-12 animate-spin rounded-full border-4 border-neutral-200 dark:border-neutral-700" />
          <p className="text-sm">Cargando lienzo 3D…</p>
        </div>
      )}

      {state === "error" && (
        <div className="flex h-full flex-col items-center justify-center text-neutral-500 dark:text-neutral-400">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-sm font-medium text-neutral-900 dark:text-neutral-50">
            No se pudo cargar el lienzo 3D
          </h3>
          <p className="mt-1 max-w-xs text-center text-xs text-neutral-500 dark:text-neutral-400">
            Asegúrate de que tu navegador soporta WebGL e intenta de nuevo.
          </p>
          {onBackToCatalog && (
            <button
              onClick={onBackToCatalog}
              className="text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-50/20 mt-4 rounded-lg px-4 py-2 text-sm font-medium"
            >
              Volver al catálogo
            </button>
          )}
        </div>
      )}

      {state === "empty" && (
        <div className="flex h-full flex-col items-center justify-center text-neutral-400 dark:text-neutral-600">
          <span className="mb-3 text-4xl">👕</span>
          <p className="text-sm">Selecciona un modelo para empezar a editar</p>
        </div>
      )}

      {state === "idle" && (
        <div className="absolute inset-0 flex items-center justify-center text-neutral-400 dark:text-neutral-600">
          <span className="text-6xl opacity-50">👕</span>
        </div>
      )}
    </div>
  );
}
