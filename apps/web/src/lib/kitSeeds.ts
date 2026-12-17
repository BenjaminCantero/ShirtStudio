import { kitDesignFromPreset, buildSeedTemplate, seedTemplateId } from "@shirtstudio/shared";
import { PLANTILLAS } from "./plantillas";

export { SEED_FONT_IDS } from "@shirtstudio/shared";

/** Datos de seed desacoplados del editor. No son plantillas publicables sin manifiesto GLB/UV. */
export const KIT_SEEDS = PLANTILLAS.map((legacy, index) => {
  const template = buildSeedTemplate(
    {
      slug: legacy.slug,
      tipo: legacy.tipo,
      cuerpo: legacy.preset.colores.cuerpo,
      short: legacy.preset.colores.short,
    },
    index,
  );
  let layerId = (index + 1) * 100;
  return {
    slug: legacy.slug,
    template,
    design: kitDesignFromPreset(legacy.preset, template, () => seedTemplateId(++layerId)),
  };
});
