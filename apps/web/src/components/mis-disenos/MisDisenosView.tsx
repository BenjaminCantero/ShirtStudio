"use client";

import { type FormEvent, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { LinkButton } from "@/components/ui/LinkButton";
import { Orb } from "@/components/ui/Orb";
import { Reveal } from "@/components/motion/Reveal";
import { useToast } from "@/components/ui/Toast";
import { DisenoCard } from "./DisenoCard";
import { DISENOS_EJEMPLO, type Diseno, type EstadoDiseno } from "./datos";

type Filtro = "todos" | EstadoDiseno;

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "borrador", label: "Borradores" },
  { id: "finalizado", label: "Finalizados" },
];

export function MisDisenosView() {
  const { toast } = useToast();
  const buscarId = useId();
  const [disenos, setDisenos] = useState<Diseno[]>(DISENOS_EJEMPLO);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [query, setQuery] = useState("");
  const [aRenombrar, setARenombrar] = useState<Diseno | null>(null);
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [aEliminar, setAEliminar] = useState<Diseno | null>(null);

  const conteo = (f: Filtro) =>
    f === "todos" ? disenos.length : disenos.filter((d) => d.estado === f).length;

  const visibles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return disenos.filter(
      (d) => (filtro === "todos" || d.estado === filtro) && d.nombre.toLowerCase().includes(q),
    );
  }, [disenos, filtro, query]);

  const duplicar = (d: Diseno) => {
    const copia: Diseno = {
      ...d,
      id: `${d.id}-c${Date.now()}`,
      nombre: `${d.nombre} (copia)`,
      estado: "borrador",
      hace: 0,
    };
    setDisenos((prev) => [copia, ...prev]);
    toast({ type: "success", message: "Diseño duplicado" });
  };

  const abrirRenombrar = (d: Diseno) => {
    setNombreNuevo(d.nombre);
    setARenombrar(d);
  };

  const guardarNombre = (e: FormEvent) => {
    e.preventDefault();
    const nombre = nombreNuevo.trim();
    if (!aRenombrar || !nombre) return;
    setDisenos((prev) => prev.map((d) => (d.id === aRenombrar.id ? { ...d, nombre, hace: 0 } : d)));
    setARenombrar(null);
    toast({ type: "success", message: "Diseño renombrado" });
  };

  const eliminar = () => {
    if (!aEliminar) return;
    setDisenos((prev) => prev.filter((d) => d.id !== aEliminar.id));
    setAEliminar(null);
    toast({ type: "success", message: "Diseño eliminado" });
  };

  const limpiar = () => {
    setQuery("");
    setFiltro("todos");
  };

  const n = disenos.length;
  const borradores = conteo("borrador");
  const finalizados = conteo("finalizado");

  return (
    <div className="relative overflow-x-clip">
      <Orb tone="primary" className="-top-40 left-1/4 h-96 w-[34rem]" />
      <Orb tone="tertiary" className="-right-32 top-20 h-72 w-72" />
      <main className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="bg-surface-high border-outline-variant mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1">
              <span className="bg-tertiary h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
              <span className="text-tertiary font-mono text-[11px] uppercase tracking-wider">
                Biblioteca local // {n} {n === 1 ? "diseño" : "diseños"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="text-on-surface text-4xl font-black uppercase leading-[1.05] tracking-tight sm:text-5xl">
                Mis diseños
              </h1>
              <span className="bg-primary/15 border-primary/40 text-primary-fixed rounded-full border px-3 py-1 font-mono text-sm font-semibold">
                {n}
              </span>
            </div>
            <p className="text-on-surface-variant mt-3 text-base">
              Tus conjuntos de fútbol guardados. Ábrelos en el editor, duplícalos o expórtalos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-surface border-outline-variant flex gap-5 rounded-xl border px-4 py-3 font-mono text-xs">
              <span className="text-on-surface flex items-center gap-2">
                <span className="bg-primary h-2 w-2 rounded-full" aria-hidden="true" />
                {borradores} {borradores === 1 ? "borrador" : "borradores"}
              </span>
              <span className="text-on-surface flex items-center gap-2">
                <span className="bg-tertiary h-2 w-2 rounded-full" aria-hidden="true" />
                {finalizados} {finalizados === 1 ? "finalizado" : "finalizados"}
              </span>
            </div>
            <LinkButton href="/catalogo" variant="glow" size="lg">
              + Nuevo diseño
            </LinkButton>
          </div>
        </header>

        <div className="border-outline-variant mt-10 flex flex-col gap-4 border-y py-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1">
            {FILTROS.map((f) => {
              const activo = filtro === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setFiltro(f.id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${
                    activo
                      ? "border-primary text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface border-transparent"
                  }`}
                >
                  {f.label}
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      activo ? "bg-primary/15 text-primary-fixed" : "bg-surface-high"
                    }`}
                  >
                    {conteo(f.id)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <label htmlFor={buscarId} className="sr-only">
                Buscar por nombre
              </label>
              <svg
                viewBox="0 0 24 24"
                className="text-on-surface-variant pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                id={buscarId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre"
                className="bg-surface-high text-on-surface placeholder:text-on-surface-variant border-outline-strong focus:border-primary w-full rounded-lg border py-2 pl-9 pr-3 text-base"
              />
            </div>
            <Button
              variant="secondary"
              onClick={() =>
                toast({ type: "info", message: "Exportar todo estará disponible pronto" })
              }
            >
              Exportar todo
              <span className="text-on-surface-variant font-mono text-[11px]">Próximamente</span>
            </Button>
          </div>
        </div>

        <p className="sr-only" role="status">
          {visibles.length} {visibles.length === 1 ? "resultado" : "resultados"}
        </p>

        {n === 0 ? (
          <div className="border-outline-variant relative mt-8 flex flex-col items-center overflow-hidden rounded-2xl border border-dashed px-6 py-16 text-center">
            <div className="bg-dots absolute inset-0" aria-hidden="true" />
            <h2 className="text-on-surface relative text-2xl font-black uppercase tracking-tight">
              Aún no tienes diseños
            </h2>
            <p className="text-on-surface-variant relative mt-2 max-w-sm text-sm">
              Elige una plantilla base y personaliza colores, dorsal y escudo en el editor.
            </p>
            <LinkButton href="/catalogo" variant="glow" size="lg" className="relative mt-6">
              Elegir plantilla
            </LinkButton>
          </div>
        ) : visibles.length === 0 ? (
          <div className="border-outline-variant mt-8 flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center">
            <h2 className="text-on-surface text-xl font-bold">Sin resultados</h2>
            <p className="text-on-surface-variant mt-2 max-w-sm text-sm">
              Ningún diseño coincide con tu búsqueda o filtro.
            </p>
            <Button variant="secondary" className="mt-6" onClick={limpiar}>
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((d, i) => (
              <Reveal as="li" key={d.id} delay={(i % 3) * 90}>
                <DisenoCard
                  diseno={d}
                  onDuplicar={duplicar}
                  onRenombrar={abrirRenombrar}
                  onEliminar={setAEliminar}
                  onExportar={() =>
                    toast({ type: "info", message: "La exportación estará disponible pronto" })
                  }
                />
              </Reveal>
            ))}
            <Reveal as="li" delay={(visibles.length % 3) * 90}>
              <LinkButton
                href="/catalogo"
                variant="ghost"
                className="border-outline-variant text-on-surface-variant hover:border-primary/50 hover:text-on-surface group relative !flex h-full min-h-72 w-full flex-col gap-3 overflow-hidden !rounded-2xl border border-dashed p-6 text-center font-normal"
              >
                <span className="bg-dots absolute inset-0 opacity-60" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="bg-primary/15 text-primary relative flex h-14 w-14 animate-pulse items-center justify-center rounded-full text-3xl transition-transform group-hover:scale-110"
                >
                  +
                </span>
                <span className="text-on-surface relative text-lg font-black uppercase tracking-tight">
                  Crear nuevo diseño
                </span>
                <span className="relative max-w-[16rem] text-sm">
                  Empieza desde una plantilla de camiseta, short o conjunto.
                </span>
              </LinkButton>
            </Reveal>
          </ul>
        )}

        {n > 0 && (
          <Reveal className="mt-12">
            <div className="bg-surface border-outline-variant gradient-border relative flex flex-col gap-6 overflow-hidden rounded-2xl border p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
              <div className="bg-dots absolute inset-0 opacity-50" aria-hidden="true" />
              <div className="relative max-w-xl">
                <h2 className="text-on-surface text-xl font-black uppercase tracking-tight sm:text-2xl">
                  ¿Necesitas la equipación visitante?
                </h2>
                <p className="text-on-surface-variant mt-2 text-sm">
                  Duplica un diseño para crear la equipación visitante o alternativa y cambia solo
                  los colores.
                </p>
              </div>
              <Button
                variant="glow"
                size="lg"
                className="relative shrink-0"
                onClick={() => disenos[0] && duplicar(disenos[0])}
              >
                Duplicar el último diseño
              </Button>
            </div>
          </Reveal>
        )}

        <Modal
          open={aRenombrar !== null}
          onClose={() => setARenombrar(null)}
          title="Renombrar diseño"
        >
          <form onSubmit={guardarNombre} className="space-y-4" noValidate>
            <Input
              id="renombrar-nombre"
              label="Nombre del diseño"
              value={nombreNuevo}
              onChange={(e) => setNombreNuevo(e.target.value)}
              error={nombreNuevo.trim() ? undefined : "Escribe un nombre"}
              maxLength={60}
              autoFocus
              className="text-base"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setARenombrar(null)}>
                Cancelar
              </Button>
              <Button variant="primary" type="submit" disabled={!nombreNuevo.trim()}>
                Guardar nombre
              </Button>
            </div>
          </form>
        </Modal>

        <Modal open={aEliminar !== null} onClose={() => setAEliminar(null)} title="Eliminar diseño">
          <p className="text-on-surface-variant text-sm">
            Vas a eliminar <strong className="text-on-surface">{aEliminar?.nombre}</strong>. Esta
            acción no se puede deshacer.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAEliminar(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={eliminar}>
              Eliminar diseño
            </Button>
          </div>
        </Modal>
      </main>
    </div>
  );
}
