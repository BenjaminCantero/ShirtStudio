/**
 * Textura de tela deportiva generada por código (sin imágenes de terceros).
 *
 * Mapa de normales tileable de malla fina tipo «birdseye»: filas escalonadas de pequeños
 * hoyuelos redondos sobre un tejido de punto con relieve muy sutil. Se calcula una vez
 * a partir de un campo de alturas y se deriva con diferencias finitas con envoltura toroidal,
 * por lo que el patrón no tiene costuras al repetirse.
 */

/** Lado del tile en píxeles (potencia de 2 para mipmaps). 256² RGBA ≈ 256 KB + mips. */
export const LADO_TILE_MALLA = 256;
/** Hoyuelos por lado del tile. Par: el escalonado de filas necesita cerrar al envolver. */
export const CELDAS_MALLA = 8;
/** Tamaño real aproximado de una celda sobre la prenda, en metros. */
export const CELDA_MALLA_M = 0.0026;
/** El atlas mapea 0,6 unidades UV por metro (kit-atlas.json › escala_uv_por_metro). */
export const ESCALA_UV_POR_METRO = 0.6;
/** Repeticiones del tile por unidad UV para que la celda mida `CELDA_MALLA_M`. */
export const REPETICION_MALLA = 1 / (CELDAS_MALLA * CELDA_MALLA_M * ESCALA_UV_POR_METRO);

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Campo de alturas 0–1 (1 = hilo, 0 = hoyuelo) del tile, periódico en ambos ejes. */
export function alturasMalla(lado: number, celdas: number): Float32Array {
  const h = new Float32Array(lado * lado);
  const celda = lado / celdas;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const fila = Math.floor(y / celda);
      const desplazamiento = fila % 2 ? celda / 2 : 0;
      // Distancia al centro del hoyuelo más próximo dentro de su celda escalonada.
      const lx = (((x + desplazamiento) % celda) + celda) % celda;
      const ly = ((y % celda) + celda) % celda;
      const d = Math.hypot(lx - celda / 2, ly - celda / 2) / celda;
      const hoyuelo = 1 - suave(0.1, 0.27, d);
      // Punto de tejido: ondulación diagonal de dos frecuencias, mucho más suave que el hoyuelo.
      const hilo =
        0.5 +
        0.25 * Math.sin(((x + y) / celda) * Math.PI * 4) +
        0.25 * Math.sin(((x - y) / celda) * Math.PI * 4);
      h[y * lado + x] = Math.max(
        0,
        Math.min(1, 0.72 * (1 - hoyuelo) + 0.28 * hilo * (1 - hoyuelo)),
      );
    }
  }
  return h;
}

/** RGBA de un mapa de normales (espacio tangente, +Y arriba) a partir del campo de alturas. */
export function normalesDesdeAlturas(h: Float32Array, lado: number, fuerza: number): Uint8Array {
  const out = new Uint8Array(lado * lado * 4);
  const at = (x: number, y: number) => h[((y + lado) % lado) * lado + ((x + lado) % lado)]!;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * fuerza;
      // Convención OpenGL (glTF/three): Y del mapa hacia arriba, el eje v de la imagen va hacia abajo.
      const dy = (at(x, y + 1) - at(x, y - 1)) * fuerza;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * lado + x) * 4;
      out[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

export function normalMalla(lado = LADO_TILE_MALLA, celdas = CELDAS_MALLA, fuerza = 5) {
  return normalesDesdeAlturas(alturasMalla(lado, celdas), lado, fuerza);
}
