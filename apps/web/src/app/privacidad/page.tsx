import type { Metadata } from "next";
import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Atmosfera, ChipHud } from "@/components/cuenta/Atmosfera";

export const metadata: Metadata = { title: "Política de privacidad | CreateShirt" };

const SECCIONES = [
  {
    titulo: "Qué datos usamos",
    texto:
      "Tu nombre y correo para crear la cuenta, y los diseños que guardas (colores, dorsal, escudos y sponsors). No pedimos datos de pago ni de envío porque no vendemos productos.",
  },
  {
    titulo: "Para qué los usamos",
    texto:
      "Para que puedas iniciar sesión, guardar tus diseños y retomarlos después. No usamos tus datos para otros fines sin avisarte.",
  },
  {
    titulo: "Imágenes que subes",
    texto:
      "Los escudos y logos que cargues se usan solo dentro de tus diseños. Sube únicamente material del que tengas derecho a usar.",
  },
  {
    titulo: "Tus derechos",
    texto:
      "Puedes pedir acceso, corrección o eliminación de tus datos y de tu cuenta. Los detalles y plazos se definirán en la versión final.",
  },
];

export default function PrivacidadPage() {
  return (
    <Atmosfera>
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <ChipHud tone="primary">Legal // documento</ChipHud>
        <h1 className="text-on-surface mt-5 text-4xl font-black uppercase leading-[1.05] tracking-tight sm:text-5xl">
          Política de privacidad
        </h1>
        <div className="mt-4">
          <Chip tone="primary">Borrador pendiente de revisión legal</Chip>
        </div>
        <p className="text-on-surface-variant mt-4 text-base">
          CreateShirt es una herramienta para diseñar camisetas y shorts de fútbol. No vendemos,
          fabricamos ni enviamos productos.
        </p>

        <div className="mt-8 space-y-8">
          {SECCIONES.map((s) => (
            <section
              key={s.titulo}
              className="border-outline-variant bg-surface/60 border-l-primary rounded-xl border border-l-2 p-5"
            >
              <h2 className="text-on-surface mb-2 text-lg font-black uppercase tracking-tight">
                {s.titulo}
              </h2>
              <p className="text-on-surface-variant max-w-prose text-base leading-relaxed">
                {s.texto}
              </p>
            </section>
          ))}
        </div>

        <p className="text-on-surface-variant border-outline-variant mt-10 border-t pt-6 text-sm">
          Texto provisional. Para consultas, escríbenos desde tu{" "}
          <Link
            href="/cuenta"
            className="text-primary hover:text-primary-strong underline-offset-4 hover:underline"
          >
            cuenta
          </Link>
          .
        </p>
      </main>
    </Atmosfera>
  );
}
