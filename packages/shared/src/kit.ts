import { z } from "zod";

export const HexColor = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/)
  .transform((s) => s.toUpperCase());
export const PatternSchema = z.enum(["solido", "franjas", "bandas", "hex", "esports"]);
export const LayerTypeSchema = z.enum([
  "color_base",
  "patron",
  "nombre",
  "dorsal",
  "escudo",
  "text",
  "image",
]);
const identifier = z.string().min(1);
const unit = z.number().min(0).max(1);
const positiveUnit = z.number().gt(0).max(1);
const text = (max: number) =>
  z
    .string()
    .transform((s) => s.normalize("NFC"))
    .refine(
      (s) =>
        Array.from(s).length >= 1 &&
        Array.from(s).length <= max &&
        !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(s),
      `Texto de 1 a ${max} caracteres Unicode, sin controles`,
    );

export const TransformSchema = z.strictObject({
  x: unit,
  y: unit,
  scale: positiveUnit,
  rotation_deg: z.number().min(-180).max(180),
});
const common = {
  id: z.uuid(),
  piece_id: identifier,
  schema_version: z.literal(2),
  visible: z.boolean(),
  layer_index: z.int().nonnegative(),
};
const located = { ...common, zone_id: identifier, transform: TransformSchema };
const typography = { font_id: identifier, font_size: positiveUnit, color: HexColor };
export const ColorBaseSchema = z.strictObject({
  ...common,
  type: z.literal("color_base"),
  color: HexColor,
  regions: z.record(identifier, HexColor),
});
export const PatternLayerSchema = z.strictObject({
  ...common,
  type: z.literal("patron"),
  kind: PatternSchema,
  secondary_color: HexColor,
  accent_color: HexColor,
  opacity: unit,
});
export const NameLayerSchema = z.strictObject({
  ...located,
  ...typography,
  type: z.literal("nombre"),
  content: text(12),
});
export const NumberLayerSchema = z.strictObject({
  ...located,
  ...typography,
  type: z.literal("dorsal"),
  content: z.string().regex(/^[0-9]{1,2}$/),
  outline_color: HexColor.optional(),
  outline_width: z.number().min(0).max(0.02),
});
export const TextLayerSchema = z.strictObject({
  ...located,
  ...typography,
  type: z.literal("text"),
  content: text(40),
});
export const CrestLayerSchema = z.strictObject({
  ...located,
  type: z.literal("escudo"),
  asset_id: z.uuid(),
  opacity: unit,
});
export const ImageLayerSchema = z.strictObject({
  ...located,
  type: z.literal("image"),
  asset_id: z.uuid(),
  opacity: unit,
});
export const LayerSchema = z.discriminatedUnion("type", [
  ColorBaseSchema,
  PatternLayerSchema,
  NameLayerSchema,
  NumberLayerSchema,
  CrestLayerSchema,
  TextLayerSchema,
  ImageLayerSchema,
]);
/** Estilo del editor independiente de la existencia de nombre o dorsal. */
export const KitTypographySchema = z.strictObject({
  font_id: identifier,
  outline_color: HexColor.nullable(),
  outline_width: z.number().min(0).max(0.02),
});
export type KitTypography = z.infer<typeof KitTypographySchema>;
export const DEFAULT_KIT_TYPOGRAPHY: KitTypography = {
  font_id: "bebas-neue",
  outline_color: null,
  outline_width: 0.005,
};
export const KitDesignSchema = z.strictObject({
  schema_version: z.literal(2),
  template_id: z.uuid(),
  template_version: z.int().positive(),
  layers: z.array(LayerSchema),
  typography: KitTypographySchema.optional(),
});

/** Subcontrato de catálogo requerido para validar; no sustituye el manifiesto GLB/UV. */
export const ZoneMetadataSchema = z.strictObject({
  id: identifier,
  role: z.enum(["frente", "espalda", "short", "manga", "cuello"]),
  allowed_layer_types: z.array(LayerTypeSchema),
  printable_area: z
    .strictObject({ width_mm: z.number().positive(), height_mm: z.number().positive() })
    .nullable(),
  initial_placements: z.strictObject({
    nombre: TransformSchema.optional(),
    dorsal: TransformSchema.optional(),
    escudo: TransformSchema.optional(),
  }),
});
export const PieceMetadataSchema = z.strictObject({
  id: identifier,
  kind: z.enum(["camiseta", "short"]),
  initial_color: HexColor,
  regions: z.array(identifier),
  allowed_patterns: z.array(PatternSchema),
  zones: z.array(ZoneMetadataSchema).min(1),
});
export const TemplateMetadataSchema = z
  .strictObject({
    id: z.uuid(),
    version: z.int().positive(),
    font_ids: z.array(identifier).min(6),
    pieces: z.array(PieceMetadataSchema).min(1).max(2),
  })
  .superRefine((template, ctx) => {
    const unique = (values: string[], label: string) => {
      if (new Set(values).size !== values.length)
        ctx.addIssue({ code: "custom", message: `${label} duplicados` });
    };
    unique(template.font_ids, "IDs de fuente");
    unique(
      template.pieces.map((p) => p.id),
      "IDs de pieza",
    );
    unique(
      template.pieces.map((p) => p.kind),
      "Tipos de pieza",
    );
    unique(
      template.pieces.flatMap((p) => p.zones.map((zone) => zone.id)),
      "IDs de zona",
    );
    for (const piece of template.pieces) {
      unique(piece.regions, "Regiones");
      unique(piece.allowed_patterns, "Patrones permitidos");
      for (const zone of piece.zones) unique(zone.allowed_layer_types, "Tipos de capa permitidos");
      const required = piece.kind === "camiseta" ? ["frente", "espalda"] : ["short"];
      for (const role of required) {
        if (!piece.zones.some((zone) => zone.role === role))
          ctx.addIssue({ code: "custom", message: `Falta zona obligatoria ${role}` });
      }
    }
  });

export type Transform = z.infer<typeof TransformSchema>;
export type Layer = z.infer<typeof LayerSchema>;
export type LocalizedLayer = Extract<Layer, { zone_id: string }>;
export type KitDesign = z.infer<typeof KitDesignSchema>;
export type TemplateMetadata = z.infer<typeof TemplateMetadataSchema>;
export type ZoneMetadata = z.infer<typeof ZoneMetadataSchema>;
export type Pattern = z.infer<typeof PatternSchema>;

/** La API puede aportar la prueba exacta de máscara/métricas y resolución de assets. */
export interface KitValidationContext {
  intersectsPrintable?: (layer: LocalizedLayer, zone: ZoneMetadata) => boolean;
  assetReady?: (assetId: string, layer: Extract<Layer, { asset_id: string }>) => boolean;
}

export function createKitDesignSchema(
  metadata: TemplateMetadata,
  context: KitValidationContext = {},
) {
  const template = TemplateMetadataSchema.parse(metadata);
  return KitDesignSchema.superRefine((design, ctx) => {
    const error = (message: string, path: (string | number)[] = []) =>
      ctx.addIssue({ code: "custom", message, path });
    if (design.template_id !== template.id || design.template_version !== template.version)
      error("La versión de plantilla no coincide", ["template_id"]);
    if (design.typography && !template.font_ids.includes(design.typography.font_id))
      error("Fuente no autorizada", ["typography", "font_id"]);
    const ids = new Set<string>();
    const indices = new Set<number>();
    const counts = new Map<string, number>();
    let localized = 0;
    design.layers.forEach((layer, index) => {
      const path = ["layers", index];
      const fail = (message: string) => error(message, path);
      if (ids.has(layer.id)) fail("UUID de capa duplicado");
      if (indices.has(layer.layer_index)) fail("Índice global duplicado");
      ids.add(layer.id);
      indices.add(layer.layer_index);
      const piece = template.pieces.find((p) => p.id === layer.piece_id);
      if (!piece) {
        fail("Pieza inexistente");
        return;
      }
      const countKey = `${layer.piece_id}:${layer.type}:${"zone_id" in layer && layer.type !== "nombre" ? layer.zone_id : ""}`;
      const count = (counts.get(countKey) ?? 0) + 1;
      counts.set(countKey, count);
      if (!["text", "image"].includes(layer.type) && count > 1)
        fail("Límite de tipo por pieza/zona excedido");
      if (layer.type === "color_base") {
        if (Object.keys(layer.regions).some((region) => !piece.regions.includes(region)))
          fail("Región inexistente");
      } else if (layer.type === "patron") {
        if (!piece.allowed_patterns.includes(layer.kind)) fail("Patrón no permitido");
      } else {
        localized++;
        const zone = piece.zones.find((z) => z.id === layer.zone_id);
        if (!zone) {
          fail("Zona inexistente en la pieza");
          return;
        }
        if (!zone.allowed_layer_types.includes(layer.type) || !zone.printable_area)
          fail("Tipo no permitido en esta zona imprimible");
        if (layer.type === "nombre" && (piece.kind !== "camiseta" || zone.role !== "espalda"))
          fail("El nombre requiere la espalda de camiseta");
        if (layer.type === "dorsal" && !["frente", "espalda", "short"].includes(zone.role))
          fail("Zona de dorsal no permitida");
        if (layer.type === "escudo" && !["frente", "short", "manga"].includes(zone.role))
          fail("Zona de escudo no permitida");
        if ("font_id" in layer && !template.font_ids.includes(layer.font_id))
          fail("Fuente no autorizada");
        if (context.intersectsPrintable && !context.intersectsPrintable(layer, zone))
          fail("Sin intersección visible con la máscara imprimible");
        if ("asset_id" in layer && context.assetReady && !context.assetReady(layer.asset_id, layer))
          fail("Asset no disponible o incompatible");
      }
    });
    if (localized > 20) error("Máximo de 20 capas localizadas, incluidas las ocultas", ["layers"]);
    for (const piece of template.pieces) {
      if (
        design.layers.filter((l) => l.type === "color_base" && l.piece_id === piece.id).length !== 1
      )
        error("Se requiere exactamente una base por pieza", ["layers"]);
    }
  });
}

/** Devuelve un resultado Zod atómico; data contiene colores/NFC ya normalizados. */
export function validateKitDesign(
  input: unknown,
  template: TemplateMetadata,
  context?: KitValidationContext,
) {
  return createKitDesignSchema(template, context).safeParse(input);
}

/** Los v2 anteriores conservan el estilo que ya tenían en sus capas. */
export function resolveKitTypography(design: KitDesign): KitTypography {
  if (design.typography) return design.typography;
  const number = design.layers.find((l) => l.type === "dorsal");
  const name = design.layers.find((l) => l.type === "nombre");
  return {
    font_id: number?.font_id ?? name?.font_id ?? DEFAULT_KIT_TYPOGRAPHY.font_id,
    outline_color: number?.outline_color ?? null,
    outline_width: number?.outline_width ?? DEFAULT_KIT_TYPOGRAPHY.outline_width,
  };
}
