"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "./Wordmark";
import { MonoLabel } from "@/components/ui/MonoLabel";

const COLUMNS = [
  {
    title: "Producto",
    links: [
      { href: "/catalogo", label: "Plantillas" },
      { href: "/editor", label: "Editor" },
      { href: "/mis-disenos", label: "Mis diseños" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { href: "/iniciar-sesion", label: "Iniciar sesión" },
      { href: "/registro", label: "Crear cuenta" },
      { href: "/cuenta", label: "Mi cuenta" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacidad", label: "Privacidad" },
      { href: "/terminos", label: "Términos" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/editor" || pathname.startsWith("/editor/")) return null;

  return (
    <footer className="border-outline-variant bg-surface-lowest border-t">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_2fr] lg:px-8">
        <div className="max-w-xs">
          <Wordmark />
          <p className="text-on-surface-variant mt-3 text-sm">
            Diseña tu camiseta y tu short de fútbol, guárdalos y expórtalos.
          </p>
        </div>
        <nav aria-label="Pie de página" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <MonoLabel as="h2" className="mb-3 block">
                {col.title}
              </MonoLabel>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-on-surface-variant hover:text-on-surface text-sm transition-colors"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-outline-variant border-t">
        <p className="text-on-surface-variant mx-auto max-w-7xl px-4 py-4 text-xs sm:px-6 lg:px-8">
          © {new Date().getFullYear()} CreateShirt
        </p>
      </div>
    </footer>
  );
}
