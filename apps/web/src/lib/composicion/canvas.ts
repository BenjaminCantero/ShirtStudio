import { drawPattern, drawEsportsTorso, drawEsportsSleeve } from "./patrones";
import { TAMANO, zonas, posicionTexto, type ZonaId, type ZonaVisual } from "./zonas";

async function leerMascaras() {
  const documentos = await Promise.all(
    ["camiseta", "short"].map(async (pieza) => {
      const respuesta = await fetch(`/models/${pieza}-mascara.svg`);
      if (!respuesta.ok) throw new Error("No se pudo cargar la máscara del kit");
      return new DOMParser().parseFromString(await respuesta.text(), "image/svg+xml");
    }),
  );
  return Object.fromEntries(
    zonas.map(({ id, malla }) => [
      id,
      new Path2D(documentos[id === "short" ? 1 : 0]!.getElementById(malla)!.getAttribute("d")!),
    ]),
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
  mascara: Path2D,
  imagenes: Record<string, HTMLImageElement> = {},
) {
  if (canvas.width !== TAMANO) canvas.width = TAMANO;
  if (canvas.height !== TAMANO) canvas.height = TAMANO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  ctx.clearRect(0, 0, TAMANO, TAMANO);
  ctx.fillStyle = entrada.color;
  ctx.fillRect(0, 0, TAMANO, TAMANO);
  ctx.save();
  ctx.clip(mascara, "evenodd");
  ctx.fillStyle = entrada.color;
  ctx.fillRect(0, 0, TAMANO, TAMANO);
  const espalda = id === "camiseta.espalda";
  // Los algoritmos originales operan en paneles de 512 px; se normalizan al atlas.
  const area = posicionTexto(id, 0, 0);
  const x = area ? area.x - area.ancho * 0.35 : 0;
  const y = area ? area.y - area.alto * 0.25 : 0;
  const w = area ? area.ancho * 1.7 : TAMANO;
  const h = area ? area.alto * 1.6 : TAMANO;
  drawPattern(ctx, x, y, w, h, entrada.patron, entrada.secundario, entrada.vivos);
  if (entrada.patron === "esports") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 512, h / 512);
    if (id.includes("manga")) {
      ctx.translate(0, -512);
      drawEsportsSleeve(ctx, entrada.vivos);
    } else drawEsportsTorso(ctx, 0, espalda, entrada.secundario, entrada.vivos);
    ctx.restore();
  }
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
