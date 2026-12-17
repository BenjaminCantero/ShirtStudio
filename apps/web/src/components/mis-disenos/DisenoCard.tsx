"use client";

import { useEffect, useRef, useState } from "react";
import { KitPreview } from "@/components/kit/KitPreview";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { LinkButton } from "@/components/ui/LinkButton";
import { plantillaPorSlug } from "@/lib/plantillas";
import { type Diseno, PATRON_LABEL, haceCorto } from "./datos";

interface Props {
  diseno: Diseno;
  onDuplicar: (d: Diseno) => void;
  onRenombrar: (d: Diseno) => void;
  onEliminar: (d: Diseno) => void;
  onExportar: (d: Diseno) => void;
}

const ITEM =
  "text-on-surface-variant hover:bg-surface-highest hover:text-on-surface block w-full rounded-md px-3 py-2 text-left text-sm transition-colors";

export function DisenoCard({ diseno: d, onDuplicar, onRenombrar, onEliminar, onExportar }: Props) {
  const base = plantillaPorSlug(d.plantilla);
  const conShort = base?.tipo !== "camiseta";
  const final = d.estado === "finalizado";
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const fuera = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [menu]);

  const accion = (fn: (d: Diseno) => void) => () => {
    setMenu(false);
    fn(d);
  };

  return (
    <article className="bg-surface border-outline-variant card-lift group flex h-full flex-col overflow-hidden rounded-2xl border">
      <div className="bg-surface-lowest relative flex h-72 items-center justify-center overflow-hidden px-6 pb-12 pt-6">
        {/* Luz del color del kit */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-[70px] transition-opacity duration-500 group-hover:opacity-70"
          style={{ backgroundColor: d.colores.cuerpo }}
        />
        <div className="bg-dots-primary absolute inset-0 opacity-40" aria-hidden="true" />

        <div className="absolute left-3 top-3 z-10">
          <Chip tone={final ? "tertiary" : "primary"} className="bg-surface-high/90 backdrop-blur">
            {final ? "Finalizado" : "Borrador"}
          </Chip>
        </div>

        <div ref={menuRef} className="absolute right-3 top-3 z-20">
          <button
            type="button"
            aria-label={`Más acciones para ${d.nombre}`}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
            className="bg-surface-high/90 border-outline-variant text-on-surface-variant hover:text-on-surface flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur transition-colors"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
          {menu && (
            <div
              role="menu"
              className="bg-surface-high border-outline-variant absolute right-0 mt-2 w-40 rounded-lg border p-1 shadow-xl shadow-black/50"
            >
              <button type="button" role="menuitem" className={ITEM} onClick={accion(onRenombrar)}>
                Renombrar
              </button>
              <button type="button" role="menuitem" className={ITEM} onClick={accion(onDuplicar)}>
                Duplicar
              </button>
              <button type="button" role="menuitem" className={ITEM} onClick={accion(onExportar)}>
                Exportar
              </button>
              <button
                type="button"
                role="menuitem"
                className={`${ITEM} !text-error-fg`}
                onClick={accion(onEliminar)}
              >
                Eliminar
              </button>
            </div>
          )}
        </div>

        <KitPreview
          className="relative h-full w-auto drop-shadow-2xl transition-transform duration-500 group-hover:scale-105"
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

        <div className="bg-surface-high/80 border-outline-variant text-on-surface-variant absolute inset-x-0 bottom-0 flex items-center justify-between border-t px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] backdrop-blur">
          <span>Patrón: {PATRON_LABEL[d.patron]}</span>
          <span
            className="border-outline-strong h-3 w-3 rounded-full border"
            style={{ backgroundColor: d.colores.cuerpo }}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-on-surface truncate text-lg font-black uppercase tracking-tight">
              {d.nombre}
            </h3>
            <Chip tone="none" className="shrink-0">
              {conShort ? "Conjunto" : "Camiseta"}
            </Chip>
          </div>
          <p className="text-on-surface-variant mt-1 text-sm">
            {final ? "Listo para exportar." : "En progreso: ábrelo y sigue ajustando."}
          </p>
        </div>

        <dl className="border-outline-variant bg-surface-lowest grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border p-3 font-mono text-xs">
          <dt className="text-on-surface-variant">Plantilla</dt>
          <dd className="text-on-surface truncate text-right">{base?.nombre ?? "Plantilla"}</dd>
          <dt className="text-on-surface-variant">Modificado</dt>
          <dd className="text-on-surface truncate text-right">{haceCorto(d.hace)}</dd>
          <dt className="text-on-surface-variant">Dorsal</dt>
          <dd className="text-on-surface truncate text-right">
            {d.numero} · {d.dorsal}
          </dd>
        </dl>

        <div className="mt-auto flex flex-col gap-2">
          <LinkButton
            href={`/editor?model=${d.plantilla}`}
            variant={final ? "primary" : "glow"}
            className="w-full"
          >
            {final ? "Abrir en editor" : "Continuar editando"}
          </LinkButton>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="secondary" size="sm" onClick={() => onDuplicar(d)}>
              Duplicar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onRenombrar(d)}>
              Renombrar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onExportar(d)}>
              Exportar
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
