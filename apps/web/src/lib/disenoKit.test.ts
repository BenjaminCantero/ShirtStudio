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
