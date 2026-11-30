import Link from "next/link";
import { Panel } from "@/components/ui/Panel";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 pb-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md text-center">
        <Panel padded>
          <span className="mb-4 text-6xl">😕</span>
          <h1 className="mb-2 text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
            Página no encontrada
          </h1>
          <p className="mb-6 text-sm text-neutral-500 dark:text-neutral-400">
            La página que buscas no existe.
          </p>
          <Link
            href="/catalogo"
            className="text-accent-600 bg-accent-50 hover:bg-accent-600 inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors hover:text-white"
          >
            Volver al catálogo
          </Link>
        </Panel>
      </div>
    </main>
  );
}
