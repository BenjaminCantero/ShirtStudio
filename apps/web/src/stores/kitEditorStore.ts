import { createStore } from "zustand/vanilla";
import { temporal } from "zundo";
import {
  createKitDesignSchema,
  resolveKitTypography,
  type KitTypography,
  type KitDesign,
  type KitValidationContext,
  type Layer,
  type Pattern,
  type TemplateMetadata,
  type Transform,
} from "@shirtstudio/shared";

export const KIT_HISTORY_LIMIT = 100;
export interface KitEditorView {
  camera: "frente" | "espalda" | "libre";
  selectedLayerId: string | null;
  activeZoneId: string | null;
  hiddenPieceIds: string[];
}
export interface KitEditorState {
  design: KitDesign;
  view: KitEditorView;
  drag: { layerId: string; preview: KitDesign } | null;
  beginEdit: (key: string) => void;
  endEdit: () => void;
  setView: (patch: Partial<KitEditorView>) => void;
  setEditorColor: (zone: "cuerpo" | "mangas" | "vivos" | "short", color: string) => void;
  setTypography: (patch: Partial<KitTypography>) => void;
  setBaseColor: (pieceId: string, color: string) => void;
  setRegionColor: (pieceId: string, regionId: string, color: string) => void;
  setPattern: (
    pieceId: string,
    pattern: Pattern | null,
    properties?: { secondary_color?: string; accent_color?: string; opacity?: number },
  ) => void;
  setName: (pieceId: string, content: string) => void;
  setNumber: (pieceId: string, zoneId: string, content: string) => void;
  addLayer: (layer: Layer) => void;
  editLayer: (id: string, patch: Record<string, unknown>) => void;
  moveLayer: (id: string, transform: Transform) => void;
  moveLayerToZone: (id: string, zoneId: string) => void;
  reorderLayers: (ids: string[]) => void;
  setLayerVisible: (id: string, visible: boolean) => void;
  deleteLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  beginDrag: (id: string) => void;
  updateDrag: (transform: Transform) => void;
  endDrag: () => void;
  cancelDrag: () => void;
  undo: () => void;
  redo: () => void;
  openDesign: (design: unknown) => void;
}

/** Una instancia por editor; solo design se serializa y entra en el historial. */
export function createKitEditorStore(
  initial: unknown,
  template: TemplateMetadata,
  options: {
    newId?: () => string;
    validation?: KitValidationContext;
  } = {},
) {
  const schema = createKitDesignSchema(template, options.validation);
  const initialDesign = schema.parse(initial);
  const newId = options.newId ?? (() => crypto.randomUUID());
  const initialView = (): KitEditorView => ({
    camera: "frente",
    selectedLayerId: null,
    activeZoneId: null,
    hiddenPieceIds: [],
  });
  let editKey: string | null = null;
  let editRecorded = false;
  const store = createStore<KitEditorState>()(
    temporal(
      (set, get) => {
        const commit = (candidate: unknown) => {
          if (get().drag) throw new Error("Termina o cancela el arrastre antes de otra edición");
          const design = schema.parse(candidate);
          if (JSON.stringify(design) !== JSON.stringify(get().design)) {
            set({ design });
            // El primer cambio guarda el estado anterior; el resto actualiza solo la vista viva.
            if (editKey && !editRecorded) {
              editRecorded = true;
              store.temporal.getState().pause();
            }
          }
        };
        const layers = (next: Layer[]) => commit({ ...get().design, layers: next });
        const find = (id: string) => {
          const layer = get().design.layers.find((l) => l.id === id);
          if (!layer) throw new Error("Capa inexistente");
          return layer;
        };
        const nextIndex = () => Math.max(-1, ...get().design.layers.map((l) => l.layer_index)) + 1;
        const base = (pieceId: string) => {
          const layer = get().design.layers.find(
            (l) => l.type === "color_base" && l.piece_id === pieceId,
          );
          if (!layer || layer.type !== "color_base") throw new Error("Base inexistente");
          return layer;
        };
        const sport = (
          type: "nombre" | "dorsal",
          pieceId: string,
          zoneId: string,
          content: string,
        ) => {
          const current = get().design.layers.find(
            (l) =>
              l.type === type &&
              l.piece_id === pieceId &&
              (type === "nombre" || ("zone_id" in l && l.zone_id === zoneId)),
          );
          if (!content.trim()) {
            if (current) get().deleteLayer(current.id);
            return;
          }
          if (current) {
            get().editLayer(current.id, { content });
            return;
          }
          const zone = template.pieces
            .find((p) => p.id === pieceId)
            ?.zones.find((z) => z.id === zoneId);
          const transform = zone?.initial_placements[type];
          const style = resolveKitTypography(get().design);
          const font_id = style.font_id;
          if (!transform || !font_id) throw new Error("Falta posición o fuente inicial deportiva");
          const common = {
            id: newId(),
            piece_id: pieceId,
            zone_id: zoneId,
            schema_version: 2 as const,
            visible: true,
            layer_index: nextIndex(),
            transform,
            content,
            font_id,
            font_size: type === "nombre" ? 0.08 : 0.35,
            color: "#FFFFFF",
          };
          get().addLayer(
            type === "nombre"
              ? { ...common, type }
              : {
                  ...common,
                  type,
                  outline_width: style.outline_width,
                  ...(style.outline_color ? { outline_color: style.outline_color } : {}),
                },
          );
        };
        return {
          design: initialDesign,
          view: initialView(),
          drag: null,
          beginEdit: (key) => {
            if (editKey === key) return;
            get().endEdit();
            editKey = key;
          },
          endEdit: () => {
            editKey = null;
            editRecorded = false;
            store.temporal.getState().resume();
          },
          setView: (patch) => set({ view: { ...get().view, ...patch } }),
          setEditorColor: (zone, color) => {
            layers(
              get().design.layers.map((layer) => {
                if (layer.type === "color_base") {
                  if (
                    (zone === "cuerpo" && layer.piece_id === "camiseta") ||
                    (zone === "short" && layer.piece_id === "short")
                  )
                    return { ...layer, color };
                  const regions = { ...layer.regions };
                  for (const key of Object.keys(regions)) {
                    if (
                      (zone === "mangas" && key.startsWith("manga")) ||
                      (zone === "vivos" && !key.startsWith("manga"))
                    )
                      regions[key] = color;
                  }
                  return { ...layer, regions };
                }
                if (layer.type === "patron" && (zone === "mangas" || zone === "vivos"))
                  return {
                    ...layer,
                    [zone === "mangas" ? "secondary_color" : "accent_color"]: color,
                  };
                return layer;
              }),
            );
          },
          setTypography: (patch) => {
            const typography = { ...resolveKitTypography(get().design), ...patch };
            commit({
              ...get().design,
              typography,
              layers: get().design.layers.map((layer) => {
                if (layer.type === "nombre") return { ...layer, font_id: typography.font_id };
                if (layer.type !== "dorsal") return layer;
                const next = {
                  ...layer,
                  font_id: typography.font_id,
                  outline_width: typography.outline_width,
                };
                if (typography.outline_color) next.outline_color = typography.outline_color;
                else delete next.outline_color;
                return next;
              }),
            });
          },
          setBaseColor: (pieceId, color) => get().editLayer(base(pieceId).id, { color }),
          setRegionColor: (pieceId, regionId, color) => {
            const layer = base(pieceId);
            get().editLayer(layer.id, { regions: { ...layer.regions, [regionId]: color } });
          },
          setPattern: (pieceId, kind, properties) => {
            const current = get().design.layers.find(
              (l) => l.type === "patron" && l.piece_id === pieceId,
            );
            if (kind === null) {
              if (current) get().deleteLayer(current.id);
              return;
            }
            if (current) {
              get().editLayer(current.id, { kind, ...properties });
              return;
            }
            get().addLayer({
              id: newId(),
              type: "patron",
              piece_id: pieceId,
              schema_version: 2,
              layer_index: nextIndex(),
              visible: true,
              kind,
              opacity: properties?.opacity ?? 1,
              secondary_color: properties?.secondary_color ?? base(pieceId).color,
              accent_color: properties?.accent_color ?? base(pieceId).color,
            });
          },
          setName: (pieceId, content) => {
            const zone = template.pieces
              .find((p) => p.id === pieceId)
              ?.zones.find((z) => z.role === "espalda");
            if (!zone) throw new Error("Falta espalda de camiseta");
            sport("nombre", pieceId, zone.id, content);
          },
          setNumber: (pieceId, zoneId, content) => sport("dorsal", pieceId, zoneId, content),
          addLayer: (layer) => layers([...get().design.layers, layer]),
          editLayer: (id, patch) => {
            const original = find(id);
            if (
              ["id", "type", "schema_version", "piece_id", "zone_id", "layer_index"].some(
                (key) => key in patch,
              )
            )
              throw new Error("Identidad, tipo, zona y orden se editan mediante sus acciones");
            commit({
              ...get().design,
              layers: get().design.layers.map((l) => (l === original ? { ...l, ...patch } : l)),
            });
          },
          moveLayer: (id, transform) => get().editLayer(id, { transform }),
          moveLayerToZone: (id, zoneId) => {
            const original = find(id);
            if (!("zone_id" in original)) throw new Error("Esta capa no admite cambio de zona");
            const piece = template.pieces.find((p) => p.zones.some((z) => z.id === zoneId));
            if (!piece) throw new Error("Zona inexistente");
            layers(
              get().design.layers.map((layer) =>
                layer === original ? { ...layer, piece_id: piece.id, zone_id: zoneId } : layer,
              ),
            );
          },
          reorderLayers: (ids) => {
            const localized = get().design.layers.filter((l) => "zone_id" in l);
            if (
              ids.length !== localized.length ||
              new Set(ids).size !== ids.length ||
              ids.some((id) => !localized.some((l) => l.id === id))
            )
              throw new Error("El orden debe contener todas las capas localizadas una vez");
            const indices = localized.map((l) => l.layer_index).sort((a, b) => a - b);
            layers(
              get().design.layers.map((l) =>
                "zone_id" in l ? { ...l, layer_index: indices[ids.indexOf(l.id)]! } : l,
              ),
            );
          },
          setLayerVisible: (id, visible) => get().editLayer(id, { visible }),
          deleteLayer: (id) => {
            if (find(id).type === "color_base")
              throw new Error("No se puede borrar la base obligatoria");
            layers(get().design.layers.filter((l) => l.id !== id));
            if (get().view.selectedLayerId === id) get().setView({ selectedLayerId: null });
          },
          duplicateLayer: (id) => {
            const layer = find(id);
            const errors: Partial<Record<Layer["type"], string>> = {
              color_base: "No se puede duplicar la base obligatoria",
              patron: "No se puede duplicar el patrón: máximo uno por pieza",
              nombre: "No se puede duplicar el nombre: máximo uno por camiseta",
              dorsal: "No se puede duplicar el dorsal: máximo uno por zona",
              escudo: "No se puede duplicar el escudo: máximo uno por zona",
            };
            const error = errors[layer.type];
            if (error) throw new Error(error);
            get().addLayer({ ...layer, id: newId(), layer_index: nextIndex() });
          },
          beginDrag: (id) => {
            get().endEdit();
            if (get().drag) throw new Error("Ya hay un arrastre activo");
            if (!("zone_id" in find(id))) throw new Error("Esta capa no admite arrastre");
            set({ drag: { layerId: id, preview: get().design } });
          },
          updateDrag: (transform) => {
            const drag = get().drag;
            if (!drag) throw new Error("No hay arrastre activo");
            const preview = schema.parse({
              ...drag.preview,
              layers: drag.preview.layers.map((l) =>
                l.id === drag.layerId ? { ...l, transform } : l,
              ),
            });
            set({ drag: { ...drag, preview } });
          },
          endDrag: () => {
            const drag = get().drag;
            if (!drag) return;
            set({ drag: null });
            commit(drag.preview);
          },
          cancelDrag: () => set({ drag: null }),
          undo: () => {
            get().endEdit();
            get().cancelDrag();
            store.temporal.getState().undo();
          },
          redo: () => {
            get().endEdit();
            get().cancelDrag();
            store.temporal.getState().redo();
          },
          openDesign: (input) => {
            const design = schema.parse(input);
            get().endEdit();
            set({ design, drag: null, view: initialView() });
            store.temporal.getState().clear();
          },
        };
      },
      {
        limit: KIT_HISTORY_LIMIT,
        partialize: (state) => ({ design: state.design }),
        equality: (a, b) => a.design === b.design,
      },
    ),
  );
  return store;
}

export const selectKitPreview = (state: KitEditorState) => state.drag?.preview ?? state.design;
export const serializeKitDesign = (state: KitEditorState) => JSON.stringify(state.design);
