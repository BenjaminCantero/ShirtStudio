import type { ReactNode } from "react";
import { KitPreview } from "@/components/kit/KitPreview";
import { Reveal } from "@/components/motion/Reveal";
import { Chip } from "@/components/ui/Chip";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PLANTILLAS } from "@/lib/plantillas";

function Kits() {
  return (
    <div className="flex items-end justify-center -space-x-5" aria-hidden="true">
      {PLANTILLAS.slice(0, 3).map((p, i) => (
        <KitPreview
          key={p.slug}
          mostrarShort={false}
          className={`h-24 w-auto transition-transform duration-300 group-hover:-translate-y-2 ${i === 1 ? "z-10 scale-110" : ""}`}
          colorCuerpo={p.preset.colores.cuerpo}
          colorMangas={p.preset.colores.mangas}
          colorVivos={p.preset.colores.vivos}
          patron={p.preset.patron}
          numero={p.preset.numero}
        />
      ))}
    </div>
  );
}

function Ajustes() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <div className="flex gap-2.5">
        {["#a78bfa", "#34d399", "#fafafa", "#ef4444", "#047857"].map((c) => (
          <span
            key={c}
            className="border-outline-strong h-6 w-6 rounded-full border transition-transform duration-300 group-hover:scale-110"
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
      <div className="flex gap-2">
        <Chip tone="primary">Dorsal #10</Chip>
        <Chip tone="tertiary">Escudo</Chip>
      </div>
    </div>
  );
}

function Archivos() {
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-hidden="true">
      <Chip tone="none">Mis diseños</Chip>
      <Chip tone="tertiary">.png</Chip>
      <Chip tone="primary">.pdf</Chip>
    </div>
  );
}

const PASOS: { titulo: string; texto: string; visual: ReactNode }[] = [
  {
    titulo: "Elige una plantilla",
    texto: "Empieza por un conjunto, una camiseta o un short de fútbol ya armado.",
    visual: <Kits />,
  },
  {
    titulo: "Personaliza",
    texto: "Cambia colores y patrón, añade dorsal, nombre, escudo y sponsors.",
    visual: <Ajustes />,
  },
  {
    titulo: "Guarda y exporta",
    texto: "Guarda el diseño en Mis diseños y descárgalo como PNG o PDF.",
    visual: <Archivos />,
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="como-titulo" className="px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <SectionHeader
            size="lg"
            label="Cómo funciona"
            title="Del primer color al archivo final"
            description="Tres pasos, sin instalar nada."
          />
        </Reveal>
        <ol className="relative mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          <div
            className="border-outline absolute left-[16%] right-[16%] top-[3.1rem] hidden border-t border-dashed md:block"
            aria-hidden="true"
          />
          {PASOS.map((p, i) => (
            <Reveal as="li" key={p.titulo} delay={i * 120}>
              <div className="bg-surface border-outline-variant card-lift group relative flex h-full flex-col rounded-3xl border p-6 sm:p-7">
                <span
                  aria-hidden="true"
                  className="from-primary to-tertiary bg-linear-to-br text-on-primary relative z-10 mb-6 flex h-11 w-11 items-center justify-center rounded-full font-mono text-sm font-bold shadow-[0_0_18px_rgba(167,139,250,0.35)]"
                >
                  0{i + 1}
                </span>
                <h3 className="text-on-surface text-xl font-bold uppercase tracking-tight">
                  {p.titulo}
                </h3>
                <p className="text-on-surface-variant mt-2 text-sm leading-relaxed">{p.texto}</p>
                <div className="bg-surface-lowest border-outline-variant mt-6 flex min-h-32 flex-1 items-center justify-center rounded-2xl border p-4 shadow-inner">
                  {p.visual}
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
