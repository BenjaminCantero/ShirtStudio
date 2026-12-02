"use client";

import { forwardRef, useState } from "react";
import type { KitVista } from "@/components/kit/KitPreview";
import type { Plantilla } from "@/lib/plantillas";
import { Slider } from "@/components/ui/Slider";
import { CanvasWrapper } from "./CanvasWrapper";
import type { DisenoEditor } from "./useDisenoEditor";

const VISTAS: { id: KitVista; label: string }[] = [
  { id: "frente", label: "Frente" },
  { id: "espalda", label: "Espalda" },
];

export const EditorViewer = forwardRef<
  HTMLDivElement,
  { editor: DisenoEditor; plantilla: Plantilla; puedeMostrarShort: boolean }
>(function EditorViewer({ editor, plantilla, puedeMostrarShort }, ref) {
  const [zoom, setZoom] = useState(100);
  const { diseno } = editor;

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[radial-gradient(ellipse_at_center,var(--color-surface-high)_0%,var(--color-background)_70%)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-4">
        <div
          role="group"
          aria-label="Vista"
          className="bg-surface-lowest border-outline-variant flex rounded-lg border p-0.5"
        >
          {VISTAS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={editor.vista === v.id}
              onClick={() => editor.setVista(v.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                editor.vista === v.id
                  ? "bg-surface-highest text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        {puedeMostrarShort && (
          <label className="text-on-surface-variant flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editor.mostrarShort}
              onChange={(e) => editor.setMostrarShort(e.target.checked)}
              className="accent-primary h-4 w-4"
            />
            Mostrar short
          </label>
        )}
      </div>

      <div className="min-h-0 flex-1 p-4 sm:p-6">
        <CanvasWrapper
          ref={ref}
          colores={diseno.colores}
          patron={diseno.patron}
          numero={diseno.numero}
          nombre={diseno.nombre}
          vista={editor.vista}
          mostrarShort={editor.mostrarShort}
          manga={plantilla.manga}
          cuello={plantilla.cuello}
          soloShort={plantilla.tipo === "short"}
          zoom={zoom / 100}
        />
      </div>

      <label className="flex items-center justify-center gap-3 px-4 pb-3">
        <span className="text-on-surface-variant font-mono text-[11px] uppercase tracking-[0.08em]">
          Zoom
        </span>
        <span className="w-40">
          <Slider value={zoom} onValueChange={setZoom} min={50} max={150} step={5} />
        </span>
        <output className="text-on-surface w-10 font-mono text-xs">{zoom}%</output>
      </label>
    </div>
  );
});
