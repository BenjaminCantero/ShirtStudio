import {
  findSeedTemplate,
  SEED_TEMPLATES,
  resolveKitTypography,
  type KitDesign,
  type Layer,
  type TemplateMetadata,
} from "@shirtstudio/shared";
import { plantillaPorSlug, type Plantilla } from "./plantillas";

export function plantillaMeta(slug: string): TemplateMetadata {
  const meta = SEED_TEMPLATES.find((s) => s.slug === slug)?.template;
  if (!meta) throw new Error(`Plantilla sin metadatos: ${slug}`);
  return meta;
}

/** Plantilla web correspondiente a un KitDesign guardado, o undefined si no se conoce. */
export function plantillaDeKit(kit: Pick<KitDesign, "template_id" | "template_version">) {
  const meta = findSeedTemplate(kit.template_id, kit.template_version);
  const slug = SEED_TEMPLATES.find((s) => s.template === meta)?.slug;
  return plantillaPorSlug(slug);
}

/** Proyección de solo lectura para los props del visor y las tarjetas; nunca se guarda. */
const minuscula = (c: string | undefined) => c?.toLowerCase();

export function selectKitAppearance(kit: KitDesign, plantilla: Plantilla) {
  const capa = <T extends Layer["type"]>(type: T, piece?: string) =>
    kit.layers.find(
      (l): l is Extract<Layer, { type: T }> =>
        l.type === type && (piece === undefined || l.piece_id === piece),
    );
  const camiseta = capa("color_base", "camiseta");
  const short = capa("color_base", "short");
  const patron = capa("patron");
  const nombre = capa("nombre");
  const dorsal = capa("dorsal");
  const style = resolveKitTypography(kit);
  const preset = plantilla.preset.colores;
  // Short individual: sus vivos viven en la región "vivos" de la pieza short.
  const vivos = camiseta?.regions.vivos ?? short?.regions.vivos;
  return {
    colores: {
      cuerpo: minuscula(camiseta?.color) ?? preset.cuerpo,
      mangas: minuscula(camiseta?.regions.manga_izquierda) ?? preset.mangas,
      vivos: minuscula(vivos) ?? preset.vivos,
      short: minuscula(short?.color) ?? preset.short,
    },
    patron: patron?.kind ?? "solido",
    numero: dorsal?.content ?? "",
    nombre: nombre?.content ?? "",
    fuente: style.font_id,
    contorno: minuscula(style.outline_color ?? undefined) ?? null,
    grosorContorno: style.outline_width,
  };
}

export type KitAppearance = ReturnType<typeof selectKitAppearance>;
