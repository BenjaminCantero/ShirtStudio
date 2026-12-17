import { afterEach, describe, expect, it, vi } from "vitest";
import { MeshPhysicalMaterial, Object3D, Mesh, BoxGeometry, type Texture } from "three";
import { ErrorVisor } from "./ErrorVisor";
import { calcularAnclas } from "./anclas";
import {
  LIMITES_MAPA,
  aplicarMapasAtlas,
  cargarMapa,
  crearMaterialTela,
  liberarMaterialTela,
  usosTileActivos,
} from "./materialTela";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ErrorVisor: cualquier fallo 3D activa el fallback", () => {
  it("getDerivedStateFromError marca el error y componentDidCatch avisa al editor", () => {
    expect(ErrorVisor.getDerivedStateFromError()).toEqual({ error: true });
    const onError = vi.fn();
    const visor = new ErrorVisor({ children: null, onError });
    const fallo = new Error("fallo de render tras montar");
    visor.componentDidCatch(fallo);
    expect(onError).toHaveBeenCalledExactlyOnceWith(fallo);
  });
  it("sin onError no lanza", () => {
    expect(() =>
      new ErrorVisor({ children: null }).componentDidCatch(new Error("x")),
    ).not.toThrow();
  });
  it("tras el error renderiza el aviso con role=alert", () => {
    const visor = new ErrorVisor({ children: null });
    visor.state = { error: true };
    const nodo = visor.render() as { type: string; props: { role: string } };
    expect(nodo.type).toBe("p");
    expect(nodo.props.role).toBe("alert");
  });
});

function respuesta(bytes: number, extra: Record<string, string> = {}) {
  return {
    ok: true,
    status: 200,
    headers: { get: (k: string) => extra[k.toLowerCase()] ?? null },
    blob: () => Promise.resolve({ size: bytes } as Blob),
  };
}
const bitmap = (w = 256, h = 256) => ({ width: w, height: h, close: vi.fn() });

describe("Carga de mapas del atlas", () => {
  it("acepta un mapa dentro de los límites y lo deja como dato (sin sRGB ni flipY)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(1000))),
    );
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve(bitmap())),
    );
    const t = await cargarMapa("/models/n.webp");
    expect(t.flipY).toBe(false);
    expect(t.colorSpace).toBe("");
  });
  it("rechaza respuestas HTTP de error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ...respuesta(0), ok: false, status: 404 })),
    );
    await expect(cargarMapa("/models/n.webp")).rejects.toThrow("HTTP 404");
  });
  it("rechaza por peso declarado y por peso real", async () => {
    const grande = LIMITES_MAPA.bytes + 1;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(10, { "content-length": String(grande) }))),
    );
    await expect(cargarMapa("/a")).rejects.toThrow("excede el límite");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(grande))),
    );
    await expect(cargarMapa("/b")).rejects.toThrow("excede el límite");
  });
  it("rechaza dimensiones por encima del límite y libera el bitmap", async () => {
    const b = bitmap(LIMITES_MAPA.lado + 1, 64);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(10))),
    );
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve(b)),
    );
    await expect(cargarMapa("/c")).rejects.toThrow("excede");
    expect(b.close).toHaveBeenCalled();
  });
  it("aborta la descarga al agotarse el tiempo", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_u: string, { signal }: { signal: AbortSignal }) =>
          new Promise((_r, rechazar) =>
            signal.addEventListener("abort", () => rechazar(new Error("abortado"))),
          ),
      ),
    );
    const p = cargarMapa("/lento");
    const comprobado = expect(p).rejects.toThrow("abortado");
    await vi.advanceTimersByTimeAsync(LIMITES_MAPA.ms + 1);
    await comprobado;
    vi.useRealTimers();
  });

  it("aplica normal/AO declarados y, si fallan, conserva la malla procedural", async () => {
    const material = crearMaterialTela();
    const procedural = material.normalMap;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(10))),
    );
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve(bitmap())),
    );
    const mapas = { normal: "n.webp", ao: "ao.webp" };
    const cargadas = await aplicarMapasAtlas(material, mapas, "camiseta.frente", "Front");
    expect(cargadas).toHaveLength(2);
    expect(material.normalMap).not.toBe(procedural);
    expect(material.aoMap).not.toBeNull();
    expect(material.bumpMap).not.toBeNull(); // malla procedural baja a relieve fino

    const material2 = crearMaterialTela();
    const procedural2 = material2.normalMap;
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ...respuesta(0), ok: false, status: 500 })),
    );
    expect(await aplicarMapasAtlas(material2, mapas, "camiseta.frente", "Front")).toEqual([]);
    expect(material2.normalMap).toBe(procedural2);
    expect(material2.aoMap).toBeNull();
    liberarMaterialTela(material);
    liberarMaterialTela(material2);
  });
  it("combina el normal horneado con la malla del atlas como normal de detalle", async () => {
    const material = crearMaterialTela();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(respuesta(10))),
    );
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve(bitmap())),
    );
    const mapas = {
      normal: "n.webp",
      malla: { archivo: "m.webp", repeticion: 166.67 },
    };
    const cargadas = await aplicarMapasAtlas(material, mapas, "camiseta.frente", "Front");
    expect(cargadas).toHaveLength(2);
    const detalle = material.userData.detalle as { textura: Texture; repeticion: number };
    expect(detalle.repeticion).toBe(166.67);
    expect(cargadas).toContain(detalle.textura);
    expect(material.normalMap).not.toBe(detalle.textura); // los pliegues siguen en normalMap
    expect(material.bumpMap).toBeNull();
    // El shader recibe el muestreo del detalle sobre las mismas UV.
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      fragmentShader: "void main() {\n  mapN.xy *= normalScale;\n}",
    };
    material.onBeforeCompile(shader as never, undefined as never);
    expect(shader.uniforms.detalleMap?.value).toBe(detalle.textura);
    expect(shader.fragmentShader).toContain("detalleMap, vNormalMapUv * detalleRepeticion");
    // Un chunk que no encaja deja el shader intacto.
    const intacto = { uniforms: {}, fragmentShader: "void main() {}" };
    material.onBeforeCompile(intacto as never, undefined as never);
    expect(intacto.fragmentShader).toBe("void main() {}");
    liberarMaterialTela(material);
  });
  it("sin sección mapas no pide nada", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const material = crearMaterialTela();
    expect(await aplicarMapasAtlas(material, undefined, "short", "Short")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    liberarMaterialTela(material);
  });
  it("descarta un mapa que llega después de liberar el material", async () => {
    const material = crearMaterialTela();
    let resolver!: (r: unknown) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((r) => (resolver = r))),
    );
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve(bitmap())),
    );
    const p = aplicarMapasAtlas(material, { normal: "n.webp" }, "short", "Short");
    liberarMaterialTela(material);
    resolver(respuesta(10));
    expect(await p).toEqual([]);
  });
});

describe("Tile procedural compartido", () => {
  it("se libera al soltar el último material y liberar dos veces no desbalancea", () => {
    const base = usosTileActivos();
    const a = crearMaterialTela();
    const b = crearMaterialTela();
    expect(usosTileActivos()).toBe(base + 2);
    liberarMaterialTela(a);
    liberarMaterialTela(a);
    expect(usosTileActivos()).toBe(base + 1);
    liberarMaterialTela(b);
    expect(usosTileActivos()).toBe(base);
    expect(a).toBeInstanceOf(MeshPhysicalMaterial);
  });
});

describe("Anclas de los marcadores de zona", () => {
  it("devuelve null si faltan Front/Back y calcula puntos sobre la superficie si existen", () => {
    expect(calcularAnclas(new Object3D())).toBeNull();
    const raiz = new Object3D();
    const frente = new Mesh(new BoxGeometry(0.5, 0.7, 0.1));
    frente.name = "Front";
    frente.position.set(0, 1, 0.1);
    const espalda = new Mesh(new BoxGeometry(0.5, 0.7, 0.1));
    espalda.name = "Back";
    espalda.position.set(0, 1, -0.1);
    raiz.add(frente, espalda);
    raiz.updateMatrixWorld(true);
    const a = calcularAnclas(raiz)!;
    expect(a.escudo.x).toBeLessThan(0);
    expect(a.escudo.z).toBeGreaterThan(0.1);
    expect(a.dorsal.z).toBeLessThan(-0.1);
    expect(a.escudo.y).toBeGreaterThan(a.dorsal.y);
  });
});
