import { describe, expect, it } from "vitest";
import {
  HexColor,
  resolveKitTypography,
  LayerSchema,
  TemplateMetadataSchema,
  TransformSchema,
  createKitDesignSchema,
  validateKitDesign,
  type KitDesign,
  type Layer,
  type TemplateMetadata,
} from "./kit";
import { migrateKitDesign } from "./kitMigration";
import { kitDesignFromPreset } from "./kitPreset";

let sequence = 1;
const uuid = () => `11000000-0000-4000-8000-${(sequence++).toString(16).padStart(12, "0")}`;
const transform = { x: 0.5, y: 0.25, scale: 0.75, rotation_deg: -12 };
const fonts = [
  "bebas-neue",
  "oswald",
  "anton",
  "barlow-condensed",
  "roboto-condensed",
  "montserrat",
];
function metadata(): TemplateMetadata {
  return {
    id: uuid(),
    version: 1,
    font_ids: fonts,
    pieces: ["camiseta", "short"].map((kind) => ({
      id: kind,
      kind: kind as "camiseta" | "short",
      initial_color: "#FFFFFF",
      regions: ["mangas", "vivos"],
      allowed_patterns:
        kind === "camiseta" ? ["solido", "franjas", "bandas", "hex", "esports"] : ["solido"],
      zones: (kind === "camiseta"
        ? (["frente", "espalda", "manga", "cuello"] as const)
        : (["short"] as const)
      ).map((role) => ({
        id: `${kind}.${role}`,
        role,
        allowed_layer_types: ["nombre", "dorsal", "escudo", "text", "image"],
        printable_area: role === "cuello" ? null : { width_mm: 280, height_mm: 350 },
        initial_placements: { nombre: transform, dorsal: transform, escudo: transform },
      })),
    })),
  };
}
function design(template: TemplateMetadata): KitDesign {
  return {
    schema_version: 2,
    template_id: template.id,
    template_version: template.version,
    layers: template.pieces.map((p, i) => ({
      id: uuid(),
      type: "color_base",
      piece_id: p.id,
      schema_version: 2,
      visible: true,
      layer_index: i,
      color: "#abcdef",
      regions: {},
    })),
  };
}
function layer(): Extract<Layer, { type: "text" }>;
function layer<T extends Layer["type"]>(type: T, index?: number): Extract<Layer, { type: T }>;
function layer(type: Layer["type"] = "text", index = 2): Layer {
  const common = {
    id: uuid(),
    piece_id: "camiseta",
    schema_version: 2 as const,
    visible: true,
    layer_index: index,
  };
  if (type === "color_base") return { ...common, type, color: "#ABCDEF", regions: {} };
  if (type === "patron")
    return {
      ...common,
      type,
      kind: "franjas",
      secondary_color: "#abcdef",
      accent_color: "#ffffff",
      opacity: 1,
    };
  const located = { ...common, zone_id: "camiseta.frente", transform };
  if (type === "image" || type === "escudo")
    return { ...located, type, asset_id: uuid(), opacity: 0.5 };
  const typography = { ...located, font_id: fonts[0]!, font_size: 0.1, color: "#ffffff" };
  if (type === "dorsal")
    return { ...typography, type, content: "07", outline_color: "#000000", outline_width: 0.01 };
  if (type === "nombre")
    return { ...typography, type, zone_id: "camiseta.espalda", content: "José" };
  return { ...typography, type, content: "Pérez 10" };
}

describe("Contrato Zod del kit", () => {
  it("normaliza hex y exige seis dígitos", () => {
    expect(HexColor.parse("#aBcDeF")).toBe("#ABCDEF");
    for (const color of ["#fff", "abc123", "#GG0000", "#ffffff00"])
      expect(HexColor.safeParse(color).success).toBe(false);
  });
  it.each(["color_base", "patron", "nombre", "dorsal", "escudo", "text", "image"] as const)(
    "valida la variante %s",
    (type) => {
      expect(LayerSchema.safeParse(layer(type)).success).toBe(true);
    },
  );
  it.each(["schema_version", "visible", "layer_index", "id", "piece_id"])(
    "exige el campo común %s",
    (field) => {
      const candidate: Record<string, unknown> = { ...layer() };
      delete candidate[field];
      expect(LayerSchema.safeParse(candidate).success).toBe(false);
    },
  );
  it("rechaza campos desconocidos y datos de otra variante", () => {
    for (const candidate of [
      { ...layer("color_base"), transform },
      { ...layer("patron"), font_id: "oswald" },
      { ...layer("image"), url: "blob:efimero" },
      { ...layer(), type: "sponsor" },
      { ...layer(), transform: { ...transform, pixels: 200 } },
      { ...layer(), schema_version: 1 },
      { ...layer(), layer_index: -1 },
      { ...layer(), id: "id" },
    ])
      expect(LayerSchema.safeParse(candidate).success).toBe(false);
  });
  it.each([
    { x: -0.01 },
    { x: 1.01 },
    { y: -1 },
    { y: 2 },
    { scale: 0 },
    { scale: 1.1 },
    { rotation_deg: -181 },
    { rotation_deg: 181 },
    { x: NaN },
    { y: Infinity },
  ])("rechaza transformación fuera del contrato %j", (patch) => {
    expect(TransformSchema.safeParse({ ...transform, ...patch }).success).toBe(false);
  });
  it("conserva extremos y coordenadas en ida/vuelta JSON", () => {
    const template = metadata();
    const input = design(template);
    input.layers.push({
      ...layer("image"),
      transform: { x: 0, y: 1, scale: 0.123456789, rotation_deg: 180 },
    });
    const valid = createKitDesignSchema(template).parse(input);
    expect(createKitDesignSchema(template).parse(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
    expect(TransformSchema.parse({ x: 1, y: 0, scale: 1, rotation_deg: -180 })).toEqual({
      x: 1,
      y: 0,
      scale: 1,
      rotation_deg: -180,
    });
  });
  it("normaliza NFC antes de contar; conserva acentos y minúsculas", () => {
    expect(
      LayerSchema.parse({ ...layer("nombre"), content: "Jose\u0301 A\u0301lvarez" }),
    ).toMatchObject({ content: "José Álvarez" });
    expect(LayerSchema.safeParse({ ...layer("nombre"), content: "á".repeat(12) }).success).toBe(
      true,
    );
    expect(LayerSchema.safeParse({ ...layer("nombre"), content: "á".repeat(13) }).success).toBe(
      false,
    );
    expect(LayerSchema.safeParse({ ...layer(), content: "😀".repeat(40) }).success).toBe(true);
    expect(LayerSchema.safeParse({ ...layer(), content: "a".repeat(41) }).success).toBe(false);
    // Se almacena texto plano; el consumidor no debe interpretarlo como HTML.
    expect(LayerSchema.parse({ ...layer(), content: "<b>José</b>" })).toMatchObject({
      content: "<b>José</b>",
    });
  });
  it.each(["", "A\nB", "A\u0000B", "A\u202eB", "\ud800"])(
    "rechaza texto vacío/controles %j",
    (content) => {
      expect(LayerSchema.safeParse({ ...layer(), content }).success).toBe(false);
    },
  );
  it.each(["0", "00", "01", "07", "9", "99"])("conserva dorsal %s", (content) => {
    expect(LayerSchema.parse({ ...layer("dorsal"), content })).toMatchObject({ content });
  });
  it.each(["", "100", "-1", "1.2", " 7", "7 ", "０７", "٧", "A7"])(
    "rechaza dorsal %j",
    (content) => {
      expect(LayerSchema.safeParse({ ...layer("dorsal"), content }).success).toBe(false);
    },
  );
  it.each([
    ["font_size", 0],
    ["font_size", 1.1],
    ["font_size", Infinity],
    ["outline_width", -0.01],
    ["outline_width", 0.021],
  ])("rechaza %s=%s", (field, value) => {
    expect(LayerSchema.safeParse({ ...layer("dorsal"), [field]: value }).success).toBe(false);
  });
  it.each([-0.1, 1.1, NaN, Infinity])("rechaza opacidad %s", (opacity) => {
    expect(LayerSchema.safeParse({ ...layer("image"), opacity }).success).toBe(false);
  });
  it("valida las siete variantes juntas y cada patrón de camiseta", () => {
    const template = metadata();
    const input = design(template);
    input.layers.push(
      ...(["patron", "nombre", "dorsal", "escudo", "text", "image"] as const).map((t, i) =>
        layer(t, i + 2),
      ),
    );
    expect(validateKitDesign(input, template).success).toBe(true);
    for (const kind of ["solido", "franjas", "bandas", "hex", "esports"]) {
      expect(
        validateKitDesign(
          {
            ...design(template),
            layers: [...design(template).layers, { ...layer("patron"), kind }],
          },
          template,
        ).success,
      ).toBe(true);
    }
  });
  const invalidCases: [string, (d: KitDesign) => void][] = [
    ["zona inexistente", (d) => d.layers.push({ ...layer(), zone_id: "no-existe" })],
    ["base duplicada", (d) => d.layers.push(layer("color_base"))],
    [
      "base ausente",
      (d) => {
        d.layers.shift();
      },
    ],
    [
      "patrón no permitido",
      (d) => d.layers.push({ ...layer("patron"), piece_id: "short", kind: "hex" }),
    ],
    ["patrón duplicado", (d) => d.layers.push(layer("patron", 2), layer("patron", 3))],
    ["pieza inexistente", (d) => d.layers.push({ ...layer(), piece_id: "gorra" })],
    ["zona de otra pieza", (d) => d.layers.push({ ...layer(), piece_id: "short" })],
    ["fuente no autorizada", (d) => d.layers.push({ ...layer("text"), font_id: "desconocida" })],
    ["UUID duplicado", (d) => d.layers.push({ ...layer(), id: d.layers[0]!.id })],
    ["índice duplicado", (d) => d.layers.push(layer("text", 0))],
    [
      "región inexistente",
      (d) => {
        d.layers[0] = { ...layer("color_base", 0), regions: { inventada: "#FFFFFF" } };
      },
    ],
    ["nombre en frente", (d) => d.layers.push({ ...layer("nombre"), zone_id: "camiseta.frente" })],
    ["nombre duplicado", (d) => d.layers.push(layer("nombre", 2), layer("nombre", 3))],
    [
      "nombre sin camiseta",
      (d) => d.layers.push({ ...layer("nombre"), piece_id: "short", zone_id: "short.short" }),
    ],
    ["dorsal duplicado por zona", (d) => d.layers.push(layer("dorsal", 2), layer("dorsal", 3))],
    ["dorsal en manga", (d) => d.layers.push({ ...layer("dorsal"), zone_id: "camiseta.manga" })],
    ["escudo duplicado", (d) => d.layers.push(layer("escudo", 2), layer("escudo", 3))],
    [
      "escudo en espalda",
      (d) => d.layers.push({ ...layer("escudo"), zone_id: "camiseta.espalda" }),
    ],
    ["sin área imprimible", (d) => d.layers.push({ ...layer(), zone_id: "camiseta.cuello" })],
    [
      "plantilla incorrecta",
      (d) => {
        d.template_id = uuid();
      },
    ],
    [
      "versión incorrecta",
      (d) => {
        d.template_version = 2;
      },
    ],
  ];
  it.each(invalidCases)("rechaza %s", (_name, mutate) => {
    const template = metadata();
    const input = design(template);
    mutate(input);
    expect(validateKitDesign(input, template).success).toBe(false);
  });
  it("permite dorsales independientes por zona y escudo en manga habilitada", () => {
    const template = metadata();
    const input = design(template);
    input.layers.push(
      layer("dorsal", 2),
      { ...layer("dorsal", 3), zone_id: "camiseta.espalda", content: "00" },
      { ...layer("dorsal", 4), piece_id: "short", zone_id: "short.short" },
      { ...layer("escudo", 5), zone_id: "camiseta.manga" },
    );
    expect(validateKitDesign(input, template).success).toBe(true);
  });
  it("20 localizadas válidas; rechaza la 21 incluso oculta", () => {
    const template = metadata();
    const input = design(template);
    input.layers.push(...Array.from({ length: 20 }, (_, i) => layer("text", i + 2)));
    expect(validateKitDesign(input, template).success).toBe(true);
    input.layers.push({ ...layer("image", 22), visible: false });
    expect(validateKitDesign(input, template).success).toBe(false);
  });
  it("aplica capacidades, geometría y resolución de assets sin mutación parcial", () => {
    const template = metadata();
    const input = design(template);
    input.layers.push(layer("image"));
    const before = JSON.stringify(input);
    expect(validateKitDesign(input, template, { intersectsPrintable: () => false }).success).toBe(
      false,
    );
    expect(validateKitDesign(input, template, { assetReady: () => false }).success).toBe(false);
    expect(
      validateKitDesign(input, template, {
        intersectsPrintable: () => true,
        assetReady: () => true,
      }).success,
    ).toBe(true);
    template.pieces[0]!.zones[0]!.allowed_layer_types = ["text"];
    expect(validateKitDesign(input, template).success).toBe(false);
    expect(JSON.stringify(input)).toBe(before);
  });
  it.each(["text", "nombre"] as const)("rechaza font_size fuera de rango en %s", (type) => {
    for (const font_size of [-0.1, 0, 1.1, NaN, Infinity]) {
      expect(LayerSchema.safeParse({ ...layer(type), font_size }).success).toBe(false);
    }
  });
  it("rechaza patrones permitidos duplicados en cada pieza", () => {
    for (const pieceIndex of [0, 1]) {
      const template = metadata();
      const piece = template.pieces[pieceIndex]!;
      piece.allowed_patterns.push(piece.allowed_patterns[0]!);
      expect(() => TemplateMetadataSchema.parse(template)).toThrow(
        "Patrones permitidos duplicados",
      );
    }
  });
  it("rechaza capacidades de capa duplicadas en cada zona", () => {
    const template = metadata();
    for (const piece of template.pieces) {
      for (const zone of piece.zones) {
        const duplicate = structuredClone(template);
        const target = duplicate.pieces.flatMap((p) => p.zones).find((z) => z.id === zone.id)!;
        target.allowed_layer_types.push(target.allowed_layer_types[0]!);
        expect(() => TemplateMetadataSchema.parse(duplicate)).toThrow(
          "Tipos de capa permitidos duplicados",
        );
      }
    }
  });
  it("rechaza metadatos contradictorios y objetos extra", () => {
    const template = metadata();
    expect(TemplateMetadataSchema.safeParse({ ...template, extra: true }).success).toBe(false);
    expect(
      TemplateMetadataSchema.safeParse({ ...template, font_ids: fonts.slice(0, 5) }).success,
    ).toBe(false);
    expect(
      TemplateMetadataSchema.safeParse({ ...template, font_ids: [...fonts.slice(0, 5), fonts[0]] })
        .success,
    ).toBe(false);
    template.pieces[1]!.id = "camiseta";
    template.pieces[1]!.kind = "camiseta";
    template.pieces[1]!.zones = [template.pieces[0]!.zones[0]!];
    template.pieces[0]!.regions.push("vivos");
    expect(TemplateMetadataSchema.safeParse(template).success).toBe(false);
    expect(() => createKitDesignSchema(template)).toThrow();
  });
});

describe("Migración versionada v1 → v2", () => {
  function fixture() {
    const template = metadata();
    template.pieces = [template.pieces[0]!];
    const base = {
      id: uuid(),
      type: "color_base",
      schema_version: 1,
      layer_index: 0,
      visible: false,
      area: "body",
      color: "#aabbcc",
    };
    const text = {
      id: uuid(),
      type: "text",
      schema_version: 1,
      layer_index: 1,
      visible: true,
      zone: "back",
      content: "Pe\u0301rez 07",
      font: "Bebas Neue",
      font_size: 0.12,
      color: "#ffffff",
      ...transform,
    };
    const image = {
      id: uuid(),
      type: "image",
      schema_version: 1,
      layer_index: 2,
      visible: true,
      zone: "front",
      asset_id: uuid(),
      opacity: 0.5,
      ...transform,
    };
    const input = {
      schema_version: 1,
      template_id: template.id,
      template_version: 1,
      layers: [base, text, image],
    };
    return {
      template,
      input,
      options: { base_layer_id: uuid(), font_ids: { "Bebas Neue": "bebas-neue" } },
    };
  }
  it("migra base, front/back, texto e imagen sin inventar short ni capas deportivas", () => {
    const { template, input, options } = fixture();
    const before = JSON.stringify(input);
    const migrated = migrateKitDesign(input, template, options);
    expect(migrated.layers.map((l) => l.type)).toEqual(["color_base", "text", "image"]);
    expect(migrated.layers[0]).toMatchObject({
      visible: false,
      color: "#AABBCC",
      piece_id: "camiseta",
    });
    expect(migrated.layers[1]).toMatchObject({
      zone_id: "camiseta.espalda",
      content: "Pérez 07",
      transform,
      font_id: "bebas-neue",
    });
    expect(migrated.layers[2]).toMatchObject({ zone_id: "camiseta.frente", transform });
    expect(migrateKitDesign(migrated, template, options)).toEqual(migrated);
    expect(JSON.stringify(input)).toBe(before);
  });
  it("crea base cuando falta, conserva orden relativo y renumera índices con huecos", () => {
    const { template, input, options } = fixture();
    input.layers.forEach((layer, index) => {
      layer.layer_index = 10 + index * 20;
    });
    input.layers = input.layers.slice(1).reverse();
    const migrated = migrateKitDesign(input, template, options);
    expect(migrated.layers[0]).toMatchObject({
      id: options.base_layer_id,
      color: "#FFFFFF",
      visible: true,
    });
    expect(migrated.layers.map((l) => l.type)).toEqual(["color_base", "text", "image"]);
    expect(migrated.layers.map((l) => l.layer_index)).toEqual([0, 1, 2]);
  });
  it("rechaza versión desconocida, payload desconocido y plantilla con short", () => {
    const { template, input, options } = fixture();
    expect(() => migrateKitDesign({ ...input, schema_version: 3 }, template, options)).toThrow(
      "Versión de diseño desconocida",
    );
    expect(() => migrateKitDesign({ ...input, extra: true }, template, options)).toThrow();
    expect(() => migrateKitDesign(input, metadata(), options)).toThrow("sin short");
    expect(() => migrateKitDesign(input, { ...template, id: uuid() }, options)).toThrow(
      "no coincide",
    );
    expect(() => migrateKitDesign(input, template, { ...options, font_ids: {} })).toThrow(
      "Fuente histórica",
    );
  });
  it("rechaza bases, UUID e índices duplicados e importaciones incompatibles", () => {
    const { template, input, options } = fixture();
    expect(() =>
      migrateKitDesign({ ...input, layers: [...input.layers, input.layers[0]] }, template, options),
    ).toThrow("Base histórica duplicada");
    expect(() =>
      migrateKitDesign(
        { ...input, layers: [...input.layers.slice(1), input.layers[1]] },
        template,
        options,
      ),
    ).toThrow("históricos duplicados");
    expect(() =>
      migrateKitDesign(
        {
          ...input,
          layers: input.layers.map((l) =>
            l.type === "text" ? { ...l, content: "x".repeat(41) } : l,
          ),
        },
        template,
        options,
      ),
    ).toThrow();
    expect(() =>
      migrateKitDesign(
        {
          ...input,
          layers: input.layers.map((l) => (l.type === "text" ? { ...l, zone: "left" } : l)),
        },
        template,
        options,
      ),
    ).toThrow();
  });
});

describe("Conversión de presets", () => {
  it("convierte regiones y colores por pieza; no crea un dorsal de short en conjunto", () => {
    const template = metadata();
    const preset = {
      colores: { cuerpo: "#aabbcc", mangas: "#ddeeff", vivos: "#112233", short: "#445566" },
      patron: "hex" as const,
      nombre: "José",
      numero: "07",
    };
    const result = kitDesignFromPreset(preset, template, uuid);
    expect(
      result.layers.find((l) => l.type === "color_base" && l.piece_id === "camiseta"),
    ).toMatchObject({ color: "#AABBCC", regions: { mangas: "#DDEEFF", vivos: "#112233" } });
    expect(
      result.layers.find((l) => l.type === "color_base" && l.piece_id === "short"),
    ).toMatchObject({ color: "#445566" });
    expect(result.layers.filter((l) => l.type === "dorsal")).toHaveLength(1);
    template.pieces = [template.pieces[1]!];
    expect(kitDesignFromPreset(preset, template, uuid).layers.map((l) => l.type)).toEqual([
      "color_base",
      "dorsal",
    ]);
    expect(kitDesignFromPreset({ ...preset, numero: "" }, template, uuid).layers).toHaveLength(1);
  });
  it("rechaza presets incompatibles sin posiciones o fuentes", () => {
    const preset = {
      colores: { cuerpo: "#FFFFFF", mangas: "#FFFFFF", vivos: "#FFFFFF", short: "#FFFFFF" },
      patron: "solido" as const,
      nombre: "José",
      numero: "07",
    };
    const template = metadata();
    template.pieces[0]!.zones = [];
    expect(() => kitDesignFromPreset(preset, template, uuid)).toThrow("zona deportiva");
    const noFonts = metadata();
    noFonts.font_ids = [];
    expect(() => kitDesignFromPreset(preset, noFonts, uuid)).toThrow("Falta fuente");
    const noName = metadata();
    noName.pieces[0]!.zones[1]!.initial_placements = {};
    expect(() => kitDesignFromPreset(preset, noName, uuid)).toThrow("posición inicial del nombre");
    expect(() => kitDesignFromPreset({ ...preset, nombre: "" }, noName, uuid)).toThrow(
      "posición inicial del dorsal",
    );
  });
});

describe("Estilo tipográfico v2 compatible", () => {
  it("acepta v2 anterior y conserva estilo independiente sin capas de texto", () => {
    const template = metadata();
    const old = design(template);
    expect(createKitDesignSchema(template).parse(old)).not.toHaveProperty("typography");
    const current = createKitDesignSchema(template).parse({
      ...old,
      typography: {
        font_id: "anton",
        outline_color: "#abcdef",
        outline_width: 0.012,
      },
    });
    expect(resolveKitTypography(current)).toEqual({
      font_id: "anton",
      outline_color: "#ABCDEF",
      outline_width: 0.012,
    });
    expect(
      resolveKitTypography({ ...old, layers: old.layers.filter((l) => l.type === "color_base") }),
    ).toEqual({
      font_id: "bebas-neue",
      outline_color: null,
      outline_width: 0.005,
    });
  });
  it("rechaza fuente ajena y grosor fuera del contrato", () => {
    const template = metadata();
    for (const patch of [
      { font_id: "ajena" },
      { outline_width: -0.001 },
      { outline_width: 0.021 },
      { outline_color: "red" },
    ])
      expect(
        validateKitDesign(
          {
            ...design(template),
            typography: {
              font_id: "anton",
              outline_color: null,
              outline_width: 0.005,
              ...patch,
            },
          },
          template,
        ).success,
      ).toBe(false);
  });
});
