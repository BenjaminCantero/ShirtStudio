"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "./Wordmark";

type Session = {
  user: { name: string; email: string } | null;
};

const initialSession: Session = { user: null };

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Plantillas" },
  { href: "/editor", label: "Editor" },
  { href: "/mis-disenos", label: "Mis diseños" },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const [session, setSession] = useState<Session>(initialSession);
  // Se guarda la ruta donde se abrió el menú: al navegar se cierra solo.
  const [userMenuPath, setUserMenuPath] = useState<string | null>(null);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const userMenuOpen = userMenuPath === pathname;
  const mobileMenuOpen = mobileMenuPath === pathname;
  const setUserMenuOpen = (v: boolean | ((p: boolean) => boolean)) =>
    setUserMenuPath((p) => ((typeof v === "function" ? v(p === pathname) : v) ? pathname : null));
  const setMobileMenuOpen = (v: boolean | ((p: boolean) => boolean)) =>
    setMobileMenuPath((p) => ((typeof v === "function" ? v(p === pathname) : v) ? pathname : null));

  const isLoggedIn = Boolean(session.user);

  // Esc cierra menús.
  useEffect(() => {
    if (!mobileMenuOpen && !userMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuPath(null);
        setUserMenuPath(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen, userMenuOpen]);

  const toggleLogin = () => {
    setSession((prev) => ({
      user: prev.user ? null : { name: "Ana García", email: "ana@createshirt.cl" },
    }));
    setUserMenuOpen(false);
  };

  // TODO: conectar a auth real (T03). Este estado es simulado (mock).
  return (
    <header className="bg-background/90 border-outline-variant sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="CreateShirt, ir al inicio" className="rounded-md">
          <Wordmark />
        </Link>

        <nav aria-label="Principal" className="hidden h-full items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full items-center px-3 text-sm transition-colors ${
                  active
                    ? "text-on-surface font-semibold after:bg-primary after:absolute after:inset-x-3 after:bottom-0 after:h-0.5"
                    : "text-on-surface-variant hover:text-on-surface font-medium"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {!isLoggedIn ? (
            <Link
              href="/iniciar-sesion"
              onClick={toggleLogin}
              className="border-outline text-on-surface hover:bg-surface-high hover:border-outline-strong hidden rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-colors sm:inline-flex"
            >
              Iniciar sesión
            </Link>
          ) : (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="bg-surface-high border-outline-variant flex items-center gap-2 rounded-full border p-1"
                aria-label="Menú de usuario"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
              >
                <span className="bg-primary text-on-primary flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
                  {session.user?.name.charAt(0) ?? "?"}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  className="bg-surface border-outline-variant absolute right-0 mt-2 w-48 rounded-lg border py-1 shadow-2xl"
                  role="menu"
                  aria-label="Usuario"
                >
                  <Link
                    href="/cuenta"
                    className="text-on-surface hover:bg-surface-high block px-4 py-2 text-sm"
                    role="menuitem"
                  >
                    Mi cuenta
                  </Link>
                  <button
                    onClick={toggleLogin}
                    className="text-on-surface-variant hover:bg-surface-high hover:text-on-surface block w-full px-4 py-2 text-left text-sm"
                    role="menuitem"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            className="text-on-surface-variant hover:bg-surface-high hover:text-on-surface rounded-lg p-2 md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileMenuOpen}
            aria-controls="menu-movil"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={mobileMenuOpen ? "M6 6l12 12M18 6L6 18" : "M4 6h16M4 12h16M4 18h16"}
              />
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="menu-movil"
          aria-label="Principal móvil"
          className="bg-background border-outline-variant border-t md:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-3 sm:px-6">
            {LINKS.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                    active
                      ? "bg-surface-high text-on-surface font-semibold"
                      : "text-on-surface-variant hover:bg-surface-high hover:text-on-surface font-medium"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${active ? "bg-primary" : "bg-transparent"}`}
                    aria-hidden="true"
                  />
                  {l.label}
                </Link>
              );
            })}
            {!isLoggedIn ? (
              <Link
                href="/iniciar-sesion"
                onClick={toggleLogin}
                className="bg-primary text-on-primary hover:bg-primary-strong mt-2 block rounded-lg px-3 py-2.5 text-center text-sm font-semibold"
              >
                Iniciar sesión
              </Link>
            ) : (
              <>
                <Link
                  href="/cuenta"
                  className="text-on-surface-variant hover:bg-surface-high hover:text-on-surface block rounded-lg px-3 py-2.5 pl-7 text-sm font-medium"
                >
                  Mi cuenta
                </Link>
                <button
                  onClick={toggleLogin}
                  className="text-on-surface-variant hover:bg-surface-high hover:text-on-surface block w-full rounded-lg px-3 py-2.5 pl-7 text-left text-sm font-medium"
                >
                  Cerrar sesión
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
