import { Button } from "@/components/ui/Button";
import type { ReactNode } from "react";
import { useCallback, useEffect } from "react";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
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
          className="fixed inset-0 bg-neutral-950/60 backdrop-blur-sm transition-opacity"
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
            className={`bg-neutral-0 rounded-2xl border border-neutral-200 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 ${className ?? ""}`}
          >
            {title && (
              <div className="border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
                <h2
                  id="modal-title"
                  className="text-lg font-semibold text-neutral-900 dark:text-neutral-50"
                >
                  {title}
                </h2>
              </div>
            )}
            <div className="p-6">{children}</div>
            <div className="flex justify-end border-t border-neutral-200 px-6 py-3 dark:border-neutral-800">
              <Button variant="ghost" onClick={onClose}>
                Cerrar
              </Button>
            </div>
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
