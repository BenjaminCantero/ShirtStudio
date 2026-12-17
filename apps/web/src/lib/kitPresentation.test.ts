import { describe, expect, it } from "vitest";
import { kitDesignFromPreset, type KitDesign } from "@shirtstudio/shared";
import { PLANTILLAS } from "./plantillas";
import { plantillaDeKit, plantillaMeta, selectKitAppearance } from "./kitPresentation";

describe("Presentación de KitDesign sin estado duplicado", () => {
  it("proyecta todos los presets y conserva la identidad del catálogo", () => {
    for (const p of PLANTILLAS) {
      const kit = kitDesignFromPreset(p.preset, plantillaMeta(p.slug), () => crypto.randomUUID());
      expect(plantillaDeKit(kit)).toBe(p);
      const appearance = selectKitAppearance(kit, p);
      expect(appearance.numero).toBe(p.preset.numero);
      expect(appearance.nombre).toBe(p.preset.nombre);
      expect(appearance.patron).toBe(p.preset.patron);
      const empty: KitDesign = {
        ...kit,
        layers: kit.layers.filter((l) => l.type === "color_base"),
      };
      expect(selectKitAppearance(empty, p)).toMatchObject({
        nombre: "",
        numero: "",
        contorno: null,
        fuente: "bebas-neue",
      });
    }
  });
  it("rechaza metadatos desconocidos y no inventa una plantilla", () => {
    expect(() => plantillaMeta("desconocida")).toThrow("Plantilla sin metadatos");
    expect(
      plantillaDeKit({ template_id: crypto.randomUUID(), template_version: 99 }),
    ).toBeUndefined();
  });
});
