import Link from "next/link";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Panel } from "@/components/ui/Panel";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <Panel padded>
          <MonoLabel className="mb-2 block">Error 404</MonoLabel>
          <h1 className="text-on-surface mb-2 text-2xl font-extrabold tracking-[-0.02em]">
            Página no encontrada
          </h1>
          <p className="text-on-surface-variant mb-6 text-sm">
            La dirección no existe o fue movida. Vuelve a las plantillas para seguir diseñando.
          </p>
          <Link
            href="/catalogo"
            className="bg-primary text-on-primary hover:bg-primary-strong inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          >
            Ver plantillas
          </Link>
        </Panel>
      </div>
    </main>
  );
}
