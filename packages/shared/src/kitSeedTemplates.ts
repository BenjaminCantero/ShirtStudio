import { TemplateMetadataSchema, type TemplateMetadata, type ZoneMetadata } from "./kit";

/**
 * Catálogo de plantillas candidatas (seed) compartido por web y API. Es el único sitio donde
 * la API resuelve los metadatos con los que valida un diseño. No equivale a un catálogo
 * publicable: faltan GLB/UV/máscaras aprobados (ver docs/contrato-kit-store.md).
 */
export const SEED_FONT_IDS = [
  "bebas-neue",
  "oswald",
  "anton",
  "barlow-condensed",
  "roboto-condensed",
  "montserrat",
];

export interface SeedTemplateDef {
  slug: string;
  tipo: "conjunto" | "camiseta" | "short";
  /** Color inicial de la pieza camiseta. */
  cuerpo: string;
  /** Color inicial de la pieza short. */
  short: string;
}

/** Mismo orden y colores iniciales que `PLANTILLAS` de web (lo verifica una prueba en web). */
export const SEED_TEMPLATE_DEFS: readonly SeedTemplateDef[] = [
  { slug: "conjunto-clasico", tipo: "conjunto", cuerpo: "#a78bfa", short: "#09090b" },
  { slug: "conjunto-franjas", tipo: "conjunto", cuerpo: "#fafafa", short: "#09090b" },
  { slug: "conjunto-bandas", tipo: "conjunto", cuerpo: "#09090b", short: "#09090b" },
  { slug: "camiseta-polo-retro", tipo: "camiseta", cuerpo: "#047857", short: "#fafafa" },
  { slug: "camiseta-manga-larga", tipo: "camiseta", cuerpo: "#facc15", short: "#09090b" },
  { slug: "camiseta-esports", tipo: "camiseta", cuerpo: "#111114", short: "#09090b" },
  { slug: "short-clasico", tipo: "short", cuerpo: "#09090b", short: "#18181b" },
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

/** UUID determinista de plantilla seed (posición 1..n). */
export const seedTemplateId = (number: number) =>
  `71000000-0000-4000-8000-${number.toString(16).padStart(12, "0")}`;

export function buildSeedTemplate(def: SeedTemplateDef, index: number): TemplateMetadata {
  return TemplateMetadataSchema.parse({
    id: seedTemplateId(index + 1),
    version: 1,
    font_ids: SEED_FONT_IDS,
    pieces: [
      ...(def.tipo !== "short"
        ? [
            {
              id: "camiseta",
              kind: "camiseta",
              initial_color: def.cuerpo,
              regions: ["manga_izquierda", "manga_derecha", "cuello", "vivos"],
              allowed_patterns: ["solido", "franjas", "bandas", "hex", "esports"],
              zones: [zone("camiseta.frente", "frente"), zone("camiseta.espalda", "espalda")],
            },
          ]
        : []),
      ...(def.tipo !== "camiseta"
        ? [
            {
              id: "short",
              kind: "short",
              initial_color: def.short,
              regions: ["vivos"],
              allowed_patterns: ["solido"],
              zones: [zone("short", "short")],
            },
          ]
        : []),
    ],
  });
}

export const SEED_TEMPLATES: readonly { slug: string; template: TemplateMetadata }[] =
  SEED_TEMPLATE_DEFS.map((def, index) => ({
    slug: def.slug,
    template: buildSeedTemplate(def, index),
  }));

/** Resuelve la plantilla por UUID y versión; undefined si el catálogo no la conoce. */
export function findSeedTemplate(
  templateId: string,
  version: number,
): TemplateMetadata | undefined {
  return SEED_TEMPLATES.find((s) => s.template.id === templateId && s.template.version === version)
    ?.template;
}
