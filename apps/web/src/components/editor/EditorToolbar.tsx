"use client";

import Link from "next/link";
import { Chip } from "@/components/ui/Chip";

export interface EditorToolbarProps {
  nombreDiseno: string;
  onNombreDiseno: (v: string) => void;
  guardado: boolean;
  puedeDeshacer: boolean;
  puedeRehacer: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const iconBtn =
  "text-on-surface-variant hover:bg-surface-high hover:text-on-surface inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-40";

export function EditorToolbar({
  nombreDiseno,
  onNombreDiseno,
  guardado,
  puedeDeshacer,
  puedeRehacer,
  onUndo,
  onRedo,
}: EditorToolbarProps) {
  return (
    <div className="bg-surface-lowest border-outline-variant flex h-12 shrink-0 items-center gap-2 border-b px-3 sm:gap-3 sm:px-4">
      <Link
        href="/catalogo"
        className="text-on-surface-variant hover:text-on-surface flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M12 4 6 10l6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="hidden sm:inline">Plantillas</span>
        <span className="sr-only sm:hidden">Volver a plantillas</span>
      </Link>

      <label className="min-w-0 flex-1 sm:max-w-xs">
        <span className="sr-only">Nombre del diseño</span>
        <input
          type="text"
          value={nombreDiseno}
          maxLength={60}
          onChange={(e) => onNombreDiseno(e.target.value)}
          className="text-on-surface hover:border-outline focus:border-primary focus:bg-surface-high w-full truncate rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-semibold outline-none transition-colors"
        />
      </label>

      <div aria-live="polite" className="shrink-0">
        <Chip tone={guardado ? "tertiary" : "muted"}>{guardado ? "Guardado" : "Sin guardar"}</Chip>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          className={iconBtn}
          onClick={onUndo}
          disabled={!puedeDeshacer}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path
              d="M8 5 4 9l4 4M4 9h7a5 5 0 0 1 0 10H9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          className={iconBtn}
          onClick={onRedo}
          disabled={!puedeRehacer}
          title="Rehacer (Ctrl+Shift+Z)"
          aria-label="Rehacer"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path
              d="m12 5 4 4-4 4M16 9H9a5 5 0 0 0 0 10h2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
