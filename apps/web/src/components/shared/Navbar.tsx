"use client";

import Link from "next/link";
import { useState } from "react";
import { Wordmark } from "./Wordmark";

type Session = {
  user: { name: string; email: string } | null;
};

const initialSession: Session = { user: null };

export function Navbar() {
  const [session, setSession] = useState<Session>(initialSession);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoggedIn = Boolean(session.user);

  const toggleLogin = () => {
    setSession((prev) => ({
      user: prev.user ? null : { name: "Ana García", email: "ana@createshirt.cl" },
    }));
    setUserMenuOpen(false);
  };

  // TODO: conectar a auth real (T03). Este estado es simulado (mock).
  return (
    <header className="bg-neutral-0 sticky top-0 z-40 border-b border-neutral-200 dark:border-neutral-800 dark:bg-neutral-950">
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
          {!isLoggedIn ? (
            <Link
              href="/iniciar-sesion"
              onClick={toggleLogin}
              className="bg-accent-600 text-neutral-0 hover:bg-accent-700 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Iniciar sesión
            </Link>
          ) : (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="focus-visible:ring-accent-600 flex items-center gap-2 rounded-full bg-neutral-100 px-2.5 py-1.5 focus-visible:ring-2 dark:bg-neutral-800"
                aria-label="Menú de usuario"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
              >
                <span className="bg-accent-600 text-neutral-0 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold">
                  {session.user?.name.charAt(0) ?? "?"}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  className="bg-neutral-0 absolute right-0 mt-2 w-48 rounded-xl border border-neutral-200 py-2 shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
                  role="menu"
                  aria-label="Usuario"
                >
                  <a
                    href="/cuenta"
                    className="block px-4 py-2 text-sm text-neutral-900 hover:bg-neutral-50 dark:text-neutral-50 dark:hover:bg-neutral-800"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Mi cuenta
                  </a>
                  <button
                    onClick={toggleLogin}
                    className="block w-full px-4 py-2 text-left text-sm text-neutral-600 hover:bg-neutral-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
                    role="menuitem"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            className="focus-visible:ring-accent-600 rounded-lg p-1.5 text-neutral-600 focus-visible:ring-2 md:hidden dark:text-neutral-300"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Abrir menú"
            aria-expanded={mobileMenuOpen}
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
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="bg-neutral-0 border-b border-neutral-200 md:hidden dark:border-neutral-800 dark:bg-neutral-950">
          <div className="space-y-2 px-6 py-4">
            <Link
              href="/catalogo"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:text-neutral-50 dark:hover:bg-neutral-800"
            >
              Catálogo
            </Link>
            <Link
              href="/editor"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:text-neutral-50 dark:hover:bg-neutral-800"
            >
              Editor 3D
            </Link>
            <Link
              href="/mis-disenos"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:text-neutral-50 dark:hover:bg-neutral-800"
            >
              Mis diseños
            </Link>
            {!isLoggedIn ? (
              <Link
                href="/iniciar-sesion"
                onClick={() => {
                  toggleLogin();
                  setMobileMenuOpen(false);
                }}
                className="text-neutral-0 bg-accent-600 hover:bg-accent-700 block rounded-lg px-3 py-2 text-sm font-semibold"
              >
                Iniciar sesión
              </Link>
            ) : (
              <>
                <Link
                  href="/cuenta"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:text-neutral-50 dark:hover:bg-neutral-800"
                >
                  Mi cuenta
                </Link>
                <button
                  onClick={toggleLogin}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  Cerrar sesión
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
