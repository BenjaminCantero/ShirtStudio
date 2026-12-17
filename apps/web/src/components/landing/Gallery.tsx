import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { Reveal } from "@/components/motion/Reveal";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PLANTILLAS } from "@/lib/plantillas";

const TIPO = { conjunto: "Conjunto", camiseta: "Camiseta", short: "Short" } as const;
const PATRON = {
  solido: "Sólido",
  franjas: "Franjas",
  bandas: "Banda",
  hex: "Hexágonos",
  esports: "Esports",
} as const;
const CUELLO = { redondo: "Cuello redondo", v: "Cuello en V", polo: "Cuello polo" } as const;

export function Gallery() {
  const ideas = PLANTILLAS.slice(0, 4);
  return (
    <section
      aria-labelledby="ideas-titulo"
      className="bg-surface-lowest border-outline-variant relative overflow-hidden border-y px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <Orb tone="tertiary" className="-right-32 top-10 h-80 w-96" />
      <div className="relative mx-auto max-w-7xl">
        <Reveal>
          <SectionHeader
            size="lg"
            label="Plantillas de fútbol"
            title="Ideas para empezar"
            description="Usa una como base y cámbiale todo en el editor."
            action={
              <Link
                href="/catalogo"
                className="text-primary hover:text-primary-fixed rounded text-sm font-semibold underline-offset-4 hover:underline"
              >
                Ver todas las plantillas
              </Link>
            }
          />
        </Reveal>
        <ul className="mt-12 grid grid-cols-1 gap-5 min-[560px]:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {ideas.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={i * 90}>
              <article className="bg-surface border-outline-variant card-lift group flex h-full flex-col overflow-hidden rounded-2xl border">
                <div className="bg-surface-lowest relative flex h-72 items-center justify-center overflow-hidden p-6">
                  <div
                    className="absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
                    style={{
                      background: `radial-gradient(circle at 50% 55%, ${p.preset.colores.cuerpo}26, transparent 62%)`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="bg-dots-primary absolute inset-0 opacity-20" aria-hidden="true" />
                  <KitPreview
                    className="relative h-full w-auto transition-transform duration-500 group-hover:scale-105"
                    colorCuerpo={p.preset.colores.cuerpo}
                    colorMangas={p.preset.colores.mangas}
                    colorVivos={p.preset.colores.vivos}
                    colorShort={p.preset.colores.short}
                    patron={p.preset.patron}
                    numero={p.preset.numero}
                    nombre={p.preset.nombre}
                    cuello={p.cuello}
                    manga={p.manga}
                    mostrarShort={p.tipo !== "camiseta"}
                    title={`Vista previa de ${p.nombre}`}
                  />
                  <span className="bg-surface-lowest/80 text-primary absolute left-3 top-3 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
                    {TIPO[p.tipo]}
                  </span>
                </div>
                <div className="border-outline-variant flex flex-1 flex-col gap-4 border-t p-5">
                  <div>
                    <div className="text-on-surface-variant mb-1 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider">
                      <span className="truncate">REF: {p.slug}</span>
                      <span className="text-tertiary shrink-0">{PATRON[p.preset.patron]}</span>
                    </div>
                    <h3 className="text-on-surface text-lg font-bold">{p.nombre}</h3>
                    <p className="text-on-surface-variant mt-1 text-xs leading-relaxed">
                      {p.descripcion}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {[
                        p.preset.colores.cuerpo,
                        p.preset.colores.mangas,
                        p.preset.colores.vivos,
                      ].map((c, k) => (
                        <span
                          key={k}
                          className="border-outline-strong h-4 w-4 rounded-full border"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <MonoLabel className="text-[10px]">{CUELLO[p.cuello]}</MonoLabel>
                  </div>
                  <Link
                    href={`/editor?model=${p.slug}`}
                    aria-label={`Usar como base: ${p.nombre}`}
                    className="bg-surface-highest hover:bg-primary hover:text-on-primary text-on-surface inline-flex items-center justify-center rounded-lg px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Usar como base
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
