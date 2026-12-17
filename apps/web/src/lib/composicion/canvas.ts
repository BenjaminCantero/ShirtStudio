import { drawPattern, drawEsportsTorso, drawEsportsSleeve } from "./patrones";
import { fuenteCss } from "./fuentes";
import {
  TAMANO,
  colorSeguro,
  sanearZona,
  zonas,
  posicionTexto,
  type ZonaId,
  type ZonaVisual,
} from "./zonas";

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

export const GROSOR_POR_DEFECTO = 0.005;

function luminosidad(hex: string) {
  const rgb = parseInt(colorSeguro(hex, "#808080").slice(1), 16);
  return ((rgb >> 16) * 299 + ((rgb >> 8) & 255) * 587 + (rgb & 255) * 114) / 1000;
}
/** Texto legible sobre el color base: blanco sobre oscuro, tinta sobre claro. */
export function colorTexto(base: string) {
  return luminosidad(base) > 145 ? "#101018" : "#ffffff";
}
/** Contorno explícito, o el color de vivos si contrasta con el relleno; si no, su inverso. */
export function colorContorno(entrada: Pick<ZonaVisual, "contorno" | "vivos">, relleno: string) {
  if (entrada.contorno && /^#[0-9a-f]{6}$/i.test(entrada.contorno)) return entrada.contorno;
  const vivos = colorSeguro(entrada.vivos);
  return Math.abs(luminosidad(vivos) - luminosidad(relleno)) > 60
    ? vivos
    : relleno === "#ffffff"
      ? "#101018"
      : "#ffffff";
}

interface EstiloTexto {
  x: number;
  y: number;
  altoPx: number;
  anchoMaxPx: number;
  fuente?: string;
  relleno: string;
  contorno: string;
  /** Grosor total del contorno en px del lienzo; 0 lo desactiva. */
  grosor: number;
}
/**
 * Texto centrado con contorno exterior: el trazo se dibuja primero (ancho 2×grosor, uniones
 * redondeadas) y el relleno encima, así el contorno nunca estrecha los glifos.
 */
export function dibujarTexto(ctx: CanvasRenderingContext2D, valor: string, e: EstiloTexto) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.font = fuenteCss(e.fuente, e.altoPx);
  // Las fuentes condensadas necesitan algo de aire entre letras para leerse a distancia.
  if ("letterSpacing" in ctx) ctx.letterSpacing = valor.length > 2 ? `${e.altoPx * 0.04}px` : "0px";
  // Encaja en el ancho disponible sin deformar: reduce el cuerpo, no estira.
  const ancho = ctx.measureText(valor).width + e.grosor * 2;
  if (ancho > e.anchoMaxPx) {
    ctx.font = fuenteCss(e.fuente, (e.altoPx * e.anchoMaxPx) / ancho);
    if ("letterSpacing" in ctx)
      ctx.letterSpacing =
        valor.length > 2 ? `${e.altoPx * 0.04 * (e.anchoMaxPx / ancho)}px` : "0px";
  }
  if (e.grosor > 0) {
    ctx.lineWidth = e.grosor * 2;
    ctx.strokeStyle = e.contorno;
    ctx.strokeText(valor, e.x, e.y);
  }
  ctx.fillStyle = e.relleno;
  ctx.fillText(valor, e.x, e.y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

export function componerZona(
  canvas: HTMLCanvasElement,
  id: ZonaId,
  entradaCruda: ZonaVisual,
  mascara: MascaraZona,
  imagenes: Record<string, CanvasImageSource & { width: number; height: number }> = {},
) {
  const entrada = sanearZona(entradaCruda);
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
    const base = colorTexto(entrada.color);
    const contorno = colorContorno(entrada, base);
    // Contorno del mismo tono que el texto: el interior «se vacía» con el color de la prenda
    // (estilo camiseta oficial: cifra del color del cuerpo con filete de contraste).
    const relleno = Math.abs(luminosidad(contorno) - luminosidad(base)) < 40 ? entrada.color : base;
    const grosor =
      Math.min(0.02, Math.max(0, entrada.grosorContorno ?? GROSOR_POR_DEFECTO)) * TAMANO;
    const texto = (valor: string | undefined, y: number, alto: number) =>
      valor &&
      dibujarTexto(ctx, valor, {
        x: area.x + area.ancho / 2,
        y: area.y + area.alto * y,
        altoPx: alto * area.alto,
        anchoMaxPx: area.ancho * 0.95,
        fuente: entrada.fuente,
        relleno,
        contorno,
        grosor,
      });
    texto(entrada.nombre, 0.15, 0.15);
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
