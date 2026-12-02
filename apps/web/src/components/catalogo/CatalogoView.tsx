"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CUELLO_LABEL, MANGA_LABEL, TIPO_LABEL, type Plantilla } from "@/lib/plantillas";
import { FiltroChip } from "./FiltroChip";
import { PlantillaCard } from "./PlantillaCard";
import {
  CUELLOS,
  FILTROS_VACIOS,
  MANGAS,
  TIPOS,
  aplicarFiltros,
  hayFiltros,
  type Estado,
  type Filtros,
} from "./filtros";

interface CatalogoViewProps {
  plantillas: Plantilla[];
  estadoInicial: Estado;
  filtrosIniciales: Filtros;
}

/** Refleja los filtros en la URL (?tipo=&cuello=&manga=) sin recargar, para poder compartirla. */
function sincronizarUrl(f: Filtros) {
  const url = new URL(window.location.href);
  for (const k of ["tipo", "cuello", "manga"] as const) {
    const v = f[k];
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  window.history.replaceState(null, "", url);
}

export function CatalogoView({ plantillas, estadoInicial, filtrosIniciales }: CatalogoViewProps) {
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  const [filtros, setFiltros] = useState<Filtros>(filtrosIniciales);
  const [favoritas, setFavoritas] = useState<ReadonlySet<string>>(new Set());

  const cambiar = (parcial: Partial<Filtros>) => {
    const siguiente = { ...filtros, ...parcial };
    setFiltros(siguiente);
    sincronizarUrl(siguiente);
  };
  const alternar = <K extends keyof Filtros>(clave: K, valor: NonNullable<Filtros[K]>) =>
    cambiar({ [clave]: filtros[clave] === valor ? null : valor });
  const limpiar = () => cambiar(FILTROS_VACIOS);

  const toggleFavorita = (slug: string) =>
    setFavoritas((prev) => {
      const sig = new Set(prev);
      if (!sig.delete(slug)) sig.add(slug);
      return sig;
    });

  const base = estado === "empty" ? [] : plantillas;
  const visibles = aplicarFiltros(base, filtros);
  const mostrarFiltros = estado === "idle" && base.length > 0;

  return (
    <>
      <SectionHeader
        as="h1"
        label="Catálogo base de fútbol"
        title="Plantillas"
        description="Elige un punto de partida y personalízalo en el editor: colores, dorsal, escudo y patrón."
        action={
          <div className="flex flex-wrap gap-2">
            <Chip tone="primary">Solo fútbol</Chip>
            <Chip tone="tertiary">{plantillas.length} plantillas</Chip>
          </div>
        }
      />

      {mostrarFiltros && (
        <div className="mt-8 flex flex-col gap-4">
          <div role="group" aria-label="Tipo de prenda" className="flex flex-wrap gap-2">
            <FiltroChip activo={filtros.tipo === null} onClick={() => cambiar({ tipo: null })}>
              Todos
            </FiltroChip>
            {TIPOS.map((t) => (
              <FiltroChip key={t} activo={filtros.tipo === t} onClick={() => alternar("tipo", t)}>
                {TIPO_LABEL[t]}
              </FiltroChip>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-8">
            <div
              role="group"
              aria-labelledby="filtro-cuello"
              className="flex flex-wrap items-center gap-2"
            >
              <MonoLabel as="span" className="mr-1">
                <span id="filtro-cuello">Cuello</span>
              </MonoLabel>
              {CUELLOS.map((c) => (
                <FiltroChip
                  key={c}
                  activo={filtros.cuello === c}
                  onClick={() => alternar("cuello", c)}
                >
                  {CUELLO_LABEL[c].replace("Cuello ", "")}
                </FiltroChip>
              ))}
            </div>
            <div
              role="group"
              aria-labelledby="filtro-manga"
              className="flex flex-wrap items-center gap-2"
            >
              <MonoLabel as="span" className="mr-1">
                <span id="filtro-manga">Manga</span>
              </MonoLabel>
              {MANGAS.map((m) => (
                <FiltroChip
                  key={m}
                  activo={filtros.manga === m}
                  onClick={() => alternar("manga", m)}
                >
                  {MANGA_LABEL[m].replace("Manga ", "")}
                </FiltroChip>
              ))}
            </div>
          </div>
        </div>
      )}

      <p role="status" aria-live="polite" className="text-on-surface-variant mt-6 text-sm">
        {estado === "idle" && base.length > 0
          ? `${visibles.length} ${visibles.length === 1 ? "plantilla" : "plantillas"}${hayFiltros(filtros) ? " con estos filtros" : ""}`
          : estado === "loading"
            ? "Cargando plantillas"
            : ""}
      </p>

      <div className="mt-4">
        {estado === "loading" ? (
          <SkeletonGrid />
        ) : estado === "error" ? (
          <Mensaje
            alerta
            titulo="No pudimos cargar las plantillas"
            texto="Revisa tu conexión e inténtalo de nuevo."
          >
            <Button onClick={() => setEstado("idle")}>Reintentar</Button>
          </Mensaje>
        ) : base.length === 0 ? (
          <Mensaje
            titulo="Aún no hay plantillas"
            texto="Mientras tanto, puedes empezar desde cero en el editor."
          >
            <LinkEditor>Abrir editor</LinkEditor>
          </Mensaje>
        ) : visibles.length === 0 ? (
          <Mensaje
            titulo="Ninguna plantilla coincide"
            texto="Prueba con otra combinación de cuello y manga, o quita los filtros."
          >
            <Button variant="secondary" onClick={limpiar}>
              Limpiar filtros
            </Button>
          </Mensaje>
        ) : (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((p) => (
              <li key={p.slug}>
                <PlantillaCard
                  plantilla={p}
                  favorita={favoritas.has(p.slug)}
                  onToggleFavorita={toggleFavorita}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <section
        aria-labelledby="banner-titulo"
        className="bg-surface border-outline-variant mt-16 flex flex-col gap-5 rounded-xl border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div className="max-w-xl">
          <h2
            id="banner-titulo"
            className="text-on-surface text-xl font-extrabold tracking-[-0.02em] sm:text-2xl"
          >
            ¿No encuentras tu estilo?
          </h2>
          <p className="text-on-surface-variant mt-1 text-base">
            Empieza desde el conjunto clásico y cámbialo todo en el editor.
          </p>
        </div>
        <Link
          href="/editor?model=conjunto-clasico"
          className="bg-primary text-on-primary hover:bg-primary-strong inline-flex shrink-0 items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          Empezar con el conjunto clásico
        </Link>
      </section>
    </>
  );
}

function LinkEditor({ children }: { children: string }) {
  return (
    <Link
      href="/editor"
      className="bg-primary text-on-primary hover:bg-primary-strong inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
    >
      {children}
    </Link>
  );
}

function Mensaje({
  titulo,
  texto,
  alerta,
  children,
}: {
  titulo: string;
  texto: string;
  alerta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role={alerta ? "alert" : undefined}
      className="border-outline-variant flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center"
    >
      {alerta && <span className="bg-error mb-4 h-2 w-2 rounded-full" aria-hidden="true" />}
      <h2 className="text-on-surface text-lg font-semibold">{titulo}</h2>
      <p className="text-on-surface-variant mb-6 mt-1 max-w-sm text-sm">{texto}</p>
      {children}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <ul
      aria-busy="true"
      aria-label="Cargando plantillas"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li
          key={i}
          className="bg-surface border-outline-variant animate-pulse overflow-hidden rounded-xl border"
        >
          <div className="bg-surface-high aspect-[4/3] sm:aspect-[5/4]" />
          <div className="space-y-3 p-5">
            <div className="bg-surface-high h-5 w-2/3 rounded" />
            <div className="bg-surface-high h-4 w-full rounded" />
            <div className="bg-surface-high h-10 w-full rounded-lg" />
          </div>
        </li>
      ))}
    </ul>
  );
}
