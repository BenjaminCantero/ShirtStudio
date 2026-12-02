"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AuthShell } from "@/components/cuenta/AuthShell";
import { LinkButton } from "@/components/ui/LinkButton";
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
    <AuthShell hud="CUENTA // RECUPERAR">
          {sent ? (
            <div role="status">
              <h1 className="text-on-surface mb-2 text-3xl font-black tracking-tight uppercase leading-[1.05]">
                Revisa tu correo
              </h1>
              <p className="text-on-surface-variant mb-6 text-sm">
                Si la cuenta existe, recibirás un enlace para restablecer tu contraseña.
              </p>
              <LinkButton href="/iniciar-sesion" variant="glow" size="lg" className="w-full">
                Volver a iniciar sesión
              </LinkButton>
            </div>
          ) : (
            <>
              <h1 className="text-on-surface mb-2 text-3xl font-black tracking-tight uppercase leading-[1.05]">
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
                <Button variant="glow" size="lg" type="submit" className="w-full">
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
    </AuthShell>
  );
}
