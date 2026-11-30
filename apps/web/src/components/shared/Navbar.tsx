import Link from "next/link";
import { Wordmark } from "./Wordmark";

export function Navbar() {
  return (
    <header className="bg-neutral-0 sticky top-0 z-40 border-b border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center justify-between px-6 py-3">
        <Link href="/catalogo" className="flex items-center gap-2" aria-label="Ir al catálogo">
          <Wordmark className="text-lg" aria-label="CreateShirt" />
        </Link>

        <nav className="hidden items-center gap-1 px-1 md:flex">
          <Link
            href="/catalogo"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Catálogo
          </Link>
          <Link
            href="/editor"
            className="bg-accent-600 text-neutral-0 hover:bg-accent-700 rounded-lg px-3 py-1.5 text-sm font-medium"
          >
            Editor 3D
          </Link>
          <Link
            href="/mis-disenos"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Mis diseños
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/iniciar-sesion"
            className="bg-accent-600 text-neutral-0 hover:bg-accent-700 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    </header>
  );
}
