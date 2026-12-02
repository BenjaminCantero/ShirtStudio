"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Panel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";
import { useState } from "react";

const H2 = "text-on-surface mb-4 text-lg font-bold tracking-[-0.01em]";

export default function CuentaPage() {
  const { toast } = useToast();
  const [nombre, setNombre] = useState("Ana García");
  const [correo, setCorreo] = useState("ana@createshirt.cl");
  const [errores, setErrores] = useState<{ nombre?: string; correo?: string }>({});

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const nuevos = {
      nombre: nombre.trim() ? undefined : "Ingresa tu nombre",
      correo: correo.trim() ? undefined : "Ingresa tu correo electrónico",
    };
    setErrores(nuevos);
    if (nuevos.nombre || nuevos.correo) return;
    // TODO: conectar a auth real (T03)
    toast({ type: "success", message: "Cambios guardados" });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <MonoLabel className="mb-2 block">Cuenta</MonoLabel>
      <h1 className="text-on-surface mb-2 text-3xl font-extrabold tracking-[-0.02em]">Mi cuenta</h1>
      <p className="text-on-surface-variant mb-8 text-base">
        Tus datos de perfil y acceso.{" "}
        <Link
          href="/mis-disenos"
          className="text-primary hover:text-primary-strong underline-offset-4 hover:underline"
        >
          Ir a Mis diseños
        </Link>
      </p>

      <div className="space-y-6">
        <Panel padded>
          <h2 className={H2}>Perfil</h2>
          <form onSubmit={guardar} noValidate>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                id="cuenta-nombre"
                label="Nombre"
                autoComplete="name"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Tu nombre"
                error={errores.nombre}
                className="text-base"
              />
              <Input
                id="cuenta-correo"
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.cl"
                error={errores.correo}
                className="text-base"
              />
            </div>
            <div className="mt-6">
              <Button variant="primary" type="submit">
                Guardar cambios
              </Button>
            </div>
          </form>
        </Panel>

        <Panel padded>
          <h2 className={H2}>Seguridad</h2>
          <Button
            variant="secondary"
            onClick={() => toast({ type: "info", message: "Funcionalidad en desarrollo" })}
          >
            Cambiar contraseña
          </Button>
        </Panel>

        <Panel padded>
          <h2 className={H2}>Sesión</h2>
          <Button
            variant="secondary"
            onClick={() => toast({ type: "info", message: "Sesión cerrada" })}
          >
            Cerrar sesión
          </Button>
        </Panel>

        <Panel padded className="border-error/40">
          <h2 className={H2}>Eliminar cuenta</h2>
          <p className="text-on-surface-variant mb-4 text-sm">
            Borra tu cuenta y tus diseños guardados. No se puede deshacer. Aún no está disponible.
          </p>
          <Button variant="danger" disabled>
            Eliminar cuenta
          </Button>
        </Panel>
      </div>
    </main>
  );
}
