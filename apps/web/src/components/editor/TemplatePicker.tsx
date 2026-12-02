import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { Chip } from "@/components/ui/Chip";
import { PLANTILLAS } from "@/lib/plantillas";

const TIPO = { conjunto: "Conjunto", camiseta: "Camiseta", short: "Short" } as const;

/** Pantalla de elección de plantilla cuando /editor se abre sin `?model=`. */
export function TemplatePicker({ notFound = false }: { notFound?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-on-surface text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
        {notFound ? "No encontramos esa plantilla" : "Elige una plantilla para empezar"}
      </h1>
      <p className="text-on-surface-variant mt-2 max-w-prose text-sm">
        {notFound
          ? "Elige otra de la lista. Podrás cambiar colores, dorsal y patrón después."
          : "Cada una arranca con colores y patrón distintos. Todo se puede cambiar en el editor."}
      </p>
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANTILLAS.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/editor?model=${p.slug}`}
              className="bg-surface border-outline-variant hover:border-outline-strong flex h-full flex-col gap-3 rounded-xl border p-4 transition-colors"
            >
              <div className="bg-surface-lowest flex h-44 items-center justify-center rounded-lg">
                <KitPreview
                  colorCuerpo={p.preset.colores.cuerpo}
                  colorMangas={p.preset.colores.mangas}
                  colorVivos={p.preset.colores.vivos}
                  colorShort={p.preset.colores.short}
                  patron={p.preset.patron}
                  numero={p.preset.numero}
                  nombre={p.preset.nombre}
                  mostrarShort={p.tipo !== "camiseta"}
                  className="h-full w-auto"
                  title={`Vista previa de ${p.nombre}`}
                />
              </div>
              <Chip tone="primary" className="self-start">
                {TIPO[p.tipo]}
              </Chip>
              <span className="text-on-surface text-base font-semibold">{p.nombre}</span>
              <span className="text-on-surface-variant text-sm">{p.descripcion}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
