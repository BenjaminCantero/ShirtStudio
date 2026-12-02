import type { KitPatron } from "@/components/kit/KitPreview";
import type { KitColores } from "@/lib/plantillas";

export type EstadoDiseno = "borrador" | "finalizado";

export interface Diseno {
  id: string;
  nombre: string;
  /** slug de PLANTILLAS */
  plantilla: string;
  estado: EstadoDiseno;
  colores: KitColores;
  patron: KitPatron;
  numero: string;
  dorsal: string;
  /** Minutos transcurridos desde la última modificación. */
  hace: number;
}

/** TODO (API): reemplazar por los diseños guardados del usuario. */
export const DISENOS_EJEMPLO: Diseno[] = [
  {
    id: "d1",
    nombre: "Titular 2027",
    plantilla: "conjunto-clasico",
    estado: "borrador",
    colores: { cuerpo: "#7c3aed", mangas: "#7c3aed", vivos: "#34d399", short: "#09090b" },
    patron: "solido",
    numero: "10",
    dorsal: "CAPITÁN",
    hace: 120,
  },
  {
    id: "d2",
    nombre: "Visitante rayado",
    plantilla: "conjunto-franjas",
    estado: "finalizado",
    colores: { cuerpo: "#fafafa", mangas: "#1d4ed8", vivos: "#1d4ed8", short: "#1d4ed8" },
    patron: "franjas",
    numero: "9",
    dorsal: "GOLEADOR",
    hace: 60 * 24 * 3,
  },
  {
    id: "d3",
    nombre: "Tercera camiseta",
    plantilla: "conjunto-bandas",
    estado: "borrador",
    colores: { cuerpo: "#09090b", mangas: "#f59e0b", vivos: "#fafafa", short: "#09090b" },
    patron: "bandas",
    numero: "7",
    dorsal: "EXTREMO",
    hace: 60 * 24 * 6,
  },
  {
    id: "d4",
    nombre: "Arquero invierno",
    plantilla: "camiseta-manga-larga",
    estado: "finalizado",
    colores: { cuerpo: "#ea580c", mangas: "#09090b", vivos: "#09090b", short: "#09090b" },
    patron: "hex",
    numero: "1",
    dorsal: "ARQUERO",
    hace: 60 * 24 * 18,
  },
];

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
