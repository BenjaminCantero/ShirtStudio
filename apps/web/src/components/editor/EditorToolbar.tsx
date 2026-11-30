"use client";

import { Button } from "@/components/ui/Button";
import { GuardIndicator } from "@/components/ui/GuardIndicator";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";

export type SavedState = "idle" | "saving" | "saved" | "error";

export interface EditorToolbarProps {
  modelSlug?: string;
  designId?: string;
  onSave: () => void;
  onFinish: () => void;
  savedState: SavedState;
}

export function EditorToolbar({
  modelSlug,
  designId,
  onSave,
  onFinish,
  savedState,
}: EditorToolbarProps) {
  const { toast } = useToast();
  const designName = modelSlug ?? designId ?? "Sin título";
  const isSaving = savedState === "saving";
  const isSaved = savedState === "saved";
  const isError = savedState === "error";

  const handleSave = () => {
    onSave();
    if (savedState === "saved") {
      toast({ type: "success", message: "Diseño guardado" });
    } else if (savedState === "error") {
      toast({ type: "error", message: "Error al guardar el diseño" });
    }
  };

  return (
    <header className="bg-neutral-0 sticky top-0 z-20 border-b border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-4">
          <Link
            href="/catalogo"
            className="hover:text-accent-600 dark:hover:text-accent-400 flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-neutral-300"
          >
            ← Catálogo
          </Link>
          <div className="flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
            {designName}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <GuardIndicator guarded={isSaved || isError ? false : true} size="sm" />
          <span
            className={`text-xs font-medium ${
              isSaving
                ? "animate-pulse text-neutral-600 dark:text-neutral-400"
                : isSaved
                  ? "text-accent-600 dark:text-accent-400"
                  : isError
                    ? "text-neutral-500 dark:text-neutral-400"
                    : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            {isSaving
              ? "Guardando…"
              : isSaved
                ? "Guardado"
                : isError
                  ? "Error al guardar"
                  : "Listo"}
          </span>
          <Button variant="ghost" onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Guardando…" : "Guardar"}
          </Button>
          <Button variant="primary" onClick={onFinish} disabled={isSaving}>
            Finalizar
          </Button>
        </div>
      </div>
    </header>
  );
}
