"use client";

import Link from "next/link";
import { Ico, type IconName } from "./icons";

export interface EditorToolbarProps {
  nombreDiseno: string;
  onNombreDiseno: (v: string) => void;
  guardado: boolean;
  /** Diseño que aún no existe en el servidor. */
  nuevo?: boolean;
  puedeDeshacer: boolean;
  puedeRehacer: boolean;
  onUndo: () => void;
  onRedo: () => void;
  autoGiro: boolean;
  onAutoGiro: (v: boolean) => void;
  /** Giro automático no disponible (prefers-reduced-motion). */
  autoGiroBloqueado: boolean;
  puedeMostrarShort: boolean;
  mostrarShort: boolean;
  onMostrarShort: (v: boolean) => void;
}

const squareBtn =
  "border-outline-variant bg-surface-high text-on-surface-variant hover:border-outline-strong hover:text-on-surface inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:pointer-events-none disabled:opacity-40";

function Toggle({
  on,
  onChange,
  icon,
  children,
  disabled,
  title,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  icon: IconName;
  children: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      title={title}
      onClick={() => onChange(!on)}
      className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 font-mono text-[11px] tracking-[0.06em] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        on
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-outline-variant bg-surface-high text-on-surface-variant hover:text-on-surface hover:border-outline-strong"
      }`}
    >
      <Ico name={icon} className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}

/** Barra de proyecto: estado, nombre editable, undo/redo, toggles y guardado. */
export function EditorToolbar({
  nombreDiseno,
  onNombreDiseno,
  guardado,
  nuevo,
  puedeDeshacer,
  puedeRehacer,
  onUndo,
  onRedo,
  autoGiro,
  onAutoGiro,
  autoGiroBloqueado,
  puedeMostrarShort,
  mostrarShort,
  onMostrarShort,
}: EditorToolbarProps) {
  return (
    <div className="bg-surface-lowest border-outline-variant flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2 sm:px-4">
      <Link href="/catalogo" className={squareBtn} title="Volver a plantillas">
        <Ico name="back" />
        <span className="sr-only">Volver a plantillas</span>
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
        <span className="text-tertiary hidden items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] md:flex">
          <span className="bg-tertiary h-1.5 w-1.5 animate-pulse rounded-full" aria-hidden="true" />
          EDITOR LISTO
        </span>
        <span className="bg-outline-variant hidden h-4 w-px md:block" aria-hidden="true" />
        <label className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
          <span className="text-on-surface-variant hidden font-mono text-[11px] tracking-[0.08em] sm:inline">
            PROYECTO:
          </span>
          <input
            type="text"
            value={nombreDiseno}
            maxLength={60}
            aria-label="Nombre del diseño"
            onChange={(e) => onNombreDiseno(e.target.value)}
            className="bg-surface-high border-outline-variant text-on-surface hover:border-outline-strong focus:border-primary min-w-0 flex-1 rounded-full border px-3.5 py-1.5 font-mono text-xs outline-none transition-colors sm:w-56 sm:flex-none"
          />
        </label>
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          className={squareBtn}
          onClick={onUndo}
          disabled={!puedeDeshacer}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
        >
          <Ico name="undo" />
        </button>
        <button
          type="button"
          className={squareBtn}
          onClick={onRedo}
          disabled={!puedeRehacer}
          title="Rehacer (Ctrl+Shift+Z)"
          aria-label="Rehacer"
        >
          <Ico name="redo" />
        </button>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Toggle
          on={autoGiro && !autoGiroBloqueado}
          onChange={onAutoGiro}
          icon="spin"
          disabled={autoGiroBloqueado}
          title={
            autoGiroBloqueado ? "Desactivado por tu preferencia de movimiento reducido" : undefined
          }
        >
          Giro auto
        </Toggle>
        {puedeMostrarShort && (
          <Toggle on={mostrarShort} onChange={onMostrarShort} icon="shorts">
            Mostrar short
          </Toggle>
        )}
        <div
          aria-live="polite"
          className="text-on-surface-variant hidden items-center gap-2 font-mono text-[11px] tracking-[0.06em] sm:flex"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${guardado ? "bg-tertiary animate-pulse" : "bg-on-surface-variant"}`}
            aria-hidden="true"
          />
          {guardado ? "Guardado" : nuevo ? "Sin guardar" : "Cambios sin guardar"}
        </div>
      </div>
    </div>
  );
}
