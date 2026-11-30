"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ShirtCard, type ShirtModel } from "./ShirtCard";

type Estado = "idle" | "loading" | "empty" | "error";

interface CatalogoGridProps {
  models: ShirtModel[];
  estadoInicial: Estado;
}

export function CatalogoGrid({ models, estadoInicial }: CatalogoGridProps) {
  const [estado, setEstado] = useState<Estado>(estadoInicial);

  const reintentar = () => setEstado("idle");

  if (estado === "loading") {
    return <SkeletonGrid />;
  }

  if (estado === "error") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          No pudimos cargar el catálogo
        </h2>
        <Button variant="primary" onClick={reintentar} size="md">
          Reintentar
        </Button>
      </div>
    );
  }

  if (estado === "empty" || models.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          Aún no hay modelos disponibles
        </h2>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {models.map((model) => (
        <li key={model.slug}>
          <ShirtCard model={model} />
        </li>
      ))}
    </ul>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 py-8 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div
          key={i}
          className="bg-neutral-0 animate-pulse overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="aspect-video bg-neutral-200 dark:bg-neutral-700" />
          <div className="p-4">
            <div className="mb-2 h-4 w-3/4 rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="mb-1 h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-4 w-1/3 rounded bg-neutral-200 dark:bg-neutral-700" />
          </div>
          <div className="px-4 pb-4">
            <div className="h-8 w-full rounded-xl bg-neutral-200 dark:bg-neutral-700" />
          </div>
        </div>
      ))}
    </div>
  );
}
