import Link from "next/link";
import type { ReactNode } from "react";

/** Enlace con la apariencia de ui/Button (Button es un <button>, aquí se navega). */
export function LinkButton({
  href,
  variant = "primary",
  children,
  className,
}: {
  href: string;
  variant?: "primary" | "secondary";
  children: ReactNode;
  className?: string;
}) {
  const variants = {
    primary: "bg-primary text-on-primary hover:bg-primary-strong active:bg-primary-strong",
    secondary:
      "text-on-surface border-outline hover:bg-surface-high hover:border-outline-strong active:bg-surface-highest border",
  };
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${variants[variant]} ${className ?? ""}`}
    >
      {children}
    </Link>
  );
}
