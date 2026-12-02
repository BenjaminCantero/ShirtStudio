import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { Chip } from "@/components/ui/Chip";
import {
  CUELLO_LABEL,
  MANGA_LABEL,
  TIPO_LABEL,
  kitPropsDePlantilla,
  type Plantilla,
} from "@/lib/plantillas";

interface PlantillaCardProps {
  plantilla: Plantilla;
  favorita: boolean;
  onToggleFavorita: (slug: string) => void;
}

export function PlantillaCard({ plantilla: p, favorita, onToggleFavorita }: PlantillaCardProps) {
  const specs =
    p.tipo === "short"
      ? [`${p.zonas.length} zonas editables`]
      : [CUELLO_LABEL[p.cuello], MANGA_LABEL[p.manga], `${p.zonas.length} zonas editables`];

  return (
    <article className="bg-surface border-outline-variant hover:border-outline-strong flex h-full flex-col overflow-hidden rounded-xl border transition-colors">
      <div
        className="bg-surface-lowest relative aspect-[4/3] sm:aspect-[5/4]"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 55%, color-mix(in srgb, ${p.preset.colores.cuerpo} 22%, transparent), transparent 65%)`,
        }}
      >
        <Chip tone="primary" className="absolute left-3 top-3">
          {TIPO_LABEL[p.tipo]}
        </Chip>
        <button
          type="button"
          aria-pressed={favorita}
          aria-label={`Favorita: ${p.nombre}`}
          onClick={() => onToggleFavorita(p.slug)}
          className={`bg-surface-high/80 border-outline-variant hover:bg-surface-highest absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border transition-colors ${
            favorita ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px]"
            fill={favorita ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9 6.7 19.7l1.1-5.9L3.5 9.7l5.9-.8z" />
          </svg>
        </button>
        <KitPreview
          {...kitPropsDePlantilla(p)}
          className="absolute inset-0 h-full w-full px-6 pb-4 pt-12"
          title={`Vista previa de ${p.nombre}`}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="text-on-surface text-lg font-bold tracking-[-0.01em]">{p.nombre}</h3>
          <p className="text-on-surface-variant mt-1 text-sm leading-relaxed">{p.descripcion}</p>
        </div>

        <ul className="text-on-surface-variant mt-auto flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em]">
          {specs.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>

        <Link
          href={`/editor?model=${p.slug}`}
          aria-label={`Abrir ${p.nombre} en el editor`}
          className="bg-primary text-on-primary hover:bg-primary-strong inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors"
        >
          Abrir en editor
        </Link>
      </div>
    </article>
  );
}
