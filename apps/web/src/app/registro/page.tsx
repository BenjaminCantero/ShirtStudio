"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Panel } from "@/components/ui/Panel";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function RegistroPage() {
  const { toast } = useToast();
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ nombre?: string; correo?: string; password?: string }>(
    {},
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nuevos = {
      nombre: nombre.trim() ? undefined : "Ingresa tu nombre",
      correo: correo ? undefined : "Ingresa tu correo electrónico",
      password: password ? undefined : "Crea una contraseña",
    };
    setErrores(nuevos);
    if (nuevos.nombre || nuevos.correo || nuevos.password) return;
    // TODO: conectar a auth real (T03)
    toast({ type: "success", message: "Cuenta creada" });
  };

  const hayError = Boolean(errores.nombre || errores.correo || errores.password);

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <Panel padded>
          <MonoLabel className="mb-2 block">Cuenta</MonoLabel>
          <h1 className="text-on-surface mb-2 text-2xl font-extrabold tracking-[-0.02em]">
            Crear cuenta
          </h1>
          <p className="text-on-surface-variant mb-6 text-sm">
            Guarda tus diseños y retómalos desde cualquier dispositivo.
          </p>

          {hayError && (
            <p
              className="border-error/50 bg-error/10 text-error-fg mb-4 flex gap-2 rounded-lg border p-3 text-sm"
              role="alert"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="currentColor"><path fillRule="evenodd" d="M10 1.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM10 6a.9.9 0 01.9.9v4a.9.9 0 11-1.8 0v-4A.9.9 0 0110 6zm0 7.2a1.1 1.1 0 100 2.2 1.1 1.1 0 000-2.2z" clipRule="evenodd" /></svg>
              Revisa los campos marcados para continuar.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="registro-nombre"
              label="Nombre completo"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ana García"
              error={errores.nombre}
              className="text-base"
            />
            <Input
              id="registro-correo"
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.cl"
              error={errores.correo}
              className="text-base"
            />
            <Input
              id="registro-password"
              label="Contraseña"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errores.password}
              className="text-base"
            />
            <Button variant="primary" type="submit" className="w-full">
              Crear cuenta
            </Button>
          </form>

          <p className="text-on-surface-variant mt-6 text-center text-sm">
            ¿Ya tienes cuenta?{" "}
            <Link href="/iniciar-sesion" className="text-primary hover:text-primary-strong font-medium underline-offset-4 hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </Panel>
      </div>
    </main>
  );
}
