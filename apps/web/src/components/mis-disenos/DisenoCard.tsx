import Link from "next/link";
import { KitPreview } from "@/components/kit/KitPreview";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { plantillaPorSlug } from "@/lib/plantillas";
import { type Diseno, haceTexto } from "./datos";

interface Props {
  diseno: Diseno;
  onDuplicar: (d: Diseno) => void;
  onRenombrar: (d: Diseno) => void;
  onEliminar: (d: Diseno) => void;
  onExportar: (d: Diseno) => void;
}

export function DisenoCard({ diseno: d, onDuplicar, onRenombrar, onEliminar, onExportar }: Props) {
  const base = plantillaPorSlug(d.plantilla);
  const conShort = base?.tipo !== "camiseta";
  const final = d.estado === "finalizado";

  return (
    <article className="bg-surface border-outline-variant flex h-full flex-col overflow-hidden rounded-xl border">
      <div className="bg-surface-lowest relative flex h-64 items-center justify-center px-6 py-4">
        <div className="absolute left-3 top-3">
          <Chip tone={final ? "tertiary" : "primary"}>{final ? "Finalizado" : "Borrador"}</Chip>
        </div>
        <KitPreview
          className="h-full w-auto"
          colorCuerpo={d.colores.cuerpo}
          colorMangas={d.colores.mangas}
          colorVivos={d.colores.vivos}
          colorShort={d.colores.short}
          patron={d.patron}
          numero={d.numero}
          nombre={d.dorsal}
          mostrarShort={conShort}
          title={`Vista previa de ${d.nombre}`}
        />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="min-w-0">
          <h3 className="text-on-surface truncate text-base font-bold tracking-[-0.01em]">
            {d.nombre}
          </h3>
          <p className="text-on-surface-variant mt-1 text-sm">
            Base: {base?.nombre ?? "Plantilla"}
          </p>
          <p className="text-on-surface-variant font-mono text-xs">{haceTexto(d.hace)}</p>
        </div>

        <div className="mt-auto flex flex-col gap-2">
          <Link
            href={`/editor?model=${d.plantilla}`}
            className="bg-primary text-on-primary hover:bg-primary-strong inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors"
          >
            Abrir en editor
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="sm" onClick={() => onDuplicar(d)}>
              Duplicar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onRenombrar(d)}>
              Renombrar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onExportar(d)}>
              Exportar
            </Button>
            <Button variant="danger" size="sm" onClick={() => onEliminar(d)}>
              Eliminar
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
