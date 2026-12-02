import type { Cuello, Manga, Plantilla, TipoPlantilla } from "@/lib/plantillas";

export type Estado = "idle" | "loading" | "empty" | "error";

export interface Filtros {
  tipo: TipoPlantilla | null;
  cuello: Cuello | null;
  manga: Manga | null;
}

export const FILTROS_VACIOS: Filtros = { tipo: null, cuello: null, manga: null };

export const TIPOS: TipoPlantilla[] = ["conjunto", "camiseta", "short"];
export const CUELLOS: Cuello[] = ["redondo", "v", "polo"];
export const MANGAS: Manga[] = ["corta", "larga"];

type Param = string | string[] | undefined;

function uno<T extends string>(valor: Param, validos: readonly T[]): T | null {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return validos.find((x) => x === v) ?? null;
}

export function filtrosDeParams(p: {
  tipo?: Param;
  cuello?: Param;
  manga?: Param;
}): Filtros {
  return {
    tipo: uno(p.tipo, TIPOS),
    cuello: uno(p.cuello, CUELLOS),
    manga: uno(p.manga, MANGAS),
  };
}

export function estadoDeParam(valor: Param): Estado {
  const v = Array.isArray(valor) ? valor[0] : valor;
  if (v === "carga") return "loading";
  if (v === "vacio") return "empty";
  if (v === "error") return "error";
  return "idle";
}

/** Cuello y manga solo existen en camiseta y conjunto: el short queda fuera si se filtra por ellos. */
export function aplicarFiltros(lista: Plantilla[], f: Filtros): Plantilla[] {
  return lista.filter(
    (p) =>
      (!f.tipo || p.tipo === f.tipo) &&
      (!f.cuello || (p.tipo !== "short" && p.cuello === f.cuello)) &&
      (!f.manga || (p.tipo !== "short" && p.manga === f.manga)),
  );
}

export function hayFiltros(f: Filtros): boolean {
  return f.tipo !== null || f.cuello !== null || f.manga !== null;
}
