import atlas from "../../../public/models/kit-atlas.json";

export const TAMANO = 2048;
export const zonas = atlas.zonas;
export type ZonaId = string;
export type Patron = "solido" | "franjas" | "bandas" | "hex" | "esports";
export interface ZonaVisual {
  color: string;
  secundario: string;
  vivos: string;
  patron: Patron;
  nombre?: string;
  dorsal?: string;
  logo?: string;
  sponsor?: string;
  /** `font_id` de `fuentes.ts`; por defecto Bebas Neue. */
  fuente?: string;
  /** Color del contorno de nombre/dorsal (#RRGGBB). Por defecto, `vivos` o su contraste. */
  contorno?: string;
  /** Grosor del contorno como fracción del lienzo (0–0,02, igual que `outline_width`). */
  grosorContorno?: number;
}
/** Contrato transitorio: IDs del atlas y valores por zona, sin estado de cámara. */
export interface KitVisualInput {
  zonas: Record<ZonaId, ZonaVisual>;
  camiseta: boolean;
  short: boolean;
}

/** Plan puro: solo cambian las zonas cuyos valores visuales han cambiado. */
export function zonasAfectadas(anterior: KitVisualInput | undefined, siguiente: KitVisualInput) {
  const firma = (zona: ZonaVisual | undefined) =>
    zona &&
    JSON.stringify({
      color: zona.color,
      patron: zona.patron,
      secundario: ["franjas", "bandas", "esports"].includes(zona.patron)
        ? zona.secundario
        : undefined,
      vivos: ["bandas", "esports"].includes(zona.patron) ? zona.vivos : undefined,
      nombre: zona.nombre,
      dorsal: zona.dorsal,
      logo: zona.logo,
      sponsor: zona.sponsor,
      // El estilo del texto solo invalida zonas que dibujan texto.
      ...(zona.nombre || zona.dorsal
        ? {
            fuente: zona.fuente,
            contorno: zona.contorno,
            grosorContorno: zona.grosorContorno,
            vivosTexto: zona.vivos,
          }
        : {}),
    });
  return zonas
    .filter(({ id }) => firma(anterior?.zonas[id]) !== firma(siguiente.zonas[id]))
    .map(({ id }) => id);
}

/** Coordenadas glTF: origen superior izquierdo; Back ya invierte U en el GLB. */
export function posicionTexto(id: ZonaId, x: number, y: number) {
  const area = zonas.find((z) => z.id === id)?.imprimible[0]?.rectangulo_uv;
  if (!area || area.length !== 4) return null;
  const [izq, arriba, der, abajo] = area as [number, number, number, number];
  return {
    x: (izq + (der - izq) * x) * TAMANO,
    y: (arriba + (abajo - arriba) * y) * TAMANO,
    ancho: (der - izq) * TAMANO,
    alto: (abajo - arriba) * TAMANO,
    escalaX: 1,
  };
}

/** Mapas opcionales declarados por el atlas (ver `mapas.ts`); `undefined` en el atlas actual. */
export const mapasAtlas: unknown = (atlas as { mapas?: unknown }).mapas;
