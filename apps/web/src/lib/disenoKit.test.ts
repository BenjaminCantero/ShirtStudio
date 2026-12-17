import { SEED_TEMPLATES, validateKitDesign } from "@shirtstudio/shared";
import { describe, expect, it } from "vitest";
import type { Diseno } from "@/components/editor/useDisenoEditor";
import { disenoAKit, kitADiseno, plantillaDeKit, plantillaMeta } from "./disenoKit";
import { PLANTILLAS, plantillaPorSlug } from "./plantillas";

const conjunto = plantillaPorSlug("conjunto-franjas")!;
const editado: Diseno = {
  colores: { cuerpo: "#ff0000", mangas: "#00ff00", vivos: "#0000ff", short: "#123456" },
  patron: "franjas",
  numero: "07",
  nombre: "ÁLVAREZ",
  fuente: "anton",
  contorno: "#ffffff",
  grosorContorno: 0.012,
};

describe("catálogo seed compartido", () => {
  it("coincide con PLANTILLAS de web (slug, tipo y colores iniciales)", () => {
    expect(SEED_TEMPLATES.map((s) => s.slug)).toEqual(PLANTILLAS.map((p) => p.slug));
    PLANTILLAS.forEach((p, i) => {
      const pieces = SEED_TEMPLATES[i]!.template.pieces;
      expect(pieces.some((x) => x.kind === "camiseta")).toBe(p.tipo !== "short");
      expect(pieces.some((x) => x.kind === "short")).toBe(p.tipo !== "camiseta");
      const camiseta = pieces.find((x) => x.kind === "camiseta");
      if (camiseta) expect(camiseta.initial_color.toLowerCase()).toBe(p.preset.colores.cuerpo);
    });
  });
});

describe("adaptador Diseno ↔ KitDesign", () => {
  it("round-trip idéntico con franjas, dorsal con cero, nombre acentuado y contorno", () => {
    const kit = disenoAKit(editado, conjunto);
    expect(validateKitDesign(kit, plantillaMeta(conjunto.slug)).success).toBe(true);
    const json = JSON.parse(JSON.stringify(kit)) as typeof kit;
    expect(kitADiseno(json, conjunto)).toEqual(editado);
    expect(plantillaDeKit(json)?.slug).toBe(conjunto.slug);
  });

  it("round-trip del preset de cada plantilla (sin nombre/dorsal tampoco rompe)", () => {
    for (const p of PLANTILLAS) {
      const base: Diseno = {
        colores: { ...p.preset.colores },
        patron: p.preset.patron,
        numero: p.preset.numero,
        nombre: p.preset.nombre,
        fuente: "bebas-neue",
        contorno: null,
        grosorContorno: 0.005,
      };
      const kit = disenoAKit(base, p);
      const back = kitADiseno(kit, p);
      expect(back.patron).toBe(base.patron);
      expect(back.numero).toBe(base.numero);
      expect(back.contorno).toBeNull();
      // Solo se conservan los colores de piezas que existen en la plantilla.
      if (p.tipo !== "short") expect(back.colores.cuerpo).toBe(base.colores.cuerpo);
      if (p.tipo !== "camiseta") expect(back.colores.short).toBe(base.colores.short);
      const vacio = kitADiseno(disenoAKit({ ...base, nombre: "", numero: "" }, p), p);
      expect(vacio).toMatchObject({ nombre: "", numero: "" });
    }
  });
});

describe("round-trip Diseno → KitDesign → JSON → Diseno (sin pérdida de datos)", () => {
  const casos: [string, Diseno][] = [
    ["dorsal con cero y nombre acentuado", { ...editado, numero: "00", nombre: "NÚÑEZ" }],
    ["cada tipografía", { ...editado, fuente: "barlow-condensed" }],
    ["sin contorno (automático)", { ...editado, contorno: null, grosorContorno: 0 }],
    ["grosor máximo", { ...editado, grosorContorno: 0.02 }],
    ["nombre de 12 caracteres", { ...editado, nombre: "ABCDEFGHIJKL" }],
    ["un solo dígito", { ...editado, numero: "9" }],
    ["sin nombre", { ...editado, nombre: "" }],
    [
      "sin dorsal ni nombre",
      {
        ...editado,
        nombre: "",
        numero: "",
        contorno: null,
        grosorContorno: 0.005,
        fuente: "bebas-neue",
      },
    ],
  ];
  for (const patron of ["solido", "franjas", "bandas", "hex", "esports"] as const)
    casos.push([`patrón ${patron}`, { ...editado, patron }]);

  it.each(casos)("%s", (_nombre, diseno) => {
    const kit = disenoAKit(diseno, conjunto);
    const viaJson = JSON.parse(JSON.stringify(kit)) as typeof kit;
    expect(kitADiseno(viaJson, conjunto)).toEqual(diseno);
  });

  it("colores en mayúsculas vuelve en minúsculas (misma apariencia)", () => {
    const d = {
      ...editado,
      colores: { ...editado.colores, cuerpo: "#FF0000" },
      contorno: "#FFFFFF",
    };
    const back = kitADiseno(disenoAKit(d, conjunto), conjunto);
    expect(back.colores.cuerpo).toBe("#ff0000");
    expect(back.contorno).toBe("#ffffff");
  });

  it("un nombre cortado a mitad de un emoji no rompe el guardado", () => {
    const cortado = "ABCDEFGHIJK😀".slice(0, 12); // 11 letras + sustituto suelto
    expect(() => disenoAKit({ ...editado, nombre: cortado }, conjunto)).not.toThrow();
    expect(kitADiseno(disenoAKit({ ...editado, nombre: cortado }, conjunto), conjunto).nombre).toBe(
      "ABCDEFGHIJK",
    );
  });

  it("límite conocido: sin dorsal el contorno no se persiste (el esquema solo lo guarda en el dorsal)", () => {
    const d = { ...editado, numero: "", contorno: "#ffffff", grosorContorno: 0.01 };
    const back = kitADiseno(disenoAKit(d, conjunto), conjunto);
    expect(back.contorno).toBeNull();
    expect(back.nombre).toBe(d.nombre);
  });

  it("round-trip de colores en cada plantilla con su tipo", () => {
    for (const p of PLANTILLAS) {
      const d: Diseno = {
        ...editado,
        colores: { cuerpo: "#101010", mangas: "#202020", vivos: "#303030", short: "#404040" },
      };
      const back = kitADiseno(disenoAKit(d, p), p);
      if (p.tipo !== "short")
        expect(back.colores).toMatchObject({
          cuerpo: "#101010",
          mangas: "#202020",
          vivos: "#303030",
        });
      if (p.tipo !== "camiseta") expect(back.colores.short).toBe("#404040");
      if (p.tipo === "short") expect(back.colores.vivos).toBe("#303030");
    }
  });
});
