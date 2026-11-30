"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

export default function RecuperarPage() {
  const { toast } = useToast();
  const [correo, setCorreo] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correo) {
      toast({ type: "error", message: "Ingresa tu correo electrónico" });
      return;
    }
    // TODO: conectar a auth real (T03). No revela si el correo existe.
    setSent(true);
  };

  if (sent) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 pb-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <Panel padded>
            <div className="text-center">
              <span className="mb-4 text-4xl">✉️</span>
              <h2 className="mb-2 text-xl font-semibold text-neutral-900 dark:text-neutral-50">
                Revisa tu correo
              </h2>
              <p className="mb-6 text-sm text-neutral-500 dark:text-neutral-400">
                Si la cuenta existe, recibirás un enlace para restablecer tu contraseña.
              </p>
              <Link
                href="/iniciar-sesion"
                className="text-accent-600 bg-accent-50 hover:bg-accent-600 inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors hover:text-white"
              >
                Volver a iniciar sesión
              </Link>
            </div>
          </Panel>
        </div>
      </main>
    );
  }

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
            Recuperar contraseña
          </h1>
          <p className="mb-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
            Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Correo electrónico"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.cl"
              required
            />
            <Button variant="primary" type="submit" className="w-full">
              Enviar enlace
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            ¿Recuerdas tu contraseña?{" "}
            <Link
              href="/iniciar-sesion"
              className="text-accent-600 dark:text-accent-400 font-medium hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </Panel>
      </div>
    </main>
  );
}
