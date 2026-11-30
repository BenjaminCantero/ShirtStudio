import type { ReactNode } from "react";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children?: ReactNode;
  className?: string;
}

export function BottomSheet({ open, onClose, children, className }: BottomSheetProps) {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-neutral-950/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`bg-neutral-0 fixed bottom-0 left-0 right-0 z-50 mt-auto rounded-t-2xl border-t border-neutral-200 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 ${className ?? ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Capas y propiedades"
      >
        <div className="flex justify-center px-4 pt-2">
          <div
            className="h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-700"
            aria-hidden="true"
          />
        </div>
        <div className="p-4 pb-8">{children}</div>
      </div>
    </>
  );
}
