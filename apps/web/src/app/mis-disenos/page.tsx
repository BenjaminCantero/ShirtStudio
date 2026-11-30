"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

interface Diseno {
  id: string;
  nombre: string;
  modelo: string;
  miniatura: string;
  fecha: string;
}

const DISENOS_EJEMPLO: Diseno[] = [
  {
    id: "d1",
    nombre: "Camiseta Titular 2025",
    modelo: "Clásica cuello redondo",
    miniatura: "/img/camisetas/clasica-cuello-redondo.png",
    fecha: "14 nov 2026",
  },
  {
    id: "d2",
    nombre: "Equipo Visitante",
    modelo: "Oversize cuello redondo",
    miniatura: "/img/camisetas/oversize-cuello-redondo.png",
    fecha: "02 nov 2026",
  },
];

export default function MisDisenosPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [disenos, setDisenos] = useState<Diseno[]>(DISENOS_EJEMPLO);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const goToCatalogo = () => router.push("/catalogo");

  const handleDelete = (id: string) => {
    setDisenos((prev) => prev.filter((d) => d.id !== id));
    setDeleteConfirm(null);
    toast({ type: "success", message: "Diseño eliminado" });
  };

  const handleRename = (id: string) => {
    const d = disenos.find((x) => x.id === id);
    if (d) {
      setRenameValue(d.nombre);
      setRenameOpen(id);
    }
  };

  return (
    <main className="min-h-screen px-4 pb-12 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
            Mis diseños
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
            Todas tus personalizaciones guardadas
          </p>
        </div>
        <Button variant="primary" onClick={goToCatalogo}>
          + Nuevo diseño
        </Button>
      </div>

      {disenos.length === 0 ? (
        <Panel padded>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="mb-4 text-4xl">👕</span>
            <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-50">
              Aún no tienes diseños
            </h2>
            <p className="mb-6 max-w-xs text-center text-sm text-neutral-500 dark:text-neutral-400">
              Crea tu primera camiseta personalizada en el editor 3D.
            </p>
            <Button variant="primary" onClick={goToCatalogo}>
              Elegir un modelo
            </Button>
          </div>
        </Panel>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {disenos.map((d) => (
            <li key={d.id} className="group relative">
              <Panel padded className="transition-shadow hover:shadow-lg">
                <div className="mb-4 flex items-center justify-between">
                  <img
                    src={d.miniatura}
                    alt={d.nombre}
                    className="h-16 w-16 rounded-lg bg-neutral-50 object-contain dark:bg-neutral-800"
                  />
                  {deleteConfirm === d.id ? (
                    <div className="flex items-center gap-2">
                      <Button variant="danger" size="sm" onClick={() => handleDelete(d.id)}>
                        Eliminar
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(d.id)}
                      className="p-1 text-neutral-400 opacity-0 hover:text-neutral-600 group-hover:opacity-100 dark:hover:text-neutral-300"
                      aria-label="Eliminar diseño"
                    >
                      ×
                    </button>
                  )}
                </div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
                  {d.nombre}
                </h3>
                <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">
                  {d.modelo} · {d.fecha}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => {}}>
                    Abrir
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleRename(d.id)}>
                    Renombrar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(d.id)}>
                    Duplicar
                  </Button>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}

      {renameOpen && (
        <Panel padded className="fixed left-1/2 top-4 z-50 w-full max-w-md -translate-x-1/2">
          <h3 className="mb-3 text-base font-semibold text-neutral-900 dark:text-neutral-50">
            Renombrar diseño
          </h3>
          <Input
            label="Nuevo nombre"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setDisenos((prev) =>
                  prev.map((d) => (d.id === renameOpen ? { ...d, nombre: renameValue } : d)),
                );
                setRenameOpen(null);
              }
            }}
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRenameOpen(null)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setDisenos((prev) =>
                  prev.map((d) => (d.id === renameOpen ? { ...d, nombre: renameValue } : d)),
                );
                setRenameOpen(null);
                toast({ type: "success", message: "Diseño renombrado" });
              }}
            >
              Guardar
            </Button>
          </div>
        </Panel>
      )}
    </main>
  );
}
