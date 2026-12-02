import type { ReactNode } from "react";
import { KitPreview } from "@/components/kit/KitPreview";
import { Chip } from "@/components/ui/Chip";
import { SectionHeader } from "@/components/ui/SectionHeader";

function Card({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`bg-surface border-outline-variant flex flex-col overflow-hidden rounded-2xl border ${className ?? ""}`}
    >
      <div className="bg-surface-lowest border-outline-variant flex h-44 items-center justify-center border-b">
        {children}
      </div>
      <div className="p-5">
        <h3 className="text-lg font-bold tracking-[-0.01em]">{title}</h3>
        <p className="text-on-surface-variant mt-1.5 text-sm">{text}</p>
      </div>
    </article>
  );
}

function Orbita() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 320 160" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        <ellipse cx="160" cy="80" rx="130" ry="46" stroke="currentColor" className="text-outline" strokeDasharray="4 6" />
        <path d="M290 80 A130 46 0 0 1 160 126" stroke="currentColor" className="text-primary" strokeWidth="2" strokeLinecap="round" />
        <circle cx="160" cy="126" r="5" fill="currentColor" className="text-primary" />
      </svg>
      <KitPreview mostrarShort={false} className="relative h-28 w-auto" title="Camiseta con órbita de giro" />
      <span className="bg-surface-high border-outline-variant text-on-surface-variant absolute right-4 bottom-3 rounded-full border px-2 py-0.5 font-mono text-[11px] tracking-[0.08em]">
        360°
      </span>
    </div>
  );
}

function Dorsales() {
  return (
    <div className="flex items-end gap-5" aria-hidden="true">
      <span className="text-on-surface text-7xl leading-none font-black tracking-[-0.04em]">10</span>
      <div className="text-on-surface-variant flex flex-col gap-1 pb-1 text-xl leading-none">
        <span className="font-sans font-extrabold">Aa</span>
        <span className="font-mono font-bold">Aa</span>
        <span className="font-sans font-light italic">Aa</span>
      </div>
    </div>
  );
}

function Escudos() {
  return (
    <div className="flex items-center gap-4" aria-hidden="true">
      <svg viewBox="0 0 48 56" className="text-primary h-16 w-14" fill="none">
        <path d="M24 3 L44 10 V28 C44 40 34 49 24 53 C14 49 4 40 4 28 V10 Z" stroke="currentColor" strokeWidth="2" />
        <path d="M24 16 L28 26 H38 L30 32 L33 42 L24 36 L15 42 L18 32 L10 26 H20 Z" fill="currentColor" opacity="0.4" />
      </svg>
      <div className="flex flex-col gap-2">
        <Chip tone="tertiary">SVG</Chip>
        <Chip tone="primary">PNG</Chip>
      </div>
      <div className="border-outline-strong text-on-surface-variant flex h-12 w-24 items-center justify-center rounded-md border border-dashed font-mono text-[11px] tracking-[0.08em] uppercase">
        Sponsor
      </div>
    </div>
  );
}

function Exportar() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      <div className="bg-surface-high border-outline-variant text-on-surface flex w-56 items-center justify-between rounded-lg border px-3 py-2 text-sm">
        Guardar en Mis diseños
        <span className="bg-tertiary h-2 w-2 rounded-full" />
      </div>
      <div className="flex gap-2">
        <span className="border-outline text-on-surface rounded-lg border px-3 py-1.5 text-sm font-medium">Exportar PNG</span>
        <span className="border-outline text-on-surface rounded-lg border px-3 py-1.5 text-sm font-medium">Exportar PDF</span>
      </div>
    </div>
  );
}

export function Capabilities() {
  return (
    <section aria-label="Capacidades del editor" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeader
        title="Todo lo que necesitas para tu equipación"
        description="Un solo editor para el diseño completo del conjunto."
      />
      <div className="mt-8 grid gap-4 md:grid-cols-6">
        <Card
          className="md:col-span-4"
          title="Editor 3D 360°"
          text="Gira el conjunto, mira cada ángulo y cambia colores y patrones sobre el modelo."
        >
          <Orbita />
        </Card>
        <Card
          className="md:col-span-2"
          title="Dorsales y tipografías"
          text="Número y nombre en la espalda, con el estilo de letra que prefieras."
        >
          <Dorsales />
        </Card>
        <Card
          className="md:col-span-3"
          title="Escudos y sponsors"
          text="Sube tu escudo o el logo de un patrocinador en SVG o PNG y colócalo en la camiseta."
        >
          <Escudos />
        </Card>
        <Card
          className="md:col-span-3"
          title="Guardar y exportar"
          text="Guarda tus diseños para seguir luego y descárgalos como PNG o PDF."
        >
          <Exportar />
        </Card>
      </div>
    </section>
  );
}
