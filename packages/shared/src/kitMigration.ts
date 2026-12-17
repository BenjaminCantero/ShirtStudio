import { z } from "zod";
import { HexColor, TransformSchema, createKitDesignSchema, type TemplateMetadata } from "./kit";

const common = {
  id: z.uuid(),
  schema_version: z.literal(1),
  visible: z.boolean(),
  layer_index: z.int().nonnegative(),
};
const located = { ...common, zone: z.enum(["front", "back"]), ...TransformSchema.shape };
export const LegacyDesignV1Schema = z.strictObject({
  schema_version: z.literal(1),
  template_id: z.uuid(),
  template_version: z.int().positive(),
  layers: z.array(
    z.discriminatedUnion("type", [
      z.strictObject({
        ...common,
        type: z.literal("color_base"),
        color: HexColor,
        area: z.literal("body"),
      }),
      z.strictObject({
        ...located,
        type: z.literal("text"),
        content: z.string(),
        font: z.string(),
        font_size: z.number(),
        color: HexColor,
      }),
      z.strictObject({
        ...located,
        type: z.literal("image"),
        asset_id: z.uuid(),
        opacity: z.number(),
      }),
    ]),
  ),
});

/** Migra solo camiseta; el llamador resuelve la plantilla y los nombres históricos de fuente. */
export function migrateKitDesign(
  input: unknown,
  template: TemplateMetadata,
  options: {
    base_layer_id: string;
    font_ids: Readonly<Record<string, string>>;
  },
) {
  const version = z.object({ schema_version: z.number() }).parse(input).schema_version;
  const target = createKitDesignSchema(template);
  if (version === 2) return target.parse(input);
  if (version !== 1) throw new Error(`Versión de diseño desconocida: ${version}`);
  const legacy = LegacyDesignV1Schema.parse(input);
  const piece = template.pieces[0];
  if (template.pieces.length !== 1 || piece?.kind !== "camiseta")
    throw new Error("La migración v1 requiere una plantilla de camiseta sin short");
  if (legacy.template_id !== template.id || legacy.template_version !== template.version)
    throw new Error("La plantilla histórica no coincide");
  const bases = legacy.layers.filter((l) => l.type === "color_base");
  if (bases.length > 1) throw new Error("Base histórica duplicada");
  const ids = legacy.layers.map((l) => l.id);
  const indices = legacy.layers.map((l) => l.layer_index);
  if (new Set(ids).size !== ids.length || new Set(indices).size !== indices.length)
    throw new Error("IDs o índices históricos duplicados");
  const base = bases[0];
  const layers: unknown[] = [
    {
      id: base?.id ?? options.base_layer_id,
      type: "color_base",
      schema_version: 2,
      piece_id: piece.id,
      layer_index: 0,
      visible: base?.visible ?? true,
      color: base?.color ?? piece.initial_color,
      regions: {},
    },
  ];
  for (const layer of [...legacy.layers].sort((a, b) => a.layer_index - b.layer_index)) {
    if (layer.type === "color_base") continue;
    const zone = piece.zones.find(
      (z) => z.role === (layer.zone === "front" ? "frente" : "espalda"),
    );
    if (!zone) throw new Error(`Zona histórica no resuelta: ${layer.zone}`);
    const { x, y, scale, rotation_deg } = layer;
    const migrated = {
      id: layer.id,
      type: layer.type,
      schema_version: 2,
      piece_id: piece.id,
      zone_id: zone.id,
      visible: layer.visible,
      layer_index: layers.length,
      transform: { x, y, scale, rotation_deg },
    };
    if (layer.type === "text") {
      const font_id = options.font_ids[layer.font];
      if (!font_id) throw new Error(`Fuente histórica no resuelta: ${layer.font}`);
      layers.push({
        ...migrated,
        content: layer.content,
        font_id,
        font_size: layer.font_size,
        color: layer.color,
      });
    } else layers.push({ ...migrated, asset_id: layer.asset_id, opacity: layer.opacity });
  }
  return target.parse({
    schema_version: 2,
    template_id: template.id,
    template_version: template.version,
    layers,
  });
}
