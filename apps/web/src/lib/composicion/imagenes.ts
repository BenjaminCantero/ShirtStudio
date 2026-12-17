export const MAX_BYTES_LOGO = 5_000_000;
export const MAX_LADO_LOGO = 4096;
export const LADO_COMPOSICION = 1024;

export function validarLogo(file: Pick<File, "type" | "size">): string | null {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    return "Formato no admitido. Sube PNG, JPEG o WebP.";
  if (file.size > MAX_BYTES_LOGO) return "El archivo pesa más de 5 MB.";
  return null;
}

export async function validarFirmaLogo(file: File) {
  const error = validarLogo(file);
  if (error) throw new Error(error);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const empieza = (firma: number[], offset = 0) => firma.every((b, i) => bytes[offset + i] === b);
  const correcto =
    file.type === "image/png"
      ? empieza([137, 80, 78, 71, 13, 10, 26, 10])
      : file.type === "image/jpeg"
        ? empieza([255, 216, 255])
        : empieza([82, 73, 70, 70]) && empieza([87, 69, 66, 80], 8);
  if (!correcto) throw new Error("El contenido del archivo no coincide con PNG, JPEG o WebP.");
}

/** Decodifica una vez y entrega al compositor un bitmap de como máximo 1024 px. */
export async function cargarImagen(url: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  if (/^https?:/i.test(url)) img.crossOrigin = "anonymous";
  img.src = url;
  try {
    await img.decode();
  } catch (cause) {
    throw new Error("Logo o sponsor no disponible. Sustituye la imagen.", { cause });
  }
  if (!img.naturalWidth || !img.naturalHeight) throw new Error("La imagen está vacía.");
  if (Math.max(img.naturalWidth, img.naturalHeight) > MAX_LADO_LOGO)
    throw new Error("La imagen supera 4096 px por lado.");
  const escala = Math.min(1, LADO_COMPOSICION / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar la imagen.");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** La URL del archivo original vive solo durante validación/reescalado. */
export async function prepararLogo(file: File): Promise<Blob> {
  await validarFirmaLogo(file);
  const url = URL.createObjectURL(file);
  try {
    const canvas = await cargarImagen(url);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo reducir el logo."))),
        "image/png",
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
