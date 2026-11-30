export type CanvasState = "idle" | "loading" | "error" | "empty";

export interface CanvasWrapperProps {
  state?: CanvasState;
  onBackToCatalog?: () => void;
  className?: string;
}

function ShirtPlaceholder() {
  return (
    <svg
      className="h-48 w-48 drop-shadow-lg"
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        width="100"
        height="120"
        x="50"
        y="40"
        rx="20"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M50 60 Q 50 40 70 40 L 130 40 Q 150 40 150 60"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M70 40 L 80 10 M130 40 L 120 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="100" cy="90" r="24" fill="currentColor" opacity="0.2" />
    </svg>
  );
}

export function CanvasWrapper({ state = "empty", onBackToCatalog, className }: CanvasWrapperProps) {
  return (
    <div
      className={`bg-neutral-0 relative flex h-full flex-col items-center justify-center overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 ${className ?? ""}`}
    >
      {state === "loading" && (
        <div className="flex h-full flex-col items-center justify-center text-neutral-500 dark:text-neutral-400">
          <div className="border-t-accent-600 mb-4 h-12 w-12 animate-spin rounded-full border-4 border-neutral-200 dark:border-neutral-700" />
          <p className="text-sm">Cargando lienzo 3D…</p>
        </div>
      )}

      {state === "error" && (
        <div className="flex h-full flex-col items-center justify-center p-6 text-neutral-500 dark:text-neutral-400">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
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
              className="text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-50/20 mt-6 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            >
              Volver al catálogo
            </button>
          )}
        </div>
      )}

      {state === "empty" && (
        <div className="flex h-full flex-col items-center justify-center p-6 text-neutral-400 dark:text-neutral-600">
          <ShirtPlaceholder />
          <p className="mt-4 text-sm">Selecciona un modelo para empezar a editar</p>
        </div>
      )}

      {state === "idle" && (
        <div className="flex h-full items-center justify-center p-8">
          <ShirtPlaceholder />
        </div>
      )}
    </div>
  );
}
