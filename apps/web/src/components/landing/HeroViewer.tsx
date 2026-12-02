"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { KitPreview, type KitPatron, type KitVista } from "@/components/kit/KitPreview";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { MonoLabel } from "@/components/ui/MonoLabel";

interface Combinacion {
  nombre: string;
  cuerpo: string;
  mangas: string;
  vivos: string;
  short: string;
  patron: KitPatron;
}

const COMBINACIONES: Combinacion[] = [
  { nombre: "Violeta y menta", cuerpo: "#a78bfa", mangas: "#a78bfa", vivos: "#34d399", short: "#09090b", patron: "solido" },
  { nombre: "Blanco y negro a franjas", cuerpo: "#fafafa", mangas: "#09090b", vivos: "#09090b", short: "#09090b", patron: "franjas" },
  { nombre: "Negro y rojo", cuerpo: "#09090b", mangas: "#ef4444", vivos: "#fafafa", short: "#09090b", patron: "bandas" },
  { nombre: "Verde esmeralda", cuerpo: "#047857", mangas: "#047857", vivos: "#fafafa", short: "#fafafa", patron: "solido" },
];

const VISTAS: { id: KitVista; etiqueta: string }[] = [
  { id: "frente", etiqueta: "Frente" },
  { id: "espalda", etiqueta: "Espalda" },
];

export function HeroViewer() {
  const [vista, setVista] = useState<KitVista>("frente");
  const [idx, setIdx] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const c = COMBINACIONES[idx] ?? COMBINACIONES[0]!;

  function onKey(e: KeyboardEvent, i: number) {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % VISTAS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + VISTAS.length) % VISTAS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = VISTAS.length - 1;
    else return;
    e.preventDefault();
    setVista(VISTAS[next]!.id);
    tabs.current[next]?.focus();
  }

  return (
    <div className="bg-surface border-outline-variant w-full rounded-2xl border">
      <div className="border-outline-variant flex items-center justify-between gap-3 border-b px-4 py-3">
        <div role="tablist" aria-label="Vista de la camiseta" className="bg-surface-lowest flex rounded-lg p-1">
          {VISTAS.map((v, i) => {
            const activa = v.id === vista;
            return (
              <button
                key={v.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`vista-tab-${v.id}`}
                aria-selected={activa}
                aria-controls="vista-panel"
                tabIndex={activa ? 0 : -1}
                onClick={() => setVista(v.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activa
                    ? "bg-surface-highest text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {v.etiqueta}
              </button>
            );
          })}
        </div>
        <MonoLabel>Vista previa</MonoLabel>
      </div>

      <div
        role="tabpanel"
        id="vista-panel"
        aria-labelledby={`vista-tab-${vista}`}
        className="flex justify-center px-4 py-6"
      >
        <KitPreview
          className="h-auto max-h-[420px] w-full max-w-[300px]"
          colorCuerpo={c.cuerpo}
          colorMangas={c.mangas}
          colorVivos={c.vivos}
          colorShort={c.short}
          patron={c.patron}
          numero="10"
          nombre="Capitán"
          vista={vista}
          title={`${vista === "frente" ? "Frente" : "Espalda"} del conjunto, combinación ${c.nombre}`}
        />
      </div>

      <div className="border-outline-variant flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <p className="text-on-surface-variant text-sm" aria-live="polite">
          {c.nombre}
        </p>
        <div role="group" aria-label="Combinaciones de color" className="flex items-center gap-3">
          {COMBINACIONES.map((k, i) => (
            <ColorSwatch
              key={k.nombre}
              color={k.cuerpo}
              label={k.nombre}
              selected={i === idx}
              onSelect={() => setIdx(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
