"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { MonoLabel } from "@/components/ui/MonoLabel";
import type { Plantilla } from "@/lib/plantillas";
import type { Logos } from "./ControlsPanel";
import { LayersPanel, type Layer } from "./LayersPanel";
import { Ico } from "./icons";
import type { Diseno } from "./useDisenoEditor";

const TIPO = { conjunto: "Conjunto", camiseta: "Camiseta", short: "Short" } as const;
const CUELLO = { redondo: "Redondo", v: "En V", polo: "Polo" } as const;
const MANGA = { corta: "Corta", larga: "Larga" } as const;

function Dato({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <dt className="text-on-surface-variant">{k}</dt>
      <dd className="text-on-surface">{v}</dd>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-outline-variant border-b p-4">
      <MonoLabel as="h3" className="mb-2 block">
        {titulo}
      </MonoLabel>
      {children}
    </section>
  );
}

export function InspectorPanel({
  plantilla,
  diseno,
  logos,
  haySesion,
  avisoLogin,
  loginHref,
  onGuardar,
  onExportPng,
  exportando,
}: {
  plantilla: Plantilla;
  diseno: Diseno;
  logos: Logos;
  haySesion: boolean;
  avisoLogin: boolean;
  loginHref: string;
  onGuardar: () => void;
  onExportPng: () => void;
  exportando: boolean;
}) {
  const capas: Layer[] = [
    ...(plantilla.tipo !== "short"
      ? [
          { id: "cuerpo", name: "Cuerpo", color: diseno.colores.cuerpo },
          { id: "mangas", name: "Mangas", color: diseno.colores.mangas },
        ]
      : []),
    {
      id: "vivos",
      name: plantilla.tipo === "short" ? "Cinturilla y vivos" : "Cuello y vivos",
      color: diseno.colores.vivos,
    },
    ...(plantilla.tipo !== "camiseta"
      ? [{ id: "short", name: "Short", color: diseno.colores.short }]
      : []),
    ...(diseno.patron !== "solido"
      ? [{ id: "patron", name: "Patrón", detalle: diseno.patron }]
      : []),
    ...(plantilla.tipo !== "short"
      ? [
          {
            id: "dorsal",
            name: "Dorsal",
            detalle: `${diseno.numero || "–"} ${diseno.nombre}`.trim(),
          },
        ]
      : []),
    ...(logos.escudo ? [{ id: "escudo", name: "Escudo", detalle: "PNG/SVG" }] : []),
    ...(logos.sponsor ? [{ id: "sponsor", name: "Sponsor", detalle: "PNG/SVG" }] : []),
  ];

  return (
    <div className="flex flex-col">
      <section className="border-outline-variant border-b p-4">
        <div className="gradient-border bg-surface-lowest rounded-xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <MonoLabel>Plantilla base</MonoLabel>
            <Chip tone="tertiary">Lista</Chip>
          </div>
          <p className="text-on-surface mt-2 text-base font-semibold">{plantilla.nombre}</p>
          <dl className="divide-outline-variant mt-1 divide-y">
            <Dato k="Tipo" v={TIPO[plantilla.tipo]} />
            <Dato k="Cuello" v={CUELLO[plantilla.cuello]} />
            <Dato k="Manga" v={MANGA[plantilla.manga]} />
          </dl>
        </div>
      </section>

      <Seccion titulo="Capas">
        <LayersPanel layers={capas} />
      </Seccion>

      <section className="flex flex-col gap-3 p-4">
        <Button variant="secondary" onClick={onGuardar} className="w-full">
          <Ico name="save" />
          Guardar en Mis diseños
        </Button>
        <p aria-live="polite" className="text-on-surface-variant text-xs empty:hidden">
          {!haySesion && avisoLogin ? (
            <>
              Necesitas una cuenta para guardar.{" "}
              <Link href={loginHref} className="text-primary underline underline-offset-2">
                Iniciar sesión
              </Link>
            </>
          ) : null}
        </p>
        <Button
          variant="glow"
          size="lg"
          onClick={onExportPng}
          loading={exportando}
          className="w-full font-bold uppercase"
        >
          {!exportando && <Ico name="download" />}
          Exportar PNG
        </Button>
        <p className="text-on-surface-variant text-center text-xs">
          Imagen de la vista actual, a doble resolución.
        </p>
        <p
          className="text-on-surface-variant/70 cursor-not-allowed text-center font-mono text-[11px] tracking-[0.06em]"
          aria-disabled="true"
        >
          Exportar PDF (próximamente)
        </p>
      </section>
    </div>
  );
}
