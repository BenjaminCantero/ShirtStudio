"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function IniciarSesionPage() {
  const { toast } = useToast();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!correo || !password) {
      setError("Completa todos los campos");
      return;
    }
    // TODO: conectar a auth real (T03)
    toast({ type: "success", message: "Sesión iniciada" });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 pb-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Link
            href="/catalogo"
            className="text-accent-600 dark:text-accent-400 text-sm hover:underline"
          >
            ← Volver al catálogo
          </Link>
        </div>

        <Panel padded>
          <h1 className="mb-6 text-center text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
            Iniciar sesión
          </h1>

          {error && (
            <div
              className="mb-4 rounded-lg border border-neutral-900 bg-neutral-50 p-3 text-sm text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-50"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Correo electrónico"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.cl"
              required
            />
            <Input
              label="Contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-300">
                <input type="checkbox" className="accent-accent-600" />
                Recordarme
              </label>
              <Link
                href="/recuperar"
                className="text-accent-600 dark:text-accent-400 text-xs hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <Button variant="primary" type="submit" className="w-full">
              Iniciar sesión
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            ¿Sin cuenta?{" "}
            <Link
              href="/registro"
              className="text-accent-600 dark:text-accent-400 font-medium hover:underline"
            >
              Regístrate
            </Link>
          </p>
        </Panel>
      </div>
    </main>
  );
}
