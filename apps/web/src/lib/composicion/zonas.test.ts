import { describe, expect, it, vi } from "vitest";
import { posicionTexto, TAMANO, zonas, zonasAfectadas, type KitVisualInput } from "./zonas";
import { componerZona } from "./canvas";

const entrada: KitVisualInput = {
  camiseta: true,
  short: true,
  zonas: Object.fromEntries(
    zonas.map(({ id }) => [
      id,
      { color: "#112233", secundario: "#445566", vivos: "#ffffff", patron: "solido" },
    ]),
  ),
};

describe("Composición por zona", () => {
  it("un cambio de dorsal solo invalida la espalda", () => {
    const siguiente = structuredClone(entrada);
    siguiente.zonas["camiseta.espalda"]!.dorsal = "07";
    expect(zonasAfectadas(entrada, siguiente)).toEqual(["camiseta.espalda"]);
    expect(zonasAfectadas(siguiente, structuredClone(siguiente))).toEqual([]);
  });
  it("cambiar el color del short no recompone la camiseta", () => {
    const siguiente = structuredClone(entrada);
    siguiente.zonas.short!.color = "#ff0000";
    expect(zonasAfectadas(entrada, siguiente)).toEqual(["short"]);
  });
  it("conserva U creciente y la orientación de lectura en ambas caras", () => {
    for (const id of ["camiseta.frente", "camiseta.espalda"]) {
      const izquierda = posicionTexto(id, 0, 0)!;
      const derecha = posicionTexto(id, 1, 1)!;
      expect(derecha.x).toBeGreaterThan(izquierda.x);
      expect(derecha.y).toBeGreaterThan(izquierda.y);
      expect(izquierda.escalaX).toBe(1);
    }
  });
  it("produce canvas de 2048 y escribe el texto sin escala negativa ni truncado", () => {
    const operaciones: Record<string, ReturnType<typeof vi.fn>> = {};
    const ctx = new Proxy(
      {},
      { get: (_t, clave) => (operaciones[String(clave)] ??= vi.fn()), set: () => true },
    );
    operaciones.measureText = vi.fn(() => ({ width: 100 }));
    const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
    componerZona(
      canvas,
      "camiseta.espalda",
      { ...entrada.zonas["camiseta.espalda"]!, nombre: "ÁLVAREZ", dorsal: "07" },
      { path: {} as Path2D, bounds: { x: 0, y: 0, ancho: 2048, alto: 2048 } },
    );
    expect([canvas.width, canvas.height]).toEqual([TAMANO, TAMANO]);
    expect(operaciones.fillText!.mock.calls.map((c) => c[0] as unknown)).toEqual(["ÁLVAREZ", "07"]);
    expect(
      operaciones
        .scale!.mock.calls.flat()
        .every((valor: unknown) => typeof valor === "number" && valor > 0),
    ).toBe(true);
  });
  it("el dorsal de short se coloca una vez en la primera isla imprimible", () => {
    const posicion = posicionTexto("short", 0.5, 0.5)!;
    expect(posicion.x / TAMANO).toBeCloseTo(0.166);
    expect(posicion.y / TAMANO).toBeCloseTo(0.811);
    expect(posicionTexto("camiseta.cuello", 0.5, 0.5)).toBeNull();
  });
});
