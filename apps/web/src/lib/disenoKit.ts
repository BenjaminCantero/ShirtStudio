import {
  createKitDesignSchema,
  findSeedTemplate,
  kitDesignFromPreset,
  SEED_TEMPLATES,
  type KitDesign,
  type Layer,
  type TemplateMetadata,
} from "@shirtstudio/shared";
import type { Diseno } from "@/components/editor/useDisenoEditor";
import { GROSOR_POR_DEFECTO } from "@/lib/composicion/canvas";
import { FUENTE_POR_DEFECTO } from "@/lib/composicion/fuentes";
import { plantillaPorSlug, type Plantilla } from "./plantillas";

/**
 * Adaptador entre el estado del editor (`Diseno`, plano) y el contrato persistible (`KitDesign`
 * v2). La API solo conoce KitDesign; este módulo es el único punto de conversión.
 */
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

/** Colores hex en minúsculas, como los emite el selector de color del editor. */
const minuscula = (c: string | undefined) => c?.toLowerCase();

/** NFC y sin controles ni sustitutos sueltos (un `slice` a mitad de un emoji dejaría uno). */
const textoValido = (t: string) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, "");

export function disenoAKit(diseno: Diseno, plantilla: Plantilla): KitDesign {
  const template = plantillaMeta(plantilla.slug);
  const kit = kitDesignFromPreset(
    {
      colores: diseno.colores,
      patron: diseno.patron,
      nombre: textoValido(diseno.nombre),
      numero: diseno.numero,
    },
    template,
    () => crypto.randomUUID(),
  );
  const layers = kit.layers.map((layer) => {
    if (layer.type === "nombre" || layer.type === "dorsal")
      return { ...layer, font_id: diseno.fuente };
    return layer;
  });
  const conContorno = layers.map((layer) =>
    layer.type === "dorsal"
      ? {
          ...layer,
          outline_width: diseno.grosorContorno,
          ...(diseno.contorno ? { outline_color: diseno.contorno } : {}),
        }
      : layer,
  );
  return createKitDesignSchema(template).parse({ ...kit, layers: conContorno });
}

export function kitADiseno(kit: KitDesign, plantilla: Plantilla): Diseno {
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
    fuente: dorsal?.font_id ?? nombre?.font_id ?? FUENTE_POR_DEFECTO,
    contorno: minuscula(dorsal?.outline_color) ?? null,
    grosorContorno: dorsal?.outline_width ?? GROSOR_POR_DEFECTO,
  };
}
