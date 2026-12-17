import type { Metadata } from "next";
import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Atmosfera, ChipHud } from "@/components/cuenta/Atmosfera";

export const metadata: Metadata = { title: "Términos de uso | CreateShirt" };

const SECCIONES = [
  {
    titulo: "Qué es CreateShirt",
    texto:
      "Una herramienta en línea para diseñar equipaciones de fútbol y exportar tus diseños. El servicio no incluye compra, fabricación ni envío de prendas.",
  },
  {
    titulo: "Tu cuenta",
    texto:
      "Eres responsable de mantener segura tu contraseña y de la actividad de tu cuenta. Puedes eliminarla cuando quieras.",
  },
  {
    titulo: "Tus diseños y contenido",
    texto:
      "Conservas los derechos sobre lo que creas. Al subir escudos, logos o sponsors declaras que tienes permiso para usarlos y que no infringen derechos de terceros.",
  },
  {
    titulo: "Uso aceptable",
    texto:
      "No uses el servicio para contenido ilícito, ofensivo o que suplante a otras personas u organizaciones. Podemos retirar contenido que incumpla estas reglas.",
  },
  {
    titulo: "Cambios",
    texto:
      "Podemos actualizar estos términos. Los cambios importantes se avisarán en la aplicación.",
  },
];

export default function TerminosPage() {
  return (
    <Atmosfera>
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <ChipHud tone="primary">Legal // documento</ChipHud>
        <h1 className="text-on-surface mt-5 text-4xl font-black uppercase leading-[1.05] tracking-tight sm:text-5xl">
          Términos de uso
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
