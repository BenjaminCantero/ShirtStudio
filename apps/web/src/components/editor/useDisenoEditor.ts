"use client";

import { useCallback, useEffect, useMemo, useReducer } from "react";
import type { KitPatron, KitVista } from "@/components/kit/KitPreview";
import type { KitColores, Plantilla } from "@/lib/plantillas";

export type ZonaColor = keyof KitColores;

export interface Diseno {
  colores: KitColores;
  patron: KitPatron;
  numero: string;
  nombre: string;
}

interface State {
  present: Diseno;
  past: Diseno[];
  future: Diseno[];
  /** Clave de la última edición agrupable (arrastre de color, tecleo). */
  lastKey: string | null;
  /** Revisión actual y revisión guardada: guardado = iguales. */
  rev: number;
  savedRev: number;
  vista: KitVista;
  mostrarShort: boolean;
}

type Action =
  | { type: "color"; zona: ZonaColor; value: string }
  | { type: "patron"; value: KitPatron }
  | { type: "numero"; value: string }
  | { type: "nombre"; value: string }
  | { type: "vista"; value: KitVista }
  | { type: "short"; value: boolean }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "guardar" };

const HISTORY_LIMIT = 100;

function edit(state: State, next: Diseno, key: string): State {
  const merge = state.lastKey === key;
  return {
    ...state,
    present: next,
    past: merge ? state.past : [...state.past, state.present].slice(-HISTORY_LIMIT),
    future: [],
    lastKey: key,
    rev: state.rev + 1,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "color":
      if (state.present.colores[action.zona] === action.value) return state;
      return edit(
        state,
        { ...state.present, colores: { ...state.present.colores, [action.zona]: action.value } },
        `color:${action.zona}`,
      );
    case "patron":
      if (state.present.patron === action.value) return state;
      return edit(state, { ...state.present, patron: action.value }, "patron");
    case "numero":
      if (state.present.numero === action.value) return state;
      return edit(state, { ...state.present, numero: action.value }, "numero");
    case "nombre":
      if (state.present.nombre === action.value) return state;
      return edit(state, { ...state.present, nombre: action.value }, "nombre");
    case "vista":
      return { ...state, vista: action.value };
    case "short":
      return { ...state, mostrarShort: action.value };
    case "undo": {
      const prev = state.past[state.past.length - 1];
      if (!prev) return state;
      return {
        ...state,
        present: prev,
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future],
        lastKey: null,
        rev: state.rev + 1,
      };
    }
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return {
        ...state,
        present: next,
        past: [...state.past, state.present],
        future: rest,
        lastKey: null,
        rev: state.rev + 1,
      };
    }
    case "guardar":
      return { ...state, savedRev: state.rev, lastKey: null };
  }
}

function init(plantilla: Plantilla): State {
  return {
    present: {
      colores: { ...plantilla.preset.colores },
      patron: plantilla.preset.patron,
      numero: plantilla.preset.numero,
      nombre: plantilla.preset.nombre,
    },
    past: [],
    future: [],
    lastKey: null,
    rev: 0,
    savedRev: 0,
    vista: "frente",
    mostrarShort: plantilla.tipo !== "camiseta",
  };
}

/** Estado local del diseño con undo/redo y atajos Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z y Ctrl+Y. */
export function useDisenoEditor(plantilla: Plantilla) {
  const [state, dispatch] = useReducer(reducer, plantilla, init);

  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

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

  return useMemo(
    () => ({
      diseno: state.present,
      vista: state.vista,
      mostrarShort: state.mostrarShort,
      guardado: state.rev === state.savedRev,
      puedeDeshacer: state.past.length > 0,
      puedeRehacer: state.future.length > 0,
      setColor: (zona: ZonaColor, value: string) => dispatch({ type: "color", zona, value }),
      setPatron: (value: KitPatron) => dispatch({ type: "patron", value }),
      setNumero: (value: string) => dispatch({ type: "numero", value }),
      setNombre: (value: string) => dispatch({ type: "nombre", value }),
      setVista: (value: KitVista) => dispatch({ type: "vista", value }),
      setMostrarShort: (value: boolean) => dispatch({ type: "short", value }),
      marcarGuardado: () => dispatch({ type: "guardar" }),
      undo,
      redo,
    }),
    [state, undo, redo],
  );
}

export type DisenoEditor = ReturnType<typeof useDisenoEditor>;
