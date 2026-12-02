"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AuthShell } from "@/components/cuenta/AuthShell";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function IniciarSesionPage() {
  const { toast } = useToast();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ correo?: string; password?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nuevos = {
      correo: correo ? undefined : "Ingresa tu correo electrónico",
      password: password ? undefined : "Ingresa tu contraseña",
    };
    setErrores(nuevos);
    if (nuevos.correo || nuevos.password) return;
    // TODO: conectar a auth real (T03)
    toast({ type: "success", message: "Sesión iniciada" });
  };

  const hayError = Boolean(errores.correo || errores.password);

  return (
    <AuthShell hud="CUENTA // ACCESO">
          <h1 className="text-on-surface mb-6 text-3xl font-black tracking-tight uppercase leading-[1.05]">
            Iniciar sesión
          </h1>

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
              id="login-correo"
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
              id="login-password"
              label="Contraseña"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errores.password}
              className="text-base"
            />
            <div className="flex items-center justify-between gap-4">
              <label className="text-on-surface-variant flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-primary h-4 w-4" />
                Recordarme
              </label>
              <Link href="/recuperar" className="text-primary hover:text-primary-strong font-medium underline-offset-4 hover:underline text-sm">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <Button variant="glow" size="lg" type="submit" className="w-full">
              Iniciar sesión
            </Button>
          </form>

          <p className="text-on-surface-variant mt-6 text-center text-sm">
            ¿Sin cuenta?{" "}
            <Link href="/registro" className="text-primary hover:text-primary-strong font-medium underline-offset-4 hover:underline">
              Crear cuenta
            </Link>
          </p>
    </AuthShell>
  );
}
