import { describe, expect, it } from "vitest";
import { validateKitDesign, type Layer } from "@shirtstudio/shared";
import { KIT_SEEDS } from "../lib/kitSeeds";
import { PLANTILLAS } from "../lib/plantillas";
import {
  createKitEditorStore,
  KIT_HISTORY_LIMIT,
  selectKitPreview,
  serializeKitDesign,
} from "./kitEditorStore";

let sequence = 1;
const newId = () => `22000000-0000-4000-8000-${(sequence++).toString(16).padStart(12, "0")}`;
const fixture = () => {
  const seed = KIT_SEEDS[0]!;
  const store = createKitEditorStore(seed.design, seed.template, { newId });
  const name = seed.design.layers.find((l) => l.type === "nombre")!;
  const base = seed.design.layers.find((l) => l.type === "color_base")!;
  return { store, seed, name, base };
};
function text(index: number): Extract<Layer, { type: "text" }> {
  return {
    id: newId(),
    type: "text",
    piece_id: "camiseta",
    zone_id: "camiseta.frente",
    schema_version: 2,
    visible: true,
    layer_index: index,
    content: "José",
    font_id: "oswald",
    font_size: 0.1,
    color: "#FFFFFF",
    transform: { x: 0.5, y: 0.5, scale: 0.4, rotation_deg: 0 },
  };
}

describe("Seeds del catálogo actual", () => {
  it("convierte y valida todos los presets manteniendo piezas, patrón, nombre y dorsal", () => {
    expect(KIT_SEEDS).toHaveLength(PLANTILLAS.length);
    KIT_SEEDS.forEach((seed, index) => {
      const legacy = PLANTILLAS[index]!;
      expect(validateKitDesign(seed.design, seed.template).success).toBe(true);
      expect(seed.slug).toBe(legacy.slug);
      expect(seed.template.pieces).toHaveLength(legacy.tipo === "conjunto" ? 2 : 1);
      const dorsal = seed.design.layers.find((l) => l.type === "dorsal");
      expect(dorsal).toMatchObject({
        content: legacy.preset.numero,
        piece_id: legacy.tipo === "short" ? "short" : "camiseta",
      });
      if (legacy.tipo !== "short") {
        expect(seed.design.layers.find((l) => l.type === "nombre")).toMatchObject({
          content: legacy.preset.nombre,
        });
        expect(seed.design.layers.find((l) => l.type === "patron")).toMatchObject({
          kind: legacy.preset.patron,
        });
      }
      if (legacy.tipo === "conjunto")
        expect(
          seed.design.layers.filter((l) => l.type === "dorsal" && l.piece_id === "short"),
        ).toHaveLength(0);
    });
  });
});

describe("Store de kit con Zustand y zundo", () => {
  it("aplica color, regiones, patrón, nombre y dorsal como ediciones independientes", () => {
    const { store } = fixture();
    const state = store.getState();
    state.setBaseColor("camiseta", "#abcdef");
    state.setRegionColor("short", "vivos", "#123abc");
    state.setPattern("camiseta", "hex", { secondary_color: "#445566", accent_color: "#778899" });
    state.setName("camiseta", "Jose\u0301");
    state.setNumber("camiseta", "camiseta.espalda", "07");
    expect(store.temporal.getState().pastStates).toHaveLength(5);
    expect(
      store
        .getState()
        .design.layers.find((l) => l.type === "color_base" && l.piece_id === "camiseta"),
    ).toMatchObject({ color: "#ABCDEF" });
    expect(store.getState().design.layers.find((l) => l.type === "nombre")).toMatchObject({
      content: "José",
    });
    expect(store.getState().design.layers.find((l) => l.type === "dorsal")).toMatchObject({
      content: "07",
    });
    state.undo();
    expect(store.getState().design.layers.find((l) => l.type === "dorsal")).toMatchObject({
      content: "10",
    });
    state.redo();
    expect(store.getState().design.layers.find((l) => l.type === "dorsal")).toMatchObject({
      content: "07",
    });
  });
  it("no guarda no-ops ni cambios de cámara, selección o visibilidad de pieza", () => {
    const { store, seed } = fixture();
    const state = store.getState();
    state.setBaseColor("camiseta", seed.template.pieces[0]!.initial_color);
    state.setView({
      camera: "espalda",
      selectedLayerId: "selección",
      activeZoneId: "short",
      hiddenPieceIds: ["short"],
    });
    expect(store.temporal.getState().pastStates).toHaveLength(0);
    state.setName("camiseta", "José");
    state.undo();
    expect(store.getState().view.camera).toBe("espalda");
    expect(JSON.parse(serializeKitDesign(store.getState()))).toEqual(seed.design);
    expect(serializeKitDesign(store.getState())).not.toContain("camera");
  });
  it("un arrastre continuo de cien eventos cuenta como un paso y redo conserva el final", () => {
    const { store, name } = fixture();
    const state = store.getState();
    state.beginDrag(name.id);
    for (let i = 1; i <= 100; i++)
      state.updateDrag({ x: i / 100, y: 0.4, scale: 0.5, rotation_deg: 15 });
    expect(store.temporal.getState().pastStates).toHaveLength(0);
    expect(selectKitPreview(store.getState()).layers.find((l) => l.id === name.id)).toMatchObject({
      transform: { x: 1 },
    });
    expect(store.getState().design.layers.find((l) => l.id === name.id)).toEqual(name);
    state.endDrag();
    const after = store.getState().design;
    expect(store.temporal.getState().pastStates).toHaveLength(1);
    state.undo();
    expect(store.getState().design.layers.find((l) => l.id === name.id)).toEqual(name);
    state.redo();
    expect(store.getState().design).toEqual(after);
  });
  it("cancelar o finalizar arrastre sin movimiento no crea historial", () => {
    const { store, name } = fixture();
    const state = store.getState();
    state.beginDrag(name.id);
    state.updateDrag({ x: 0.1, y: 0.2, scale: 0.3, rotation_deg: 0 });
    state.cancelDrag();
    state.beginDrag(name.id);
    state.endDrag();
    state.endDrag();
    expect(store.temporal.getState().pastStates).toHaveLength(0);
    expect(selectKitPreview(store.getState())).toBe(store.getState().design);
  });
  it("rechaza gestos inválidos y ediciones concurrentes, conserva la última preview válida", () => {
    const { store, name, base } = fixture();
    const state = store.getState();
    expect(() => state.beginDrag(base.id)).toThrow("no admite arrastre");
    expect(() => state.updateDrag({ x: 0, y: 0, scale: 1, rotation_deg: 0 })).toThrow(
      "No hay arrastre",
    );
    state.beginDrag(name.id);
    expect(() => state.beginDrag(name.id)).toThrow("activo");
    expect(() => state.setBaseColor("camiseta", "#123456")).toThrow("arrastre");
    expect(() => state.updateDrag({ x: 2, y: 0, scale: 1, rotation_deg: 0 })).toThrow();
    state.undo();
    expect(store.getState().drag).toBeNull();
    expect(store.temporal.getState().pastStates).toHaveLength(0);
  });
  it("conserva cien pasos y descarta los más antiguos; al editar limpia redo", () => {
    const { store } = fixture();
    const state = store.getState();
    for (let i = 0; i < 105; i++)
      state.setBaseColor("camiseta", `#${i.toString(16).padStart(6, "0")}`);
    expect(KIT_HISTORY_LIMIT).toBeGreaterThanOrEqual(50);
    expect(store.temporal.getState().pastStates).toHaveLength(KIT_HISTORY_LIMIT);
    for (let i = 0; i < 100; i++) state.undo();
    expect(store.getState().design.layers[0]).toMatchObject({ color: "#000004" });
    for (let i = 0; i < 100; i++) state.redo();
    expect(store.getState().design.layers[0]).toMatchObject({ color: "#000068" });
    state.undo();
    state.setBaseColor("camiseta", "#FFFFFF");
    expect(store.temporal.getState().futureStates).toHaveLength(0);
  });
  it("valida antes de abrir otro diseño y reinicia vista, arrastre e historial", () => {
    const { store, seed, name } = fixture();
    const state = store.getState();
    state.setName("camiseta", "José");
    state.undo();
    const before = store.getState().design;
    expect(() => state.openDesign({ ...seed.design, template_version: 99 })).toThrow();
    expect(store.getState().design).toBe(before);
    expect(store.temporal.getState().futureStates).toHaveLength(1);
    state.beginDrag(name.id);
    state.setView({ camera: "espalda" });
    state.openDesign(seed.design);
    expect(store.getState().drag).toBeNull();
    expect(store.getState().view.camera).toBe("frente");
    expect(store.temporal.getState().pastStates).toHaveLength(0);
    expect(store.temporal.getState().futureStates).toHaveLength(0);
  });
  it("añade, edita, mueve, duplica, reordena, oculta y elimina capas libres", () => {
    const { store } = fixture();
    const state = store.getState();
    const added = text(10);
    state.addLayer(added);
    state.editLayer(added.id, { content: "Árbitro" });
    state.moveLayer(added.id, { x: 0.2, y: 0.3, scale: 0.6, rotation_deg: -180 });
    state.duplicateLayer(added.id);
    const copy = store.getState().design.layers.at(-1)!;
    expect(copy).toMatchObject({ content: "Árbitro", transform: { x: 0.2, rotation_deg: -180 } });
    expect(copy.id).not.toBe(added.id);
    const localized = store.getState().design.layers.filter((l) => "zone_id" in l);
    state.reorderLayers(localized.map((l) => l.id).reverse());
    const order = store
      .getState()
      .design.layers.filter((l) => "zone_id" in l)
      .sort((a, b) => a.layer_index - b.layer_index);
    expect(order.map((l) => l.id)).toEqual(localized.map((l) => l.id).reverse());
    state.setLayerVisible(copy.id, false);
    expect(store.getState().design.layers.find((l) => l.id === copy.id)?.visible).toBe(false);
    state.setView({ selectedLayerId: copy.id });
    state.deleteLayer(copy.id);
    expect(store.getState().view.selectedLayerId).toBeNull();
    state.undo();
    expect(store.getState().design.layers.find((l) => l.id === copy.id)?.visible).toBe(false);
  });
  it("rechaza cambios inválidos sin mutar diseño, historial o redo", () => {
    const { store, base, name } = fixture();
    const state = store.getState();
    state.setName("camiseta", "José");
    state.undo();
    const before = store.getState().design;
    const past = [...store.temporal.getState().pastStates];
    const future = [...store.temporal.getState().futureStates];
    const invalid = [
      () => state.setBaseColor("camiseta", "rojo"),
      () => state.setBaseColor("gorra", "#FFFFFF"),
      () => state.setRegionColor("short", "mangas", "#FFFFFF"),
      () => state.setName("camiseta", "nombre demasiado largo"),
      () => state.setNumber("camiseta", "camiseta.espalda", "100"),
      () => state.setNumber("camiseta", "inventada", "7"),
      () => state.setName("short", "José"),
      () => state.setPattern("short", "hex"),
      () => state.deleteLayer(base.id),
      () => state.duplicateLayer(base.id),
      () => state.duplicateLayer(name.id),
      () => state.editLayer(base.id, { transform: { x: 0, y: 0, scale: 1, rotation_deg: 0 } }),
      () => state.editLayer(name.id, { id: newId() }),
      () => state.editLayer("ausente", { visible: false }),
      () => state.reorderLayers([name.id]),
      () => state.reorderLayers([name.id, name.id]),
      () => state.reorderLayers([name.id, "ausente"]),
    ];
    invalid.forEach((action) => expect(action).toThrow());
    expect(store.getState().design).toBe(before);
    expect(store.temporal.getState().pastStates).toEqual(past);
    expect(store.temporal.getState().futureStates).toEqual(future);
  });
  it("elimina nombre/dorsal vacíos; los recrea en su posición inicial sin sincronizar zonas", () => {
    const { store } = fixture();
    const state = store.getState();
    state.setName("camiseta", "");
    state.setName("camiseta", "");
    state.setNumber("camiseta", "camiseta.espalda", "");
    state.setNumber("camiseta", "camiseta.espalda", "");
    expect(
      store.getState().design.layers.some((l) => l.type === "nombre" || l.type === "dorsal"),
    ).toBe(false);
    state.setName("camiseta", "á".repeat(12));
    state.setNumber("camiseta", "camiseta.espalda", "00");
    state.setNumber("short", "short", "07");
    state.setNumber("camiseta", "camiseta.frente", "9");
    expect(
      store
        .getState()
        .design.layers.filter((l) => l.type === "dorsal")
        .map((l) => l.content),
    ).toEqual(["00", "07", "9"]);
    state.setNumber("camiseta", "camiseta.espalda", "01");
    expect(
      store
        .getState()
        .design.layers.filter((l) => l.type === "dorsal")
        .map((l) => l.content),
    ).toEqual(["01", "07", "9"]);
  });
  it("añade y elimina patrón por pieza, respeta capacidades y permite ausencia sólida", () => {
    const { store } = fixture();
    const state = store.getState();
    state.setPattern("camiseta", null);
    state.setPattern("camiseta", null);
    state.setPattern("camiseta", "bandas");
    state.setPattern("short", "solido");
    expect(store.getState().design.layers.filter((l) => l.type === "patron")).toHaveLength(2);
    state.setPattern("camiseta", null);
    state.setPattern("camiseta", "franjas", {
      secondary_color: "#123456",
      accent_color: "#ABCDEF",
    });
    expect(
      store.getState().design.layers.find((l) => l.type === "patron" && l.piece_id === "camiseta"),
    ).toMatchObject({ secondary_color: "#123456", accent_color: "#ABCDEF" });
  });
  it("límite de veinte localizadas incluye ocultas y también se aplica al duplicar", () => {
    const { store } = fixture();
    const state = store.getState();
    for (let i = 0; i < 18; i++) state.addLayer({ ...text(i + 10), visible: false });
    const before = store.getState().design;
    expect(() => state.addLayer(text(40))).toThrow("20 capas");
    expect(() => state.duplicateLayer(store.getState().design.layers.at(-1)!.id)).toThrow(
      "20 capas",
    );
    expect(store.getState().design).toBe(before);
  });
  it("admite validación contextual de máscara y assets sin aceptar una escritura parcial", () => {
    const { seed } = fixture();
    const store = createKitEditorStore(seed.design, seed.template, {
      validation: { assetReady: () => false },
    });
    const candidate: Layer = {
      id: newId(),
      schema_version: 2,
      layer_index: 10,
      type: "image",
      piece_id: "camiseta",
      zone_id: "camiseta.frente",
      visible: true,
      transform: { x: 0.5, y: 0.5, scale: 0.2, rotation_deg: 0 },
      asset_id: newId(),
      opacity: 1,
    };
    const before = store.getState().design;
    expect(() => store.getState().addLayer(candidate)).toThrow("Asset");
    expect(store.getState().design).toBe(before);
  });
  it("usa UUID del entorno por defecto y rechaza posiciones deportivas ausentes", () => {
    const { seed } = fixture();
    const store = createKitEditorStore(seed.design, seed.template);
    store.getState().addLayer(text(10));
    store.getState().duplicateLayer(store.getState().design.layers.at(-1)!.id);
    expect(store.getState().design.layers.at(-1)!.id).toMatch(/^[0-9a-f-]{36}$/);
    const template = structuredClone(seed.template);
    template.pieces[0]!.zones[1]!.initial_placements = {};
    const missing = createKitEditorStore(seed.design, template);
    missing.getState().setName("camiseta", "");
    expect(() => missing.getState().setName("camiseta", "José")).toThrow("posición o fuente");
  });
});
