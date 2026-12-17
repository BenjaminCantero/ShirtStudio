"use client";

import { useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";
import { CUELLO_LABEL, MANGA_LABEL, TIPO_LABEL, type Plantilla } from "@/lib/plantillas";
import { FiltroChip } from "./FiltroChip";
import { FiltroSelect } from "./FiltroSelect";
import { PlantillaCard } from "./PlantillaCard";
import { VistaRapida } from "./VistaRapida";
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

const GRID = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3";
const CONTENEDOR = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export function CatalogoView({ plantillas, estadoInicial, filtrosIniciales }: CatalogoViewProps) {
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  const [filtros, setFiltros] = useState<Filtros>(filtrosIniciales);
  const [favoritas, setFavoritas] = useState<ReadonlySet<string>>(new Set());
  const [rapida, setRapida] = useState<string | null>(null);

  const cambiar = (parcial: Partial<Filtros>) => {
    const siguiente = { ...filtros, ...parcial };
    setFiltros(siguiente);
    sincronizarUrl(siguiente);
  };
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
  const plantillaRapida = plantillas.find((p) => p.slug === rapida) ?? null;

  const stats = [
    { k: "Plantillas", v: plantillas.length, c: "text-on-surface" },
    { k: "Tipos", v: TIPOS.length, c: "text-primary" },
    { k: "Cuellos", v: CUELLOS.length, c: "text-tertiary" },
  ];

  return (
    <>
      <section
        aria-labelledby="catalogo-titulo"
        className="relative overflow-hidden px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-14 lg:pt-16"
      >
        <div className="bg-dots absolute inset-0" aria-hidden="true" />
        <div className="bg-grain absolute inset-0" aria-hidden="true" />
        <Orb tone="primary" className="left-[5%] top-0 h-[320px] w-[640px] -translate-y-1/3" />
        <Orb tone="tertiary" className="-right-[10%] bottom-0 h-[260px] w-[380px]" />

        <div className="relative mx-auto grid max-w-7xl items-end gap-8 lg:grid-cols-[1fr_auto] lg:gap-12">
          <div className="max-w-2xl">
            <div className="bg-surface-high border-outline-variant animate-rise inline-flex items-center gap-2.5 rounded-full border px-3 py-1.5 shadow-inner">
              <span className="bg-tertiary h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
              <MonoLabel className="tracking-widest">
                PLANTILLAS_DB // FÚTBOL // {String(plantillas.length).padStart(2, "0")}
              </MonoLabel>
            </div>
            <h1
              id="catalogo-titulo"
              className="animate-rise mt-6 text-4xl font-black uppercase leading-[1.05] tracking-tight [animation-delay:120ms] sm:text-6xl"
            >
              Elige tu
              <span className="text-gradient block drop-shadow-[0_0_35px_rgba(167,139,250,0.4)]">
                plantilla base
              </span>
            </h1>
            <p className="text-on-surface-variant animate-rise mt-5 max-w-lg text-base leading-relaxed [animation-delay:240ms] sm:text-lg">
              Conjunto, camiseta o short. Abre una en el editor y cambia colores, patrón, dorsal y
              escudo.
            </p>
          </div>

          <dl className="bg-surface/80 border-outline-variant animate-rise grid grid-cols-3 gap-px overflow-hidden rounded-2xl border backdrop-blur-md [animation-delay:300ms] lg:w-[360px]">
            {stats.map((s) => (
              <div key={s.k} className="bg-surface px-4 py-4 sm:px-5 sm:py-5">
                <dt>
                  <MonoLabel className="tracking-wider">{s.k}</MonoLabel>
                </dt>
                <dd className={`mt-1 text-3xl font-black tracking-tight sm:text-4xl ${s.c}`}>
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className={`${CONTENEDOR} pb-16`}>
        {mostrarFiltros && (
          <div className="bg-surface border-outline-variant -mt-2 flex flex-col gap-5 rounded-2xl border p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
            <div role="group" aria-label="Tipo de prenda" className="flex flex-wrap gap-2">
              <FiltroChip activo={filtros.tipo === null} onClick={() => cambiar({ tipo: null })}>
                Todos
              </FiltroChip>
              {TIPOS.map((t) => (
                <FiltroChip
                  key={t}
                  activo={filtros.tipo === t}
                  onClick={() => cambiar({ tipo: filtros.tipo === t ? null : t })}
                >
                  {TIPO_LABEL[t]}
                </FiltroChip>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <FiltroSelect
                id="filtro-cuello"
                label="Cuello"
                value={filtros.cuello ?? ""}
                onChange={(v) => cambiar({ cuello: CUELLOS.find((c) => c === v) ?? null })}
              >
                <option value="">Todos</option>
                {CUELLOS.map((c) => (
                  <option key={c} value={c}>
                    {CUELLO_LABEL[c].replace("Cuello ", "")}
                  </option>
                ))}
              </FiltroSelect>
              <FiltroSelect
                id="filtro-manga"
                label="Manga"
                value={filtros.manga ?? ""}
                onChange={(v) => cambiar({ manga: MANGAS.find((m) => m === v) ?? null })}
              >
                <option value="">Todas</option>
                {MANGAS.map((m) => (
                  <option key={m} value={m}>
                    {MANGA_LABEL[m].replace("Manga ", "")}
                  </option>
                ))}
              </FiltroSelect>
              <Button
                variant="ghost"
                onClick={limpiar}
                disabled={!hayFiltros(filtros)}
                className="min-h-10"
              >
                Reset
              </Button>
            </div>
          </div>
        )}

        <p
          role="status"
          aria-live="polite"
          className="text-tertiary mt-6 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em]"
        >
          {estado === "idle" && base.length > 0 ? (
            <>
              <span className="bg-tertiary h-1.5 w-1.5 rounded-full" aria-hidden="true" />
              {visibles.length} {visibles.length === 1 ? "plantilla activa" : "plantillas activas"}
            </>
          ) : estado === "loading" ? (
            "Cargando plantillas"
          ) : null}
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
              <Button variant="glow" onClick={() => setEstado("idle")}>
                Reintentar
              </Button>
            </Mensaje>
          ) : base.length === 0 ? (
            <Mensaje
              titulo="Aún no hay plantillas"
              texto="Mientras tanto, puedes empezar desde cero en el editor."
            >
              <LinkButton href="/editor" variant="glow">
                Abrir editor
              </LinkButton>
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
            <ul className={GRID}>
              {visibles.map((p, i) => (
                <Reveal as="li" key={p.slug} delay={(i % 3) * 90}>
                  <PlantillaCard
                    plantilla={p}
                    favorita={favoritas.has(p.slug)}
                    onToggleFavorita={toggleFavorita}
                    onVistaRapida={setRapida}
                  />
                </Reveal>
              ))}
            </ul>
          )}
        </div>

        <Reveal as="section" className="mt-16">
          <div
            aria-labelledby="banner-titulo"
            role="region"
            className="bg-surface border-outline-variant relative flex flex-col gap-6 overflow-hidden rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10"
          >
            <div className="bg-dots-primary absolute inset-0" aria-hidden="true" />
            <Orb tone="primary" className="-left-20 -top-24 h-72 w-72" />
            <Orb tone="tertiary" className="-bottom-24 right-0 h-64 w-64" />
            <div className="relative max-w-xl">
              <h2
                id="banner-titulo"
                className="text-on-surface text-2xl font-black uppercase leading-[1.05] tracking-tight sm:text-4xl"
              >
                ¿No encuentras tu estilo?
              </h2>
              <p className="text-on-surface-variant mt-3 text-base">
                Empieza desde el conjunto clásico y cámbialo todo en el editor.
              </p>
            </div>
            <LinkButton
              href="/editor?model=conjunto-clasico"
              variant="glow"
              size="lg"
              className="relative shrink-0"
            >
              Empezar con el conjunto clásico
            </LinkButton>
          </div>
        </Reveal>
      </div>

      <VistaRapida plantilla={plantillaRapida} onClose={() => setRapida(null)} />
    </>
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
      className="border-outline-variant bg-surface/50 flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center"
    >
      {alerta && <span className="bg-error mb-4 h-2 w-2 rounded-full" aria-hidden="true" />}
      <h2 className="text-on-surface text-xl font-black uppercase tracking-tight">{titulo}</h2>
      <p className="text-on-surface-variant mb-6 mt-2 max-w-sm text-sm">{texto}</p>
      {children}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <ul aria-busy="true" aria-label="Cargando plantillas" className={GRID}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li
          key={i}
          className="bg-surface border-outline-variant animate-pulse overflow-hidden rounded-2xl border"
        >
          <div className="bg-surface-high aspect-[4/5]" />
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
