"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Panel } from "@/components/ui/Panel";
import Link from "next/link";
import { useState } from "react";

export default function RecuperarPage() {
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correo) {
      setError("Ingresa tu correo electrónico");
      return;
    }
    setError(undefined);
    // TODO: conectar a auth real (T03). No revela si el correo existe.
    setSent(true);
  };

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <Panel padded>
          <MonoLabel className="mb-2 block">Cuenta</MonoLabel>
          {sent ? (
            <div role="status">
              <h1 className="text-on-surface mb-2 text-2xl font-extrabold tracking-[-0.02em]">
                Revisa tu correo
              </h1>
              <p className="text-on-surface-variant mb-6 text-sm">
                Si la cuenta existe, recibirás un enlace para restablecer tu contraseña.
              </p>
              <Link
                href="/iniciar-sesion"
                className="bg-primary text-on-primary hover:bg-primary-strong inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
              >
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-on-surface mb-2 text-2xl font-extrabold tracking-[-0.02em]">
                Recuperar contraseña
              </h1>
              <p className="text-on-surface-variant mb-6 text-sm">
                Ingresa tu correo y te enviaremos un enlace para restablecerla.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  id="recuperar-correo"
                  label="Correo electrónico"
                  type="email"
                  autoComplete="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.cl"
                  error={error}
                  className="text-base"
                />
                <Button variant="primary" type="submit" className="w-full">
                  Enviar enlace
                </Button>
              </form>
              <p className="text-on-surface-variant mt-6 text-center text-sm">
                ¿Recuerdas tu contraseña?{" "}
                <Link href="/iniciar-sesion" className="text-primary hover:text-primary-strong font-medium underline-offset-4 hover:underline">
                  Iniciar sesión
                </Link>
              </p>
            </>
          )}
        </Panel>
      </div>
    </main>
  );
}
