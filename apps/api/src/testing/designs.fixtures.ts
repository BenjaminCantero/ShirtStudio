import { kitDesignFromPreset, SEED_TEMPLATES, type KitDesign } from "@shirtstudio/shared";

/** Diseño v2 válido de la plantilla "conjunto-clasico" con franjas, nombre y dorsal 10. */
export function validDesign(overrides: { nombre?: string; numero?: string } = {}): KitDesign {
  const entry = SEED_TEMPLATES[0]!;
  let n = 0;
  return kitDesignFromPreset(
    {
      colores: { cuerpo: "#a78bfa", mangas: "#a78bfa", vivos: "#34d399", short: "#09090b" },
      patron: "franjas",
      nombre: overrides.nombre ?? "CAPITÁN",
      numero: overrides.numero ?? "10",
    },
    entry.template,
    () => `72000000-0000-4000-8000-${(++n).toString(16).padStart(12, "0")}`,
  );
}
