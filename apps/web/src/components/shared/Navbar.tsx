"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "./Wordmark";
import { buttonClasses } from "@/components/ui/buttonStyles";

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
    <header className="bg-background/85 border-outline-variant/60 sticky top-0 z-40 border-b shadow-[0_4px_24px_rgba(0,0,0,0.4)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-20 lg:px-8">
        <Link href="/" aria-label="CreateShirt, ir al inicio" className="group rounded-md">
          <Wordmark />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors ${
                  active
                    ? "bg-surface-high border-outline-variant text-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-high/60 border-transparent font-medium"
                }`}
              >
                {l.label}
                {l.href === "/editor" && (
                  <span className="bg-tertiary/10 text-tertiary border-tertiary/30 flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider">
                    <span
                      className="bg-tertiary h-1.5 w-1.5 animate-pulse rounded-full"
                      aria-hidden="true"
                    />
                    EN VIVO
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/editor?model=conjunto-clasico"
            className={`${buttonClasses("glow", "md")} hidden sm:inline-flex`}
          >
            Crear conjunto
          </Link>
          {!isLoggedIn ? (
            <Link
              href="/iniciar-sesion"
              onClick={toggleLogin}
              className="text-on-surface-variant hover:text-on-surface hover:bg-surface-high hidden rounded-lg px-3 py-2 text-sm font-semibold transition-colors lg:inline-flex"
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
          className="bg-background/95 border-outline-variant border-t backdrop-blur-xl md:hidden"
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
            <Link
              href="/editor?model=conjunto-clasico"
              className={`${buttonClasses("glow", "md")} mt-2 flex w-full`}
            >
              Crear conjunto
            </Link>
            {!isLoggedIn ? (
              <Link
                href="/iniciar-sesion"
                onClick={toggleLogin}
                className="border-outline text-on-surface hover:bg-surface-high mt-2 block rounded-lg border px-3 py-2.5 text-center text-sm font-semibold"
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
