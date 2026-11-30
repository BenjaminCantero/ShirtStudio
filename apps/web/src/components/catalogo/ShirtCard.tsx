import { useState } from "react";
import Link from "next/link";

export interface ShirtModel {
  slug: string;
  nombre: string;
  descripcion: string;
  /** URL de imagen estática del modelo (placeholder /img/camisetas/<slug>.png). */
  imagen: string;
  /** Insigna del modelo mostrada en la esquina superior izquierda de la imagen. */
  insignia?: string;
}

export function ShirtCard({ model }: { model: ShirtModel }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      href={`/editor?model=${model.slug}`}
      className="bg-neutral-0 group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 transition-all duration-300 hover:shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
      aria-label={`Personalizar ${model.nombre}`}
    >
      <div className="relative aspect-square overflow-hidden bg-neutral-50 dark:bg-neutral-800">
        <div className="bg-neutral-0/90 absolute left-3 top-3 rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-700 backdrop-blur-sm dark:border-neutral-700 dark:text-neutral-300">
          {model.insignia ?? model.nombre.split(" ")[0]}
        </div>
        {!imageFailed ? (
          <img
            src={model.imagen}
            alt={model.nombre}
            className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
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
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
            {model.nombre}
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{model.descripcion}</p>
        </div>

        <div className="mt-4 border-t border-neutral-100 pt-3 dark:border-neutral-800">
          <Link
            href={`/editor?model=${model.slug}`}
            className="text-accent-600 bg-accent-50 hover:bg-accent-600 inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-xs font-bold transition-colors hover:text-white"
          >
            Personalizar 3D →
          </Link>
        </div>
      </div>
    </Link>
  );
}
