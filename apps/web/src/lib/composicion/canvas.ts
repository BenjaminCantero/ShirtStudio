import { drawPattern, drawEsportsTorso, drawEsportsSleeve } from "./patrones";
import { TAMANO, zonas, posicionTexto, type ZonaId, type ZonaVisual } from "./zonas";

export interface MascaraZona {
  path: Path2D;
  bounds: { x: number; y: number; ancho: number; alto: number };
}

/** Los SVG del atlas contienen polígonos absolutos M/L/Z, sin curvas. */
export function construirMascara(documento: Document, malla: string, archivo: string): MascaraZona {
  const detalle = `${archivo}#${malla}`;
  if (documento.documentElement?.localName !== "svg" || documento.querySelector("parsererror"))
    throw new Error(`SVG de máscara inválido: ${detalle}`);
  const nodo = documento.getElementById(malla);
  if (!nodo) throw new Error(`Falta el nodo de máscara: ${detalle}`);
  const d = nodo.getAttribute("d");
  if (!d?.trim()) throw new Error(`Falta el atributo d de máscara: ${detalle}`);
  const numeros = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  if (
    d.replace(/-?\d+(?:\.\d+)?/g, "").replace(/[MLZ,\s]/g, "") ||
    numeros.length < 6 ||
    numeros.length % 2
  )
    throw new Error(`Polígono UV no admitido: ${detalle}`);
  const xs = numeros.filter((_n, i) => i % 2 === 0);
  const ys = numeros.filter((_n, i) => i % 2 === 1);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  const ancho = Math.max(...xs) - x,
    alto = Math.max(...ys) - y;
  if (ancho <= 0 || alto <= 0) throw new Error(`Máscara vacía: ${detalle}`);
  return { path: new Path2D(d), bounds: { x, y, ancho, alto } };
}

async function leerMascaras() {
  const documentos = await Promise.all(
    ["camiseta", "short"].map(async (pieza) => {
      const archivo = `/models/${pieza}-mascara.svg`;
      const respuesta = await fetch(archivo).catch((cause: unknown) => {
        throw new Error(`No se pudo descargar la máscara ${archivo}`, { cause });
      });
      if (!respuesta.ok) throw new Error(`No se pudo cargar ${archivo}: HTTP ${respuesta.status}`);
      return {
        archivo,
        documento: new DOMParser().parseFromString(await respuesta.text(), "image/svg+xml"),
      };
    }),
  );
  return Object.fromEntries(
    zonas.map(({ id, malla }) => {
      const { archivo, documento } = documentos[id === "short" ? 1 : 0]!;
      return [id, construirMascara(documento, malla, archivo)];
    }),
  );
}

let mascaras: ReturnType<typeof leerMascaras> | undefined;
export function cargarMascaras() {
  return (mascaras ??= leerMascaras().catch((error: unknown) => {
    mascaras = undefined;
    throw error;
  }));
}

export function componerZona(
  canvas: HTMLCanvasElement,
  id: ZonaId,
  entrada: ZonaVisual,
  mascara: MascaraZona,
  imagenes: Record<string, CanvasImageSource & { width: number; height: number }> = {},
) {
  if (canvas.width !== TAMANO) canvas.width = TAMANO;
  if (canvas.height !== TAMANO) canvas.height = TAMANO;
  // La textura se copia a WebGL tras cada edición: evita una lectura GPU→CPU implícita.
  const ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false });
  if (!ctx) throw new Error("Canvas 2D no disponible");
  ctx.clearRect(0, 0, TAMANO, TAMANO);
  ctx.fillStyle = entrada.color;
  ctx.fillRect(0, 0, TAMANO, TAMANO);
  ctx.save();
  ctx.clip(mascara.path, "evenodd");
  ctx.fillStyle = entrada.color;
  ctx.fillRect(0, 0, TAMANO, TAMANO);
  const espalda = id === "camiseta.espalda";
  // El patrón usa la superficie completa; el imprimible solo afecta texto e imágenes.
  const area = posicionTexto(id, 0, 0);
  const { x, y, ancho, alto } = mascara.bounds;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(ancho / 512, alto / 512);
  drawPattern(ctx, 0, 0, 512, 512, entrada.patron, entrada.secundario, entrada.vivos);
  if (entrada.patron === "esports") {
    if (id.includes("manga")) {
      ctx.translate(0, -512);
      drawEsportsSleeve(ctx, entrada.vivos);
    } else drawEsportsTorso(ctx, 0, espalda, entrada.secundario, entrada.vivos);
  }
  ctx.restore();
  if (area) {
    ctx.beginPath();
    ctx.rect(area.x, area.y, area.ancho, area.alto);
    ctx.clip();
    const rgb = parseInt(entrada.color.slice(1), 16);
    const brillo = ((rgb >> 16) * 299 + ((rgb >> 8) & 255) * 587 + (rgb & 255) * 114) / 1000;
    ctx.fillStyle = brillo > 145 ? "#101018" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const texto = (valor: string | undefined, y: number, alto: number) => {
      if (!valor) return;
      ctx.font = `800 ${alto * area.alto}px sans-serif`;
      ctx.fillText(valor, area.x + area.ancho / 2, area.y + area.alto * y, area.ancho * 0.95);
    };
    texto(entrada.nombre, 0.16, 0.13);
    texto(entrada.dorsal, espalda ? 0.58 : 0.65, espalda ? 0.65 : 0.25);
    for (const [url, px, py, ancho] of [
      [entrada.logo, 0.15, 0.15, 0.22],
      [entrada.sponsor, 0.5, 0.45, 0.7],
    ] as const) {
      const img = url && imagenes[url];
      if (img) {
        const width = area.ancho * ancho;
        const height = (width * img.height) / img.width;
        ctx.drawImage(
          img,
          area.x + area.ancho * px - width / 2,
          area.y + area.alto * py - height / 2,
          width,
          height,
        );
      }
    }
  }
  ctx.restore();
}
