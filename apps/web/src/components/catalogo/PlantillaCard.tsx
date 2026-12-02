import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { buttonClasses } from "@/components/ui/buttonStyles";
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
  onVistaRapida: (slug: string) => void;
}

export const PATRON_LABEL = {
  solido: "Sólido",
  franjas: "Franjas",
  bandas: "Banda",
  hex: "Hexágonos",
  esports: "Esports",
} as const;

const ICON = {
  className: "h-3.5 w-3.5 shrink-0",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function PlantillaCard({
  plantilla: p,
  favorita,
  onToggleFavorita,
  onVistaRapida,
}: PlantillaCardProps) {
  const esShort = p.tipo === "short";
  const patron = PATRON_LABEL[p.preset.patron];
  const franja = esShort
    ? `Short · ${patron}`
    : `${CUELLO_LABEL[p.cuello].replace("Cuello ", "")} · ${patron}`;

  return (
    <article className="bg-surface border-outline-variant card-lift group flex h-full flex-col overflow-hidden rounded-2xl border">
      <div
        className="bg-surface-lowest relative aspect-[4/5] overflow-hidden"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 52%, color-mix(in srgb, ${p.preset.colores.cuerpo} 30%, transparent), transparent 68%)`,
        }}
      >
        <div className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
        <span className="bg-background/70 border-outline-variant text-on-surface-variant absolute left-3 top-3 z-10 max-w-[calc(100%-4.5rem)] truncate rounded-md border px-2 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.08em] backdrop-blur-md">
          ID: {p.slug.toUpperCase()}
        </span>
        <button
          type="button"
          aria-pressed={favorita}
          aria-label={`Favorita: ${p.nombre}`}
          onClick={() => onToggleFavorita(p.slug)}
          className={`bg-background/70 border-outline-variant hover:bg-surface-highest focus-visible:outline-primary absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full border backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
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
        <span className="bg-primary/15 text-primary border-primary/30 absolute bottom-14 left-3 z-10 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.08em]">
          {TIPO_LABEL[p.tipo]}
        </span>
        <KitPreview
          {...kitPropsDePlantilla(p)}
          className="absolute inset-0 h-full w-full px-8 pb-14 pt-14 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          title={`Vista previa de ${p.nombre}`}
        />
        <div className="bg-background/70 border-outline-variant text-tertiary absolute inset-x-0 bottom-0 z-10 border-t px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] backdrop-blur-md">
          {franja}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="text-on-surface text-lg font-black tracking-tight">{p.nombre}</h3>
          <p className="text-primary mt-1 font-mono text-xs">{p.zonas.length} zonas editables</p>
          <p className="text-on-surface-variant mt-2 text-sm leading-relaxed">{p.descripcion}</p>
        </div>

        <ul className="text-on-surface-variant mt-auto flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px] uppercase tracking-[0.08em]">
          {!esShort && (
            <>
              <li className="flex items-center gap-1.5">
                <svg {...ICON}>
                  <path d="M8 4l4 5 4-5M4 7l4-3 1 4-2 12h10L15 8l1-4 4 3-2 5-2-1" />
                </svg>
                {CUELLO_LABEL[p.cuello].replace("Cuello ", "")}
              </li>
              <li className="flex items-center gap-1.5">
                <svg {...ICON}>
                  <path d="M3 9l5-4h8l5 4-2 4-3-2v9H8v-9l-3 2z" />
                </svg>
                {MANGA_LABEL[p.manga].replace("Manga ", "")}
              </li>
            </>
          )}
          <li className="flex items-center gap-1.5">
            <svg {...ICON}>
              <path d="M5 4v16M10 4v16M15 4v16M20 4v16" />
            </svg>
            {patron}
          </li>
        </ul>

        <div className="grid gap-2 sm:grid-cols-2">
          <Link
            href={`/editor?model=${p.slug}`}
            aria-label={`Abrir ${p.nombre} en el editor`}
            className={`${buttonClasses("glow", "md")} sm:col-span-2`}
          >
            Abrir en editor
          </Link>
          <button
            type="button"
            onClick={() => onVistaRapida(p.slug)}
            aria-label={`Vista rápida de ${p.nombre}`}
            className={`${buttonClasses("secondary", "md")} sm:col-span-2`}
          >
            Vista rápida
          </button>
        </div>
      </div>
    </article>
  );
}
