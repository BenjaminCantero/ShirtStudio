// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createKitDesignSchema, type DesignDto, type KitDesign } from "@shirtstudio/shared";
import { ToastProvider } from "@/components/ui/Toast";
import { plantillaMeta } from "@/lib/kitPresentation";
import type * as DesignsModule from "@/lib/servicios/designs";
import { ApiError, designsApi } from "@/lib/servicios/designs";
import { EditorWorkspace } from "./EditorWorkspace";

vi.mock("@/lib/servicios/designs", async (original) => ({
  ...(await original<typeof DesignsModule>()),
  designsApi: { create: vi.fn(), update: vi.fn(), get: vi.fn() },
}));
// El compositor WebGL se verifica en sus pruebas y en el navegador local.
vi.mock("./EditorViewer", () => ({
  EditorViewer: ({ editor }: { editor: { appearance: unknown } }) => (
    <output data-testid="visor">{JSON.stringify(editor.appearance)}</output>
  ),
}));

let stored: DesignDto;
const model = "conjunto-franjas";
const mount = (id?: string) =>
  render(
    <ToastProvider>
      <EditorWorkspace modelSlug={model} designId={id} />
    </ToastProvider>,
  );
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const dorsal = () => fireEvent.click(screen.getByRole("tab", { name: "Dorsal" }));
const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
const save = () => click("Guardar en Mis diseños");
const appearance = () =>
  JSON.parse(screen.getByTestId("visor").textContent) as {
    contorno: string | null;
    numero: string;
    nombre: string;
    patron: string;
  };

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/editor?model=conjunto-franjas");
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("1024"),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  });
  const persist = (body: { datos?: unknown; nombre?: string }, id = crypto.randomUUID()) => {
    const datos = createKitDesignSchema(plantillaMeta(model)).parse(body.datos ?? stored.datos);
    stored = {
      id,
      nombre: body.nombre ?? stored.nombre,
      datos,
      schemaVersion: 2,
      miniatura: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return Promise.resolve(structuredClone(stored));
  };
  vi.mocked(designsApi.create).mockImplementation((body) => persist(body, body.id));
  vi.mocked(designsApi.update).mockImplementation((id, body) => persist(body, id));
  vi.mocked(designsApi.get).mockImplementation(() => Promise.resolve(structuredClone(stored)));
});
afterEach(cleanup);

describe("Editor integrado con Zustand y zundo", () => {
  it("edita controles, deshace y rehace, guarda KitDesign y reabre idéntico sin recrear capas", async () => {
    const view = mount();
    fireEvent.click(screen.getByRole("tab", { name: "Patrón" }));
    click(/Esports.*Paneles y líneas neón/);
    dorsal();
    fill("Número (0 a 99)", "10");
    fill("Nombre (máx. 12 letras)", "ÁLVAREZ");
    click("Contorno: Rojo");
    const edited = screen.getByTestId("visor").textContent;
    click("Deshacer");
    expect(appearance().contorno).toBeNull();
    click("Rehacer");
    expect(screen.getByTestId("visor").textContent).toBe(edited);
    save();
    await screen.findByText("Diseño guardado en Mis diseños.");
    const data = structuredClone(stored.datos);
    expect(data).toMatchObject({ typography: { outline_color: "#EF4444" } });
    view.unmount();
    mount(stored.id);
    await waitFor(() => expect(screen.getByTestId("visor").textContent).toBe(edited));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Deshacer" }).disabled).toBe(true);
    save();
    await waitFor(() => expect(designsApi.update).toHaveBeenCalled());
    expect(stored.datos).toEqual(data);
  });

  it.each(["NOMBRE", ""])(
    "conserva fuente y contorno sin dorsal, nombre %s, incluso tras borrarlo y recrearlo",
    async (name) => {
      const view = mount();
      dorsal();
      fill("Número (0 a 99)", "");
      fill("Nombre (máx. 12 letras)", name);
      fireEvent.change(screen.getByLabelText("Tipografía"), { target: { value: "anton" } });
      click("Contorno: Amarillo");
      const edited = screen.getByTestId("visor").textContent;
      save();
      await screen.findByText("Diseño guardado en Mis diseños.");
      view.unmount();
      mount(stored.id);
      await waitFor(() => expect(screen.getByTestId("visor").textContent).toBe(edited));
      dorsal();
      fill("Número (0 a 99)", "07");
      save();
      await waitFor(() => expect(designsApi.update).toHaveBeenCalled());
      expect((stored.datos as KitDesign).layers.find((l) => l.type === "dorsal")).toMatchObject({
        content: "07",
        font_id: "anton",
        outline_color: "#FACC15",
      });
    },
  );

  it("mantiene cambios pendientes si se edita durante la petición y bloquea doble guardado", async () => {
    let finish!: (value: DesignDto) => void;
    vi.mocked(designsApi.create).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    mount();
    dorsal();
    fill("Nombre (máx. 12 letras)", "ANTES");
    save();
    save();
    expect(designsApi.create).toHaveBeenCalledTimes(1);
    const sent = vi.mocked(designsApi.create).mock.calls[0]![0];
    fill("Nombre (máx. 12 letras)", "DESPUÉS");
    finish({
      id: sent.id!,
      nombre: sent.nombre,
      datos: sent.datos,
      schemaVersion: 2,
      miniatura: null,
      createdAt: "2026-12-17",
      updatedAt: "2026-12-17",
    });
    await screen.findByText("Diseño guardado en Mis diseños.");
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("reintenta un create confirmado con 409 actualizando el mismo ID", async () => {
    vi.mocked(designsApi.create).mockRejectedValueOnce(new ApiError("Existe", 409));
    mount();
    save();
    await screen.findByText("Diseño guardado en Mis diseños.");
    const sent = vi.mocked(designsApi.create).mock.calls[0]![0];
    expect(designsApi.update).toHaveBeenCalledWith(sent.id, {
      nombre: sent.nombre,
      datos: sent.datos,
    });
  });

  it("los atajos operan sobre zundo y la vista no entra al historial", () => {
    mount();
    click("Mostrar short");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Deshacer" }).disabled).toBe(true);
    dorsal();
    fill("Nombre (máx. 12 letras)", "TECLADO");
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    expect(appearance().nombre).not.toBe("TECLADO");
    fireEvent.keyDown(window, { key: "y", ctrlKey: true });
    expect(appearance().nombre).toBe("TECLADO");
  });
});
