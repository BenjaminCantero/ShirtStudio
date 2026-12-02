"use client";

import { forwardRef } from "react";
import {
  KitPreview,
  type KitCuello,
  type KitManga,
  type KitPatron,
  type KitVista,
} from "@/components/kit/KitPreview";
import type { KitColores } from "@/lib/plantillas";

export interface CanvasWrapperProps {
  colores: KitColores;
  patron: KitPatron;
  numero: string;
  nombre: string;
  vista: KitVista;
  mostrarShort: boolean;
  manga?: KitManga;
  cuello?: KitCuello;
  soloShort?: boolean;
  /** Escala del visor, 0.5 a 1.5. */
  zoom: number;
  className?: string;
}

/**
 * Punto de enchufe del visor.
 * TODO (T09): sustituir KitPreview (SVG provisional) por la escena React Three Fiber
 * (<Canvas> con modelo 3D, OrbitControls y texturas desde `colores`/`patron`/`numero`/`nombre`).
 * La exportación PNG actual serializa el SVG; con R3F pasará a `gl.domElement.toBlob`.
 */
export const CanvasWrapper = forwardRef<HTMLDivElement, CanvasWrapperProps>(function CanvasWrapper(
  {
    colores,
    patron,
    numero,
    nombre,
    vista,
    mostrarShort,
    manga,
    cuello,
    soloShort,
    zoom,
    className,
  },
  ref,
) {
  return (
    <div
      ref={ref}
      className={`flex h-full w-full items-center justify-center overflow-hidden ${className ?? ""}`}
    >
      <div
        className="flex h-full w-full items-center justify-center transition-transform duration-150 motion-reduce:transition-none"
        style={{ transform: `scale(${zoom})` }}
      >
        <KitPreview
          colorCuerpo={colores.cuerpo}
          colorMangas={colores.mangas}
          colorVivos={colores.vivos}
          colorShort={colores.short}
          patron={patron}
          numero={numero}
          nombre={nombre}
          vista={vista}
          mostrarShort={mostrarShort}
          manga={manga}
          cuello={cuello}
          soloShort={soloShort}
          className="h-full max-h-full w-auto max-w-full"
        />
      </div>
    </div>
  );
});
