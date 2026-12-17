import { Button } from "@/components/ui/Button";
import type { ReactNode } from "react";
import { useCallback, useEffect, useId, useRef } from "react";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  className?: string;
  /** Muestra el pie con botón "Cerrar". Por defecto oculto: usa un icono X en la cabecera. */
  mostrarCerrar?: boolean;
  /** Ancho máximo del diálogo. */
  size?: "md" | "lg" | "xl";
}

const SIZE_CLASS = { md: "max-w-md", lg: "max-w-xl", xl: "max-w-3xl" } as const;
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  mostrarCerrar = false,
  size = "md",
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onCloseRef.current();
      return;
    }
    if (event.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement;
    if (!root.contains(active)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const previo = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    const raf = requestAnimationFrame(() => {
      const root = dialogRef.current;
      if (root && !root.contains(document.activeElement)) {
        (
          root.querySelector<HTMLElement>("[data-autofocus]") ??
          root.querySelector<HTMLElement>(FOCUSABLE) ??
          root
        ).focus();
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
      if (previo && document.contains(previo)) previo.focus();
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        role="presentation"
        onClick={onClose}
      >
        <div
          className="bg-background/80 fixed inset-0 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
        />
        <div
          ref={dialogRef}
          tabIndex={-1}
          className={`relative mx-4 w-full ${SIZE_CLASS[size]} p-2 outline-none`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`bg-surface border-outline-variant max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border shadow-2xl ${className ?? ""}`}
          >
            <div className="border-outline-variant flex items-center justify-between gap-4 border-b px-6 py-4">
              {title ? (
                <h2 id={titleId} className="text-on-surface text-lg font-bold tracking-tight">
                  {title}
                </h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="text-on-surface-variant hover:text-on-surface focus-visible:outline-primary -mr-2 inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M3 3l10 10M13 3L3 13" />
                </svg>
              </button>
            </div>
            <div className="p-6">{children}</div>
            {mostrarCerrar && (
              <div className="border-outline-variant flex justify-end border-t px-6 py-3">
                <Button variant="ghost" onClick={onClose}>
                  Cerrar
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`
        [role="dialog"] {
          animation: modalEnter 200ms ease-out;
        }
        @keyframes modalEnter {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}
