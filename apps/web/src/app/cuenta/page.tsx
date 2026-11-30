"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { useState } from "react";

export default function CuentaPage() {
  const { toast } = useToast();
  const [nombre, setNombre] = useState("Ana García");
  const [correo, setCorreo] = useState("ana@createshirt.cl");

  return (
    <main className="min-h-screen px-4 pb-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="mb-6 text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
          Mi cuenta
        </h1>

        <Panel padded className="mb-8">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Perfil
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tu nombre"
            />
            <Input
              label="Correo electrónico"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.cl"
            />
          </div>
          <div className="mt-6">
            <Button
              variant="primary"
              onClick={() => toast({ type: "success", message: "Cambios guardados" })}
            >
              Guardar cambios
            </Button>
          </div>
        </Panel>

        <Panel padded className="mb-8">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Seguridad
          </h2>
          <Button
            variant="ghost"
            className="w-full text-left"
            onClick={() => toast({ type: "info", message: "Funcionalidad en desarrollo" })}
          >
            Cambiar contraseña
          </Button>
        </Panel>

        <Panel padded className="mb-8">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Sesión
          </h2>
          <Button
            variant="ghost"
            className="w-full text-left text-neutral-600 dark:text-neutral-300"
            onClick={() => toast({ type: "info", message: "Sesión cerrada" })}
          >
            Cerrar sesión
          </Button>
        </Panel>

        <Panel padded>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Zona peligrosa
          </h2>
          <p className="mb-4 text-xs text-neutral-500 dark:text-neutral-400">
            Estas acciones son irreversibles. (Q-8: conectar a backend real antes de habilitar.)
          </p>
          <Button
            variant="danger"
            className="w-full text-left"
            disabled
            onClick={() =>
              toast({ type: "error", message: "Eliminar cuenta no disponible en MVP" })
            }
          >
            Eliminar cuenta
          </Button>
        </Panel>
      </div>
    </main>
  );
}
