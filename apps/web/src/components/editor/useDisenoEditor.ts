"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { kitDesignFromPreset, DEFAULT_KIT_TYPOGRAPHY, type KitDesign } from "@shirtstudio/shared";
import type { KitPatron, KitVista } from "@/components/kit/KitPreview";
import type { KitColores, Plantilla } from "@/lib/plantillas";
import { plantillaMeta, selectKitAppearance } from "@/lib/kitPresentation";
import { createKitEditorStore, serializeKitDesign } from "@/stores/kitEditorStore";

export type ZonaColor = keyof KitColores;

/** Una instancia Zustand por editor. El diseño y el historial viven únicamente en el store. */
export function useDisenoEditor(plantilla: Plantilla, inicial?: KitDesign) {
  const [store] = useState(() => {
    const template = plantillaMeta(plantilla.slug);
    return createKitEditorStore(
      inicial ?? {
        ...kitDesignFromPreset(plantilla.preset, template, () => crypto.randomUUID()),
        typography: DEFAULT_KIT_TYPOGRAPHY,
      },
      template,
    );
  });
  const design = useStore(store, (s) => s.design);
  const preview = useStore(store, (s) => s.drag?.preview ?? s.design);
  const { camera, hiddenPieceIds } = useStore(
    store,
    useShallow((s) => ({
      camera: s.view.camera,
      hiddenPieceIds: s.view.hiddenPieceIds,
    })),
  );
  const { puedeDeshacer, puedeRehacer } = useStore(
    store.temporal,
    useShallow((s) => ({
      puedeDeshacer: s.pastStates.length > 0,
      puedeRehacer: s.futureStates.length > 0,
    })),
  );
  const editActions = useStore(
    store,
    useShallow((s) => ({
      beginEdit: s.beginEdit,
      endEdit: s.endEdit,
      setEditorColor: s.setEditorColor,
      setPattern: s.setPattern,
      setNumber: s.setNumber,
      setName: s.setName,
      setTypography: s.setTypography,
      setView: s.setView,
      undo: s.undo,
      redo: s.redo,
    })),
  );
  const [inicialJson] = useState(() => serializeKitDesign(store.getState()));
  const [guardadoJson, marcarGuardado] = useState(inicialJson);
  const [error, setError] = useState<string | null>(null);
  const ejecutar = useCallback((action: () => void) => {
    try {
      action();
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo editar el diseño.");
    }
  }, []);
  const actions = useMemo(() => {
    const state = editActions;
    const piece = plantillaMeta(plantilla.slug).pieces.find(
      (p) => p.kind === (plantilla.tipo === "short" ? "short" : "camiseta"),
    )!;
    const zone = piece.zones.find(
      (z) => z.role === (piece.kind === "short" ? "short" : "espalda"),
    )!;
    const discrete = (action: () => void) =>
      ejecutar(() => {
        state.endEdit();
        action();
      });
    return {
      beginEdit: state.beginEdit,
      endEdit: state.endEdit,
      setColor: (zona: ZonaColor, value: string) =>
        ejecutar(() => state.setEditorColor(zona, value)),
      setPatron: (value: KitPatron) =>
        discrete(() => {
          const appearance = selectKitAppearance(store.getState().design, plantilla);
          state.setPattern(piece.id, value, {
            secondary_color: appearance.colores.mangas,
            accent_color: appearance.colores.vivos,
          });
        }),
      setNumero: (value: string) => ejecutar(() => state.setNumber(piece.id, zone.id, value)),
      setNombre: (value: string) =>
        ejecutar(() =>
          state.setName(piece.id, value.normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, "")),
        ),
      setFuente: (value: string) => discrete(() => state.setTypography({ font_id: value })),
      setContorno: (value: string | null) =>
        discrete(() => state.setTypography({ outline_color: value })),
      setGrosorContorno: (value: number) =>
        ejecutar(() => state.setTypography({ outline_width: value })),
      setVista: (value: KitVista) => state.setView({ camera: value }),
      setMostrarShort: (value: boolean) =>
        state.setView({ hiddenPieceIds: value ? [] : ["short"] }),
      undo: state.undo,
      redo: state.redo,
    };
  }, [store, plantilla, ejecutar, editActions]);
  const { undo, redo } = actions;
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      // En campos de texto se deja el undo nativo del navegador.
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "TEXTAREA" ||
          (t.tagName === "INPUT" && (t as HTMLInputElement).type === "text"))
      )
        return;
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const snapshot = useMemo(() => JSON.stringify(design), [design]);
  const appearance = useMemo(() => selectKitAppearance(preview, plantilla), [preview, plantilla]);
  return useMemo(
    () => ({
      store,
      design,
      appearance,
      snapshot,
      error,
      vista: camera === "libre" ? "frente" : camera,
      mostrarShort: plantilla.tipo !== "camiseta" && !hiddenPieceIds.includes("short"),
      guardado: snapshot === guardadoJson,
      hayEdiciones: snapshot !== inicialJson,
      puedeDeshacer,
      puedeRehacer,
      marcarGuardado,
      ...actions,
    }),
    [
      store,
      design,
      appearance,
      snapshot,
      error,
      camera,
      plantilla.tipo,
      hiddenPieceIds,
      guardadoJson,
      inicialJson,
      puedeDeshacer,
      puedeRehacer,
      actions,
    ],
  );
}

export type DisenoEditor = ReturnType<typeof useDisenoEditor>;
