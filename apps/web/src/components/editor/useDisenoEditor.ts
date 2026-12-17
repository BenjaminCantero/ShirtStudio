"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "zustand";
import { kitDesignFromPreset, DEFAULT_KIT_TYPOGRAPHY, type KitDesign } from "@shirtstudio/shared";
import type { KitPatron, KitVista } from "@/components/kit/KitPreview";
import type { KitColores, Plantilla } from "@/lib/plantillas";
import { plantillaMeta, selectKitAppearance } from "@/lib/kitPresentation";
import {
  createKitEditorStore,
  selectKitPreview,
  serializeKitDesign,
} from "@/stores/kitEditorStore";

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
  const state = useStore(store);
  const past = useStore(store.temporal, (s) => s.pastStates.length);
  const future = useStore(store.temporal, (s) => s.futureStates.length);
  const [inicialJson] = useState(() => serializeKitDesign(store.getState()));
  const [guardadoJson, marcarGuardado] = useState(inicialJson);
  const [error, setError] = useState<string | null>(null);
  const ejecutar = (action: () => void) => {
    try {
      action();
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo editar el diseño.");
    }
  };
  const undo = useCallback(() => store.getState().undo(), [store]);
  const redo = useCallback(() => store.getState().redo(), [store]);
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

  const snapshot = serializeKitDesign(state);
  const appearance = selectKitAppearance(selectKitPreview(state), plantilla);
  const piece = plantillaMeta(plantilla.slug).pieces.find(
    (p) => p.kind === (plantilla.tipo === "short" ? "short" : "camiseta"),
  )!;
  const zone = piece.zones.find((z) => z.role === (piece.kind === "short" ? "short" : "espalda"))!;
  return {
    store,
    design: state.design,
    appearance,
    snapshot,
    error,
    vista: state.view.camera === "libre" ? "frente" : state.view.camera,
    mostrarShort: plantilla.tipo !== "camiseta" && !state.view.hiddenPieceIds.includes("short"),
    guardado: snapshot === guardadoJson,
    hayEdiciones: snapshot !== inicialJson,
    puedeDeshacer: past > 0,
    puedeRehacer: future > 0,
    setColor: (zona: ZonaColor, value: string) => ejecutar(() => state.setEditorColor(zona, value)),
    setPatron: (value: KitPatron) =>
      ejecutar(() =>
        state.setPattern(piece.id, value, {
          secondary_color: appearance.colores.mangas,
          accent_color: appearance.colores.vivos,
        }),
      ),
    setNumero: (value: string) => ejecutar(() => state.setNumber(piece.id, zone.id, value)),
    setNombre: (value: string) =>
      ejecutar(() =>
        state.setName(piece.id, value.normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, "")),
      ),
    setFuente: (value: string) => ejecutar(() => state.setTypography({ font_id: value })),
    setContorno: (value: string | null) =>
      ejecutar(() => state.setTypography({ outline_color: value })),
    setGrosorContorno: (value: number) =>
      ejecutar(() => state.setTypography({ outline_width: value })),
    setVista: (value: KitVista) => state.setView({ camera: value }),
    setMostrarShort: (value: boolean) => state.setView({ hiddenPieceIds: value ? [] : ["short"] }),
    marcarGuardado,
    undo,
    redo,
  };
}

export type DisenoEditor = ReturnType<typeof useDisenoEditor>;
