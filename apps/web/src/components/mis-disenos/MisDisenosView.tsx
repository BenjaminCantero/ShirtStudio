"use client";

import Link from "next/link";
import { type FormEvent, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { useToast } from "@/components/ui/Toast";
import { DisenoCard } from "./DisenoCard";
import { DISENOS_EJEMPLO, type Diseno, type EstadoDiseno } from "./datos";

type Filtro = "todos" | EstadoDiseno;

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "borrador", label: "Borradores" },
  { id: "finalizado", label: "Finalizados" },
];

const BTN_PRIMARY =
  "bg-primary text-on-primary hover:bg-primary-strong inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors";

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
    setDisenos((prev) =>
      prev.map((d) => (d.id === aRenombrar.id ? { ...d, nombre, hace: 0 } : d)),
    );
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

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <MonoLabel className="mb-2 block">Tu biblioteca</MonoLabel>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-on-surface text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              Mis diseños
            </h1>
            <span className="bg-surface-high border-outline-variant text-on-surface-variant rounded-full border px-3 py-1 font-mono text-xs">
              {n} {n === 1 ? "diseño guardado" : "diseños guardados"}
            </span>
          </div>
          <p className="text-on-surface-variant mt-2 max-w-xl text-base">
            Tus conjuntos de fútbol guardados. Ábrelos en el editor, duplícalos o expórtalos.
          </p>
        </div>
        <Link href="/catalogo" className={`${BTN_PRIMARY} shrink-0 self-start sm:self-auto`}>
          Nuevo diseño
        </Link>
      </header>

      <div className="border-outline-variant mt-8 flex flex-col gap-4 border-y py-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {FILTROS.map((f) => {
            const activo = filtro === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={activo}
                onClick={() => setFiltro(f.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  activo
                    ? "bg-surface-highest border-outline-strong text-on-surface"
                    : "border-outline-variant text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                }`}
              >
                {f.label}
                <span className={`font-mono text-xs ${activo ? "text-primary" : ""}`}>
                  {conteo(f.id)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="md:w-72">
          <label htmlFor={buscarId} className="sr-only">
            Buscar por nombre
          </label>
          <input
            id={buscarId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre"
            className="bg-surface-high text-on-surface placeholder:text-on-surface-variant border-outline-strong focus:border-primary w-full rounded-lg border px-3 py-2 text-base"
          />
        </div>
      </div>

      <p className="sr-only" role="status">
        {visibles.length} {visibles.length === 1 ? "resultado" : "resultados"}
      </p>

      {n === 0 ? (
        <div className="border-outline-variant mt-8 flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <h2 className="text-on-surface text-xl font-bold">Aún no tienes diseños</h2>
          <p className="text-on-surface-variant mt-2 max-w-sm text-sm">
            Elige una plantilla base y personaliza colores, dorsal y escudo en el editor.
          </p>
          <Link href="/catalogo" className={`${BTN_PRIMARY} mt-6`}>
            Elegir plantilla
          </Link>
        </div>
      ) : visibles.length === 0 ? (
        <div className="border-outline-variant mt-8 flex flex-col items-center rounded-xl border border-dashed px-6 py-16 text-center">
          <h2 className="text-on-surface text-xl font-bold">Sin resultados</h2>
          <p className="text-on-surface-variant mt-2 max-w-sm text-sm">
            Ningún diseño coincide con tu búsqueda o filtro.
          </p>
          <Button variant="secondary" className="mt-6" onClick={limpiar}>
            Limpiar filtros
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibles.map((d) => (
            <li key={d.id}>
              <DisenoCard
                diseno={d}
                onDuplicar={duplicar}
                onRenombrar={abrirRenombrar}
                onEliminar={setAEliminar}
                onExportar={() =>
                  toast({ type: "info", message: "La exportación estará disponible pronto" })
                }
              />
            </li>
          ))}
          <li>
            <Link
              href="/catalogo"
              className="border-outline-variant text-on-surface-variant hover:border-outline-strong hover:text-on-surface flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center transition-colors"
            >
              <span
                aria-hidden="true"
                className="bg-surface-high text-primary flex h-12 w-12 items-center justify-center rounded-full text-2xl"
              >
                +
              </span>
              <span className="text-on-surface text-base font-bold">Crear nuevo diseño</span>
              <span className="max-w-[16rem] text-sm">
                Empieza desde una plantilla de camiseta, short o conjunto.
              </span>
            </Link>
          </li>
        </ul>
      )}

      <Modal open={aRenombrar !== null} onClose={() => setARenombrar(null)} title="Renombrar diseño">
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
  );
}
