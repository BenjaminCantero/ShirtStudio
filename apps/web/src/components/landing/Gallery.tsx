import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { Chip } from "@/components/ui/Chip";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PLANTILLAS } from "@/lib/plantillas";

const TIPO = { conjunto: "Conjunto", camiseta: "Camiseta", short: "Short" } as const;

export function Gallery() {
  const ideas = PLANTILLAS.slice(0, 4);
  return (
    <section aria-label="Ideas para empezar" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <SectionHeader
        title="Ideas para empezar"
        description="Usa una como base y cámbiale todo en el editor."
        action={
          <Link
            href="/catalogo"
            className="text-primary hover:text-primary-strong rounded text-sm font-semibold underline-offset-4 hover:underline"
          >
            Ver todas las plantillas
          </Link>
        }
      />
      <ul className="mt-8 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {ideas.map((p) => (
          <li key={p.slug} className="bg-surface border-outline-variant flex flex-col overflow-hidden rounded-2xl border">
            <div className="bg-surface-lowest border-outline-variant flex h-56 items-center justify-center border-b p-4">
              <KitPreview
                className="h-full w-auto"
                colorCuerpo={p.preset.colores.cuerpo}
                colorMangas={p.preset.colores.mangas}
                colorVivos={p.preset.colores.vivos}
                colorShort={p.preset.colores.short}
                patron={p.preset.patron}
                numero={p.preset.numero}
                nombre={p.preset.nombre}
                mostrarShort={p.tipo !== "camiseta"}
                title={`Vista previa de ${p.nombre}`}
              />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <Chip tone="none">{TIPO[p.tipo]}</Chip>
              <h3 className="text-base font-bold">{p.nombre}</h3>
              <Link
                href={`/editor?model=${p.slug}`}
                aria-label={`Usar como base: ${p.nombre}`}
                className="border-outline text-on-surface hover:bg-surface-high hover:border-outline-strong mt-auto inline-flex items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
              >
                Usar como base
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
