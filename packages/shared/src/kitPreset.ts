import { createKitDesignSchema, type Layer, type Pattern, type TemplateMetadata } from "./kit";

export interface LegacyKitPreset {
  colores: { cuerpo: string; mangas: string; vivos: string; short: string };
  patron: Pattern;
  nombre: string;
  numero: string;
}

/** IDs inyectados: shared sigue siendo puro, sin UUID aleatorio ni dependencias de navegador. */
export function kitDesignFromPreset(
  preset: LegacyKitPreset,
  template: TemplateMetadata,
  newId: () => string,
) {
  const layers: Layer[] = [];
  for (const piece of template.pieces) {
    const camiseta = piece.kind === "camiseta";
    const common = () => ({
      id: newId(),
      piece_id: piece.id,
      schema_version: 2 as const,
      visible: true,
      layer_index: layers.length,
    });
    layers.push({
      ...common(),
      type: "color_base",
      color: camiseta ? preset.colores.cuerpo : preset.colores.short,
      regions: Object.fromEntries(
        piece.regions.map((region) => [
          region,
          region.startsWith("manga") ? preset.colores.mangas : preset.colores.vivos,
        ]),
      ),
    });
    if (camiseta)
      layers.push({
        ...common(),
        type: "patron",
        kind: preset.patron,
        secondary_color: preset.colores.mangas,
        accent_color: preset.colores.vivos,
        opacity: 1,
      });
    const zone = piece.zones.find((z) => z.role === (camiseta ? "espalda" : "short"));
    if (!zone) throw new Error("Falta zona deportiva del preset");
    const font_id = template.font_ids[0];
    if (!font_id) throw new Error("Falta fuente del preset");
    if (camiseta && preset.nombre) {
      const transform = zone.initial_placements.nombre;
      if (!transform) throw new Error("Falta posición inicial del nombre");
      layers.push({
        ...common(),
        type: "nombre",
        zone_id: zone.id,
        transform,
        content: preset.nombre,
        font_id,
        font_size: 0.08,
        color: preset.colores.vivos,
      });
    }
    // El número de short previo solo existía en modo soloShort.
    if (preset.numero && (camiseta || template.pieces.length === 1)) {
      const transform = zone.initial_placements.dorsal;
      if (!transform) throw new Error("Falta posición inicial del dorsal");
      layers.push({
        ...common(),
        type: "dorsal",
        zone_id: zone.id,
        transform,
        content: preset.numero,
        font_id,
        font_size: 0.35,
        color: preset.colores.vivos,
        outline_width: 0,
      });
    }
  }
  return createKitDesignSchema(template).parse({
    schema_version: 2,
    template_id: template.id,
    template_version: template.version,
    layers,
  });
}
