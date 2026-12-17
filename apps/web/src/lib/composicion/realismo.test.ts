import { afterEach, describe, expect, it, vi } from "vitest";
import { colorContorno, colorTexto, componerZona, dibujarTexto } from "./canvas";
import { FUENTES, FUENTE_POR_DEFECTO, fuenteCss, resolverFuente } from "./fuentes";
import { mapasDeZona } from "./mapas";
import {
  CELDAS_MALLA,
  REPETICION_MALLA,
  alturasMalla,
  normalMalla,
  normalesDesdeAlturas,
} from "./tela";
import { sanearZona, zonas, zonasAfectadas, type KitVisualInput, type ZonaVisual } from "./zonas";

function ctxMock(anchoTexto = 100) {
  const orden: string[] = [];
  const ajustes: Record<string, unknown> = {};
  const ctx = new Proxy(
    {},
    {
      get: (_t, clave: string) =>
        clave === "measureText"
          ? () => ({ width: anchoTexto })
          : (...args: unknown[]) => {
              orden.push(`${clave}:${String(args[0])}`);
            },
      set: (_t, clave: string, valor) => {
        ajustes[clave] = valor;
        if (clave === "strokeStyle" || clave === "fillStyle")
          orden.push(`${clave}=${String(valor)}`);
        return true;
      },
    },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, orden, ajustes };
}
const estilo = {
  x: 500,
  y: 500,
  altoPx: 300,
  anchoMaxPx: 800,
  relleno: "#ffffff",
  contorno: "#ff0000",
  grosor: 10,
};

describe("Tipografías deportivas", () => {
  it("declara fuentes OFL con archivo y resuelve ids desconocidos a la de por defecto", () => {
    expect(FUENTES.length).toBeGreaterThanOrEqual(3);
    for (const f of FUENTES) expect(f.archivo).toMatch(/^\/fonts\/.+\.woff2$/);
    expect(new Set(FUENTES.map((f) => f.id)).size).toBe(FUENTES.length);
    expect(resolverFuente("no-existe").id).toBe(FUENTE_POR_DEFECTO);
    expect(resolverFuente(undefined).id).toBe(FUENTE_POR_DEFECTO);
    expect(fuenteCss("anton", 300.4)).toMatch(/^300px "Anton", /);
  });
});

describe("Texto con contorno", () => {
  it("dibuja primero el trazo exterior y encima el relleno", () => {
    const { ctx, orden, ajustes } = ctxMock();
    dibujarTexto(ctx, "10", estilo);
    expect(orden.indexOf("strokeText:10")).toBeGreaterThan(-1);
    expect(orden.indexOf("strokeText:10")).toBeLessThan(orden.indexOf("fillText:10"));
    expect(orden).toContain("strokeStyle=#ff0000");
    expect(orden.at(-2)).toBe("fillStyle=#ffffff");
    expect(ajustes.lineWidth).toBe(20); // 2 × grosor: el relleno tapa la mitad interior
    expect(ajustes.lineJoin).toBe("round");
  });
  it("sin grosor no traza contorno", () => {
    const { ctx, orden } = ctxMock();
    dibujarTexto(ctx, "10", { ...estilo, grosor: 0 });
    expect(orden.some((o) => o.startsWith("strokeText"))).toBe(false);
    expect(orden).toContain("fillText:10");
  });
  it("reduce el cuerpo si el texto no cabe, sin deformarlo", () => {
    const { ctx, ajustes } = ctxMock(2000);
    dibujarTexto(ctx, "ÁLVAREZ", estilo);
    const px = Number(/^(\d+)px/.exec(String(ajustes.font))![1]);
    expect(px).toBeLessThan(estilo.altoPx);
    expect(px).toBeGreaterThan(0);
  });
  it("elige relleno y contorno con contraste", () => {
    expect(colorTexto("#111111")).toBe("#ffffff");
    expect(colorTexto("#fafafa")).toBe("#101018");
    expect(colorContorno({ contorno: "#12ab34", vivos: "#000000" }, "#ffffff")).toBe("#12ab34");
    expect(colorContorno({ vivos: "#0000ff" }, "#ffffff")).toBe("#0000ff");
    // vivos igual al relleno: invierte para que el contorno exista
    expect(colorContorno({ vivos: "#ffffff" }, "#ffffff")).toBe("#101018");
    expect(colorContorno({ contorno: "rojo", vivos: "#ffffff" }, "#ffffff")).toBe("#101018");
  });
  it("si el contorno iguala al texto, el relleno usa el color de la prenda", () => {
    const { ctx, orden } = ctxMock();
    const canvas = {
      width: 2048,
      height: 2048,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
    componerZona(
      canvas,
      "camiseta.espalda",
      {
        color: "#b3122b",
        secundario: "#fff",
        vivos: "#14264f",
        patron: "solido",
        dorsal: "10",
        contorno: "#ffffff",
      },
      { path: {} as Path2D, bounds: { x: 0, y: 0, ancho: 2048, alto: 2048 } },
    );
    expect(orden).toContain("strokeStyle=#ffffff");
    expect(orden.filter((o) => o.startsWith("fillStyle=")).at(-1)).toBe("fillStyle=#b3122b");
  });
  it("componerZona pasa fuente, contorno y grosor configurados", () => {
    const { ctx, orden, ajustes } = ctxMock();
    const canvas = {
      width: 2048,
      height: 2048,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
    const zona: ZonaVisual = {
      color: "#112233",
      secundario: "#445566",
      vivos: "#ffffff",
      patron: "solido",
      dorsal: "10",
      fuente: "anton",
      contorno: "#ffcc00",
      grosorContorno: 0.01,
    };
    componerZona(canvas, "camiseta.espalda", zona, {
      path: {} as Path2D,
      bounds: { x: 0, y: 0, ancho: 2048, alto: 2048 },
    });
    expect(orden).toContain("strokeStyle=#ffcc00");
    expect(String(ajustes.font)).toContain("Anton");
  });
});

describe("Invalidación por estilo de texto", () => {
  const base: KitVisualInput = {
    camiseta: true,
    short: true,
    zonas: Object.fromEntries(
      zonas.map(({ id }) => [
        id,
        {
          color: "#112233",
          secundario: "#445566",
          vivos: "#ffffff",
          patron: "solido",
          ...(id === "camiseta.espalda" ? { dorsal: "10" } : {}),
        },
      ]),
    ),
  };
  it("cambiar fuente, contorno o grosor recompone solo la zona con texto", () => {
    for (const cambio of [
      { fuente: "anton" },
      { contorno: "#ff0000" },
      { grosorContorno: 0.012 },
    ]) {
      const siguiente = structuredClone(base);
      for (const z of Object.values(siguiente.zonas)) Object.assign(z, cambio);
      expect(zonasAfectadas(base, siguiente)).toEqual(["camiseta.espalda"]);
    }
  });
});

describe("Malla procedural de tela", () => {
  it("las normales son unitarias y apuntan hacia fuera", () => {
    const lado = 64;
    const n = normalMalla(lado, 4);
    for (let i = 0; i < lado * lado; i++) {
      const x = (n[i * 4]! / 255) * 2 - 1;
      const y = (n[i * 4 + 1]! / 255) * 2 - 1;
      const z = (n[i * 4 + 2]! / 255) * 2 - 1;
      expect(Math.hypot(x, y, z)).toBeGreaterThan(0.97);
      expect(Math.hypot(x, y, z)).toBeLessThan(1.03);
      expect(z).toBeGreaterThan(0);
      expect(n[i * 4 + 3]).toBe(255);
    }
  });
  it("es tileable: los bordes opuestos son contiguos en el campo de alturas", () => {
    const lado = 64;
    const h = alturasMalla(lado, CELDAS_MALLA);
    // Salto entre columnas vecinas dentro del tile vs. salto al envolver (última→primera).
    let interno = 0;
    let envuelto = 0;
    for (let y = 0; y < lado; y++) {
      interno = Math.max(interno, Math.abs(h[y * lado + 1]! - h[y * lado]!));
      envuelto = Math.max(envuelto, Math.abs(h[y * lado]! - h[y * lado + lado - 1]!));
    }
    expect(envuelto).toBeLessThanOrEqual(interno * 2 + 0.05);
    // El patrón se repite exactamente en el periodo de dos celdas.
    const celda = lado / CELDAS_MALLA;
    expect(h[3 * lado + 5]).toBeCloseTo(h[3 * lado + 5 + celda]!, 6);
  });
  it("una superficie plana da la normal (0,0,1)", () => {
    const plana = new Float32Array(16).fill(0.4);
    const n = normalesDesdeAlturas(plana, 4, 5);
    expect([n[0], n[1], n[2]]).toEqual([128, 128, 255]);
  });
  it("la celda real queda cerca de 2,6 mm", () => {
    // 0,6 UV/m ⇒ una unidad UV ≈ 1,667 m; REPETICION_MALLA tiles por unidad UV.
    const celdaMm = 1000 / (0.6 * REPETICION_MALLA) / CELDAS_MALLA;
    expect(celdaMm).toBeCloseTo(2.6, 1);
  });
});

describe("Mapas declarados por el atlas", () => {
  it("sin sección `mapas` o con formato inválido no devuelve nada", () => {
    for (const m of [undefined, null, 3, "x", [], {}])
      expect(mapasDeZona(m, "camiseta.frente", "Front")).toEqual({
        normal: undefined,
        ao: undefined,
        malla: undefined,
      });
  });
  it("resuelve por zona, malla o pieza, con prioridad a la más específica", () => {
    const mapas = {
      normal: { camiseta: "camiseta-n.webp", Front: "frente-n.webp", short: "short-n.webp" },
      ao: "ao.webp",
      malla: { archivo: "malla.png", repeticion: 90 },
    };
    expect(mapasDeZona(mapas, "camiseta.frente", "Front")).toEqual({
      normal: "/models/frente-n.webp",
      ao: "/models/ao.webp",
      malla: { url: "/models/malla.png", repeticion: 90 },
    });
    expect(mapasDeZona(mapas, "camiseta.espalda", "Back").normal).toBe("/models/camiseta-n.webp");
    expect(mapasDeZona(mapas, "short", "Short").normal).toBe("/models/short-n.webp");
  });
  it("rechaza URL absolutas y rutas con `..`", () => {
    const m = mapasDeZona(
      { normal: "https://x.test/n.png", ao: "../secreto.png", malla: "//cdn/m.png" },
      "short",
      "Short",
    );
    expect(m).toEqual({ normal: undefined, ao: undefined, malla: undefined });
  });
  it("ignora repetición no positiva", () => {
    expect(
      mapasDeZona({ malla: { archivo: "m.png", repeticion: -2 } }, "short", "Short").malla,
    ).toEqual({
      url: "/models/m.png",
      repeticion: undefined,
    });
  });
});

describe("Carga de tipografías", () => {
  const original = {
    document: globalThis.document,
    FontFace: (globalThis as { FontFace?: unknown }).FontFace,
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  async function modulo() {
    vi.resetModules();
    return import("./fuentes");
  }
  it("carga una vez por fuente y la registra en document.fonts", async () => {
    const add = vi.fn();
    const load = vi.fn(() => Promise.resolve(undefined));
    const FontFaceMock = vi.fn(function (_familia: string, _origen: string) {
      return { load };
    });
    vi.stubGlobal("document", { fonts: { add } });
    vi.stubGlobal("FontFace", FontFaceMock);
    const { cargarFuente } = await modulo();
    expect(await cargarFuente("anton")).toBe(true);
    expect(await cargarFuente("anton")).toBe(true);
    expect(FontFaceMock).toHaveBeenCalledTimes(1);
    expect(FontFaceMock.mock.calls[0]![1]).toContain("/fonts/Anton-Regular.woff2");
    expect(add).toHaveBeenCalledTimes(1);
  });
  it("si falla devuelve false sin lanzar y permite reintentar", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(undefined);
    vi.stubGlobal("document", { fonts: { add: vi.fn() } });
    vi.stubGlobal(
      "FontFace",
      vi.fn(function () {
        return { load };
      }),
    );
    const { cargarFuente } = await modulo();
    expect(await cargarFuente("bebas-neue")).toBe(false);
    expect(await cargarFuente("bebas-neue")).toBe(true);
  });
  it("en SSR (sin document ni FontFace) devuelve false y no toca el DOM", async () => {
    vi.stubGlobal("document", undefined);
    vi.stubGlobal("FontFace", undefined);
    const { cargarFuente } = await modulo();
    expect(await cargarFuente("anton")).toBe(false);
    void original;
  });
});

describe("Saneado de la capa de composición", () => {
  it("un color malformado usa un valor seguro y no produce NaN", () => {
    const z = sanearZona({
      color: "rojo",
      secundario: "#12",
      vivos: undefined as unknown as string,
      patron: "inventado" as never,
    });
    expect(z.color).toBe("#808080");
    expect(z.secundario).toBe("#808080");
    expect(z.vivos).toBe("#808080");
    expect(z.patron).toBe("solido");
    expect(colorTexto("rojo")).toMatch(/^#/);
    expect(colorContorno({ vivos: "zzz" }, "#ffffff")).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it("valida dorsal (1–2 dígitos), nombre (12 caracteres, sin controles) y grosor", () => {
    const base = {
      color: "#112233",
      secundario: "#112233",
      vivos: "#ffffff",
      patron: "solido",
    } as const;
    expect(sanearZona({ ...base, dorsal: "07" }).dorsal).toBe("07");
    expect(sanearZona({ ...base, dorsal: "100" }).dorsal).toBeUndefined();
    expect(sanearZona({ ...base, dorsal: "A1" }).dorsal).toBeUndefined();
    expect(sanearZona({ ...base, nombre: "  ÁLVAREZ\u0000‮  " }).nombre).toBe("ÁLVAREZ");
    expect(sanearZona({ ...base, nombre: "ABCDEFGHIJKLMNOP" }).nombre).toHaveLength(12);
    expect(sanearZona({ ...base, nombre: "   " }).nombre).toBeUndefined();
    expect(sanearZona({ ...base, grosorContorno: 5 }).grosorContorno).toBe(0.02);
    expect(sanearZona({ ...base, grosorContorno: NaN }).grosorContorno).toBeUndefined();
    expect(sanearZona({ ...base, contorno: "mal" }).contorno).toBeUndefined();
  });
  it("componerZona no revienta con colores inválidos", () => {
    const { ctx, orden } = ctxMock();
    const canvas = {
      width: 2048,
      height: 2048,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
    expect(() =>
      componerZona(
        canvas,
        "camiseta.espalda",
        { color: "x", secundario: "y", vivos: "z", patron: "franjas", dorsal: "10" },
        { path: {} as Path2D, bounds: { x: 0, y: 0, ancho: 2048, alto: 2048 } },
      ),
    ).not.toThrow();
    expect(orden.some((o) => o.includes("NaN"))).toBe(false);
  });
});
