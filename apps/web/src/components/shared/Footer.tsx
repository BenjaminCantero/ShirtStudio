"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "./Wordmark";
import { MonoLabel } from "@/components/ui/MonoLabel";
import { Orb } from "@/components/ui/Orb";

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
    <footer className="border-outline-variant bg-surface-lowest relative overflow-hidden border-t">
      <Orb tone="primary" className="-bottom-40 left-1/3 h-72 w-96" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-10 pt-14 sm:px-6 md:grid-cols-[1.4fr_2fr] lg:px-8">
        <div className="max-w-xs">
          <Link
            href="/"
            className="group inline-block rounded-md"
            aria-label="CreateShirt, ir al inicio"
          >
            <Wordmark />
          </Link>
          <p className="text-on-surface-variant mt-4 text-sm">
            Diseña tu camiseta y tu short de fútbol, guárdalos y expórtalos.
          </p>
          <p className="border-outline-variant bg-surface-high mt-5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] tracking-[0.08em]">
            <span
              className="bg-tertiary h-1.5 w-1.5 animate-pulse rounded-full"
              aria-hidden="true"
            />
            <span className="text-tertiary">Editor disponible</span>
          </p>
        </div>
        <nav aria-label="Pie de página" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <MonoLabel as="h2" className="text-primary mb-4 block">
                {"// "}
                {col.title}
              </MonoLabel>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-on-surface-variant hover:text-primary-fixed rounded text-sm transition-colors"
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
      <div
        aria-hidden="true"
        className="text-outline-variant/60 pointer-events-none relative -mb-[0.2em] select-none text-center text-[clamp(3rem,15.5vw,13rem)] font-black uppercase leading-none tracking-tighter [mask-image:linear-gradient(#000_20%,transparent_95%)]"
      >
        CreateShirt
      </div>
      <div className="border-outline-variant relative border-t">
        <div className="text-on-surface-variant mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] tracking-[0.08em] sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} CreateShirt</p>
          <p>Camiseta + short // diseño de fútbol</p>
        </div>
      </div>
    </footer>
  );
}
