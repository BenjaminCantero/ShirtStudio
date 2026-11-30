import { useState } from "react";
import Link from "next/link";

export interface ShirtModel {
  slug: string;
  nombre: string;
  descripcion: string;
  /** URL de imagen estática del modelo (placeholder /img/camisetas/<slug>.png). */
  imagen: string;
}

export function ShirtCard({ model }: { model: ShirtModel }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      href={`/editor?model=${model.slug}`}
      className="bg-neutral-0 hover:border-accent-600 dark:hover:border-accent-400 group flex flex-col overflow-hidden rounded-xl border border-neutral-200 transition-colors dark:border-neutral-800 dark:bg-neutral-900"
      aria-label={`Personalizar ${model.nombre}`}
    >
      <div className="relative aspect-video overflow-hidden bg-neutral-100 dark:bg-neutral-800">
        {!imageFailed ? (
          <img
            src={model.imagen}
            alt={model.nombre}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : null}
        {imageFailed && (
          <div className="flex h-full w-full items-center justify-center bg-neutral-200 dark:bg-neutral-700">
            <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {model.slug}
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-50">{model.nombre}</h3>
        <span className="mt-1 inline-block text-[10px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          cuello redondo
        </span>
        <p className="mt-2 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-300">
          {model.descripcion}
        </p>
      </div>
      <div className="px-4 pb-4">
        <span className="bg-accent-600 text-neutral-0 hover:bg-accent-700 inline-flex w-full items-center justify-center rounded-xl px-3 py-2 text-sm font-semibold transition-colors">
          Personalizar 3D →
        </span>
      </div>
    </Link>
  );
}
