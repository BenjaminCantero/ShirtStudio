import type { DesignDto, KitDesign } from "@shirtstudio/shared";
import type { KitPatron } from "@/components/kit/KitPreview";
import { selectKitAppearance, plantillaDeKit } from "@/lib/kitPresentation";
import type { KitColores } from "@/lib/plantillas";

/** Diseño guardado, proyectado para las tarjetas de Mis diseños. */
export interface Diseno {
  id: string;
  nombre: string;
  /** slug de PLANTILLAS */
  plantilla: string;
  colores: KitColores;
  patron: KitPatron;
  numero: string;
  /** Nombre en la espalda. */
  dorsal: string;
  /** Minutos transcurridos desde la última modificación. */
  hace: number;
}

/** Convierte lo que devuelve la API; null si la plantilla ya no existe en el catálogo. */
export function disenoDeDto(dto: DesignDto, ahora = Date.now()): Diseno | null {
  const kit = dto.datos as KitDesign;
  const plantilla = plantillaDeKit(kit);
  if (!plantilla) return null;
  const d = selectKitAppearance(kit, plantilla);
  return {
    id: dto.id,
    nombre: dto.nombre,
    plantilla: plantilla.slug,
    colores: d.colores,
    patron: d.patron,
    numero: d.numero,
    dorsal: d.nombre,
    hace: Math.max(0, Math.floor((ahora - new Date(dto.updatedAt).getTime()) / 60000)),
  };
}

export function haceTexto(min: number): string {
  if (min < 1) return "Modificado hace un momento";
  const plural = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : u === "mes" ? "es" : "s"}`;
  if (min < 60) return `Modificado hace ${plural(min, "minuto")}`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Modificado hace ${plural(h, "hora")}`;
  const d = Math.floor(h / 24);
  if (d < 30) return `Modificado hace ${plural(d, "día")}`;
  return `Modificado hace ${plural(Math.floor(d / 30), "mes")}`;
}

/** Versión corta para tablas: "hace 3 días". */
export function haceCorto(min: number): string {
  return haceTexto(min).replace("Modificado h", "H");
}

export const PATRON_LABEL: Record<KitPatron, string> = {
  solido: "Sólido",
  franjas: "Franjas",
  bandas: "Banda",
  hex: "Hexágonos",
  esports: "Esports",
};
