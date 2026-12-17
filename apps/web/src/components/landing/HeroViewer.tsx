"use client";

import { useState } from "react";
import { KitStage } from "@/components/kit/KitStage";
import type { KitCuello, KitPatron } from "@/components/kit/KitPreview";
import { ColorSwatch } from "@/components/ui/ColorSwatch";
import { MonoLabel } from "@/components/ui/MonoLabel";

interface Combinacion {
  nombre: string;
  cuerpo: string;
  mangas: string;
  vivos: string;
  short: string;
  patron: KitPatron;
  cuello: KitCuello;
  numero: string;
  dorsal: string;
}

const COMBINACIONES: Combinacion[] = [
  {
    nombre: "Violeta y menta",
    cuerpo: "#a78bfa",
    mangas: "#a78bfa",
    vivos: "#34d399",
    short: "#09090b",
    patron: "solido",
    cuello: "redondo",
    numero: "10",
    dorsal: "Capitán",
  },
  {
    nombre: "Blanco y negro a franjas",
    cuerpo: "#fafafa",
    mangas: "#09090b",
    vivos: "#09090b",
    short: "#09090b",
    patron: "franjas",
    cuello: "redondo",
    numero: "9",
    dorsal: "Goleador",
  },
  {
    nombre: "Negro y rojo",
    cuerpo: "#09090b",
    mangas: "#ef4444",
    vivos: "#fafafa",
    short: "#09090b",
    patron: "bandas",
    cuello: "v",
    numero: "7",
    dorsal: "Extremo",
  },
  {
    nombre: "Verde esmeralda",
    cuerpo: "#047857",
    mangas: "#047857",
    vivos: "#fafafa",
    short: "#fafafa",
    patron: "solido",
    cuello: "polo",
    numero: "1",
    dorsal: "Arquero",
  },
];

export function HeroViewer() {
  const [idx, setIdx] = useState(0);
  const c = COMBINACIONES[idx] ?? COMBINACIONES[0]!;

  return (
    <div className="w-full">
      <KitStage
        label="VIEWPORT // KIT_LOCAL_2027"
        colorCuerpo={c.cuerpo}
        colorMangas={c.mangas}
        colorVivos={c.vivos}
        colorShort={c.short}
        patron={c.patron}
        cuello={c.cuello}
        numero={c.numero}
        nombre={c.dorsal}
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <MonoLabel className="block">Combinación</MonoLabel>
          <p className="text-on-surface mt-0.5 text-sm font-semibold" aria-live="polite">
            {c.nombre}
          </p>
        </div>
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
