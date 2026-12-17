/**
 * Tipografías deportivas del visor. Todas con licencia SIL OFL 1.1; los archivos y su
 * texto de licencia viven en `public/fonts/` (ver `public/fonts/LICENSE-fonts.md`).
 */
export interface FuenteDorsal {
  /** Identificador estable; coincide con `font_id` del esquema compartido. */
  id: string;
  etiqueta: string;
  familia: string;
  archivo: string;
}

export const FUENTES: readonly FuenteDorsal[] = [
  {
    id: "bebas-neue",
    etiqueta: "Bebas Neue",
    familia: "Bebas Neue",
    archivo: "/fonts/BebasNeue-Regular.woff2",
  },
  { id: "anton", etiqueta: "Anton", familia: "Anton", archivo: "/fonts/Anton-Regular.woff2" },
  {
    id: "barlow-condensed",
    etiqueta: "Barlow Condensed",
    familia: "Barlow Condensed",
    archivo: "/fonts/BarlowCondensed-Bold.woff2",
  },
];

export const FUENTE_POR_DEFECTO = "bebas-neue";
/** Pila de respaldo si el archivo no carga: nunca bloquea la composición. */
const RESPALDO = "Impact, 'Arial Narrow Bold', sans-serif";

export function resolverFuente(id: string | undefined): FuenteDorsal {
  return FUENTES.find((f) => f.id === id) ?? FUENTES.find((f) => f.id === FUENTE_POR_DEFECTO)!;
}

/** Valor para `ctx.font` (tamaño en px) con respaldo incorporado. */
export function fuenteCss(id: string | undefined, tamanoPx: number) {
  return `${Math.round(tamanoPx)}px "${resolverFuente(id).familia}", ${RESPALDO}`;
}

const cargas = new Map<string, Promise<boolean>>();
/** Carga una vez la tipografía vía FontFace; devuelve false (sin lanzar) si falla. */
export function cargarFuente(id: string | undefined): Promise<boolean> {
  // SSR / entornos sin DOM: sin fuente cargable, se usa la pila de respaldo.
  if (typeof document === "undefined" || typeof FontFace === "undefined")
    return Promise.resolve(false);
  const fuente = resolverFuente(id);
  let carga = cargas.get(fuente.id);
  if (!carga) {
    carga = (async () => {
      try {
        const cara = new FontFace(fuente.familia, `url(${fuente.archivo}) format("woff2")`);
        await cara.load();
        document.fonts.add(cara);
        return true;
      } catch {
        cargas.delete(fuente.id);
        return false;
      }
    })();
    cargas.set(fuente.id, carga);
  }
  return carga;
}
