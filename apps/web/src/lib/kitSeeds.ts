import {
  kitDesignFromPreset,
  TemplateMetadataSchema,
  type ZoneMetadata,
} from "@shirtstudio/shared";
import { PLANTILLAS } from "./plantillas";

/** Candidatas OFL; carga, archivos y hashes se resolverán al publicar el catálogo. */
export const SEED_FONT_IDS = [
  "bebas-neue",
  "oswald",
  "anton",
  "barlow-condensed",
  "roboto-condensed",
  "montserrat",
];
const placement = { x: 0.5, y: 0.25, scale: 0.6, rotation_deg: 0 };
const zone = (id: string, role: ZoneMetadata["role"]): ZoneMetadata => ({
  id,
  role,
  allowed_layer_types:
    role === "espalda"
      ? ["nombre", "dorsal", "text", "image"]
      : ["dorsal", "escudo", "text", "image"],
  // Dimensiones candidatas: no acreditan el área imprimible de un GLB.
  printable_area: {
    width_mm: role === "short" ? 150 : 280,
    height_mm: role === "short" ? 200 : 350,
  },
  initial_placements: {
    ...(role === "espalda" ? { nombre: placement } : { escudo: { ...placement, scale: 0.2 } }),
    dorsal: { ...placement, y: 0.55, scale: 0.45 },
  },
});
const uuid = (number: number) => `71000000-0000-4000-8000-${number.toString(16).padStart(12, "0")}`;

/** Datos de seed desacoplados del editor. No son plantillas publicables sin manifiesto GLB/UV. */
export const KIT_SEEDS = PLANTILLAS.map((legacy, index) => {
  const template = TemplateMetadataSchema.parse({
    id: uuid(index + 1),
    version: 1,
    font_ids: SEED_FONT_IDS,
    pieces: [
      ...(legacy.tipo !== "short"
        ? [
            {
              id: "camiseta",
              kind: "camiseta",
              initial_color: legacy.preset.colores.cuerpo,
              regions: ["manga_izquierda", "manga_derecha", "cuello", "vivos"],
              allowed_patterns: ["solido", "franjas", "bandas", "hex", "esports"],
              zones: [zone("camiseta.frente", "frente"), zone("camiseta.espalda", "espalda")],
            },
          ]
        : []),
      ...(legacy.tipo !== "camiseta"
        ? [
            {
              id: "short",
              kind: "short",
              initial_color: legacy.preset.colores.short,
              regions: ["vivos"],
              allowed_patterns: ["solido"],
              zones: [zone("short", "short")],
            },
          ]
        : []),
    ],
  });
  let layerId = (index + 1) * 100;
  return {
    slug: legacy.slug,
    template,
    design: kitDesignFromPreset(legacy.preset, template, () => uuid(++layerId)),
  };
});
