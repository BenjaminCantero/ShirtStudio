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

const HEX = /^#[0-9a-f]{6}$/i;
const CONTROL = /[\p{Cc}\p{Cf}\p{Cs}]/gu;
const COLOR_SEGURO = "#808080";
export const PATRONES: readonly Patron[] = ["solido", "franjas", "bandas", "hex", "esports"];

/** Color #RRGGBB válido o, si viene malformado, el valor seguro indicado. */
export function colorSeguro(valor: unknown, defecto = COLOR_SEGURO): string {
  return typeof valor === "string" && HEX.test(valor) ? valor : defecto;
}

/**
 * Normaliza los valores visuales antes de dibujar: colores malformados → gris/valor seguro,
 * dorsal solo 1–2 dígitos (como el esquema compartido), nombre NFC sin controles y de hasta
 * 12 caracteres, grosor acotado a 0–0,02. No lanza nunca.
 */
export function sanearZona(zona: ZonaVisual): ZonaVisual {
  const color = colorSeguro(zona.color);
  const nombre =
    typeof zona.nombre === "string"
      ? Array.from(zona.nombre.normalize("NFC").replace(CONTROL, "")).slice(0, 12).join("").trim()
      : "";
  const grosor = zona.grosorContorno;
  return {
    ...zona,
    color,
    secundario: colorSeguro(zona.secundario, color),
    vivos: colorSeguro(zona.vivos, color),
    patron: PATRONES.includes(zona.patron) ? zona.patron : "solido",
    nombre: nombre || undefined,
    dorsal:
      typeof zona.dorsal === "string" && /^[0-9]{1,2}$/.test(zona.dorsal) ? zona.dorsal : undefined,
    contorno: zona.contorno && HEX.test(zona.contorno) ? zona.contorno : undefined,
    grosorContorno:
      typeof grosor === "number" && Number.isFinite(grosor)
        ? Math.min(0.02, Math.max(0, grosor))
        : undefined,
  };
}
