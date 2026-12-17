import { afterEach, describe, expect, it, vi } from "vitest";
import { cargarMascaras, componerZona, construirMascara, type MascaraZona } from "./canvas";
import { cargarImagen, prepararLogo, validarFirmaLogo, validarLogo } from "./imagenes";
import { zonas, zonasAfectadas, type KitVisualInput, type ZonaVisual } from "./zonas";

afterEach(() => vi.unstubAllGlobals());
const visual: ZonaVisual = {
  color: "#112233",
  secundario: "#ff9900",
  vivos: "#ffffff",
  patron: "franjas",
};
const mascara: MascaraZona = {
  path: {} as Path2D,
  bounds: { x: 50, y: 60, ancho: 1900, alto: 1800 },
};
function canvasMock() {
  const ops: Record<string, ReturnType<typeof vi.fn>> = {};
  const ctx = new Proxy(
    {},
    { get: (_t, clave) => (ops[String(clave)] ??= vi.fn()), set: () => true },
  );
  return {
    canvas: { width: 2048, height: 2048, getContext: () => ctx } as unknown as HTMLCanvasElement,
    ops,
  };
}
function documento(nodo: { getAttribute: () => string | null } | null, localName = "svg") {
  return {
    documentElement: { localName },
    querySelector: () => null,
    getElementById: () => nodo,
  } as unknown as Document;
}

describe("Regresiones de superficie e impresiones", () => {
  it.each(["short", "camiseta.frente", "camiseta.espalda"])(
    "%s cubre bounds UV fuera del imprimible con franjas",
    (id) => {
      const { canvas, ops } = canvasMock();
      componerZona(canvas, id, visual, mascara);
      expect(ops.translate!.mock.calls[0]).toEqual([50, 60]);
      expect(ops.scale!.mock.calls[0]).toEqual([1900 / 512, 1800 / 512]);
      expect(ops.rect!.mock.calls).toContainEqual([0, 0, 512, 512]);
      expect(ops.clip!.mock.calls[0]).toEqual([mascara.path, "evenodd"]);
      // El último trazo alcanza el extremo derecho del dominio completo, no la primera pierna.
      expect(ops.fillRect!.mock.calls.some((c) => Number(c[0]) > 450 && c[3] === 512)).toBe(true);
    },
  );
  it.each(["short", "camiseta.frente", "camiseta.manga_izquierda"])(
    "esports usa el dominio UV de %s",
    (id) => {
      const { canvas, ops } = canvasMock();
      componerZona(canvas, id, { ...visual, patron: "esports" }, mascara);
      expect(ops.scale!.mock.calls[0]).toEqual([1900 / 512, 1800 / 512]);
      expect(ops.stroke!.mock.calls.length).toBeGreaterThan(0);
      expect(ops.lineTo!.mock.calls.length).toBeGreaterThan(0);
    },
  );
  it("recorta logo y sponsor al imprimible y conserva su proporción", () => {
    const { canvas, ops } = canvasMock();
    const logo = { width: 80, height: 40 } as HTMLCanvasElement;
    const sponsor = { width: 100, height: 25 } as HTMLCanvasElement;
    componerZona(
      canvas,
      "camiseta.frente",
      { ...visual, logo: "blob:logo", sponsor: "blob:sponsor" },
      mascara,
      { "blob:logo": logo, "blob:sponsor": sponsor },
    );
    expect(ops.drawImage!.mock.calls).toHaveLength(2);
    const [l, s] = ops.drawImage!.mock.calls;
    expect(Number(l![3]) / Number(l![4])).toBe(2);
    expect(Number(s![3]) / Number(s![4])).toBe(4);
    expect(ops.clip!.mock.calls).toHaveLength(3); // superficie, patrón y área imprimible
  });
  it("invalida varias zonas a la vez por patrón y color, sin tocar el short", () => {
    const anterior: KitVisualInput = {
      camiseta: true,
      short: true,
      zonas: Object.fromEntries(zonas.map(({ id }) => [id, { ...visual }])),
    };
    const siguiente = structuredClone(anterior);
    siguiente.zonas["camiseta.frente"]!.patron = "esports";
    siguiente.zonas["camiseta.espalda"]!.color = "#ff0000";
    siguiente.zonas["camiseta.manga_izquierda"]!.color = "#ff0000";
    expect(zonasAfectadas(anterior, siguiente).sort()).toEqual([
      "camiseta.espalda",
      "camiseta.frente",
      "camiseta.manga_izquierda",
    ]);
  });
});

describe("Máscaras diagnosticables", () => {
  it("extrae bounds del polígono completo", () => {
    vi.stubGlobal("Path2D", class {});
    expect(
      construirMascara(
        documento({ getAttribute: () => "M 5,10 L 2000,10 L 2000,1900 Z" }),
        "Short",
        "short.svg",
      ).bounds,
    ).toEqual({ x: 5, y: 10, ancho: 1995, alto: 1890 });
  });
  it("informa SVG, nodo y atributo ausentes con contexto", () => {
    expect(() => construirMascara(documento(null, "html"), "Front", "camiseta.svg")).toThrow(
      "SVG de máscara inválido: camiseta.svg#Front",
    );
    expect(() => construirMascara(documento(null), "Front", "camiseta.svg")).toThrow(
      "Falta el nodo de máscara: camiseta.svg#Front",
    );
    expect(() =>
      construirMascara(documento({ getAttribute: () => null }), "Front", "camiseta.svg"),
    ).toThrow("Falta el atributo d de máscara: camiseta.svg#Front");
  });
  it("un SVG no descargable identifica el archivo y permite reintentar", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    vi.stubGlobal("fetch", fetch);
    await expect(cargarMascaras()).rejects.toThrow("/models/camiseta-mascara.svg: HTTP 404");
    await expect(cargarMascaras()).rejects.toThrow("HTTP 404");
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});

describe("Logos acotados", () => {
  it("rechaza formatos, tamaño y firma incompatibles antes de decodificar", async () => {
    expect(validarLogo({ type: "image/svg+xml", size: 10 })).toContain("Formato");
    expect(validarLogo({ type: "image/png", size: 5_000_001 })).toContain("5 MB");
    await expect(
      validarFirmaLogo(new File(["no png"], "falso.png", { type: "image/png" })),
    ).rejects.toThrow("contenido");
  });
  it.each(["blob:logo", "data:image/png;base64,AA==", "https://ejemplo.test/logo.png"])(
    "muestra un error de carga y solo usa CORS para HTTP: %s",
    async (url) => {
      const imagen = {
        src: "",
        crossOrigin: "",
        decode: vi.fn().mockRejectedValue(new Error("decode")),
      };
      vi.stubGlobal(
        "Image",
        class {
          constructor() {
            return imagen;
          }
        },
      );
      await expect(cargarImagen(url)).rejects.toThrow("Logo o sponsor no disponible");
      expect(imagen.crossOrigin).toBe(url.startsWith("https:") ? "anonymous" : "");
    },
  );
  it("rechaza más de 4096 px y reduce un bitmap válido antes de componer", async () => {
    const imagen = {
      naturalWidth: 5000,
      naturalHeight: 1000,
      decode: vi.fn().mockResolvedValue(undefined),
      src: "",
    };
    vi.stubGlobal(
      "Image",
      class {
        constructor() {
          return imagen;
        }
      },
    );
    await expect(cargarImagen("blob:grande")).rejects.toThrow("4096");
    imagen.naturalWidth = 4096;
    imagen.naturalHeight = 2048;
    const { canvas, ops } = canvasMock();
    vi.stubGlobal("document", { createElement: () => canvas });
    const preparado = await cargarImagen("blob:valido");
    expect([preparado.width, preparado.height]).toEqual([1024, 512]);
    expect(ops.drawImage).toHaveBeenCalledWith(imagen, 0, 0, 1024, 512);
  });
  it("revoca el URL temporal incluso si falla la decodificación", async () => {
    const revoke = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:temporal", revokeObjectURL: revoke });
    vi.stubGlobal(
      "Image",
      class {
        decode() {
          return Promise.reject(new Error("rota"));
        }
      },
    );
    const png = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], "logo.png", {
      type: "image/png",
    });
    await expect(prepararLogo(png)).rejects.toThrow("no disponible");
    expect(revoke).toHaveBeenCalledWith("blob:temporal");
  });
});
