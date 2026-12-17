// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { PLANTILLAS } from "@/lib/plantillas";
import { useDisenoEditor } from "./useDisenoEditor";

it("suscribe slices: selección no renderiza y cámara conserva apariencia y acciones", () => {
  let renders = 0;
  const { result, unmount } = renderHook(() => {
    renders++;
    return useDisenoEditor(PLANTILLAS[0]!);
  });
  const first = result.current;
  const count = renders;
  act(() => first.store.getState().setView({ selectedLayerId: "selección", activeZoneId: "zona" }));
  expect(renders).toBe(count);
  act(() => first.setVista("espalda"));
  expect(result.current.appearance).toBe(first.appearance);
  expect(result.current.setNombre).toBe(first.setNombre);
  expect(result.current.setPatron).toBe(first.setPatron);
  expect(result.current.undo).toBe(first.undo);
  act(() => {
    result.current.beginEdit("nombre");
    result.current.setNombre("A");
    result.current.setNombre("AB");
    result.current.endEdit();
  });
  expect(result.current.appearance.nombre).toBe("AB");
  expect(result.current.store.temporal.getState().pastStates).toHaveLength(1);
  act(() => result.current.undo());
  expect(result.current.appearance.nombre).toBe(first.appearance.nombre);
  unmount();
});
