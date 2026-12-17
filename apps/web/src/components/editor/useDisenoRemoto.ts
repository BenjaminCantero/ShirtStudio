"use client";

import type { DesignDto } from "@shirtstudio/shared";
import { useCallback, useEffect, useState } from "react";
import { type ApiError, designsApi } from "@/lib/servicios/designs";

type Carga =
  | { id: string; estado: "cargando" }
  | { id: string; estado: "error"; error: string }
  | { id: string; estado: "listo"; dto: DesignDto };

/** Carga un diseño guardado. `id` null = nada que cargar (diseño nuevo o ya en memoria). */
export function useDisenoRemoto(id: string | null) {
  const [carga, setCarga] = useState<Carga | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelado = false;
    designsApi
      .get(id)
      .then((dto) => !cancelado && setCarga({ id, estado: "listo", dto }))
      .catch((e: unknown) => {
        if (cancelado) return;
        const mensaje = (e as Partial<ApiError>).message ?? "No se pudo cargar el diseño.";
        setCarga({ id, estado: "error", error: mensaje });
      });
    return () => {
      cancelado = true;
    };
  }, [id, intento]);

  const reintentar = useCallback(() => {
    setCarga(null);
    setIntento((n) => n + 1);
  }, []);

  if (!id) return { estado: "ninguno" as const, reintentar };
  // Una carga de otro id (o sin empezar) cuenta como "cargando".
  if (!carga || carga.id !== id) return { estado: "cargando" as const, reintentar };
  return { ...carga, reintentar };
}
