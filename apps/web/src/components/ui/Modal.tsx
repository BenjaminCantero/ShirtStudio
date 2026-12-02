import { Button } from "@/components/ui/Button";
import type { ReactNode } from "react";
import { useCallback, useEffect } from "react";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  className?: string;
  /** Muestra el pie con botón "Cerrar". Por defecto oculto: usa un icono X en la cabecera. */
  mostrarCerrar?: boolean;
}

export function Modal({ open, onClose, title, children, className, mostrarCerrar = false }: ModalProps) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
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
          className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
        />
        <div
          className="relative mx-4 w-full max-w-md p-2"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? "modal-title" : undefined}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`bg-surface border-outline-variant rounded-xl border shadow-2xl ${className ?? ""}`}
          >
            <div className="border-outline-variant flex items-center justify-between gap-4 border-b px-6 py-4">
              {title ? (
                <h2 id="modal-title" className="text-on-surface text-lg font-bold tracking-tight">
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
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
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
