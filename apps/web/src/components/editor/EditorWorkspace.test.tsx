// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createKitDesignSchema, type DesignDto, type KitDesign } from "@shirtstudio/shared";
import { ToastProvider } from "@/components/ui/Toast";
import { plantillaMeta } from "@/lib/kitPresentation";
import type * as DesignsModule from "@/lib/servicios/designs";
import { ApiError, designsApi } from "@/lib/servicios/designs";
import type { DisenoEditor } from "./useDisenoEditor";
import { KIT_SEEDS } from "@/lib/kitSeeds";
import { EditorWorkspace } from "./EditorWorkspace";

vi.mock("@/lib/servicios/designs", async (original) => ({
  ...(await original<typeof DesignsModule>()),
  designsApi: { create: vi.fn(), update: vi.fn(), get: vi.fn() },
}));
// El compositor WebGL se verifica en sus pruebas y en el navegador local.
vi.mock("./EditorViewer", () => ({
  EditorViewer: ({ editor }: { editor: DisenoEditor }) => (
    <>
      <output data-testid="visor">{JSON.stringify(editor.appearance)}</output>
      <button
        onClick={() =>
          editor.store.setState({ design: { ...editor.design, template_version: 99 } })
        }
      >
        Simular documento inválido
      </button>
    </>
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
    value: vi.fn((query: string) => ({
      matches: query.includes("1024"),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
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
  it("sin model muestra el selector intencional de Develop y permite elegir plantilla", () => {
    render(
      <ToastProvider>
        <EditorWorkspace />
      </ToastProvider>,
    );
    expect(screen.getByRole("heading", { name: "Elige una plantilla para empezar" })).toBeTruthy();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === `/editor?model=${model}`),
    ).toBe(true);
    expect(screen.queryByTestId("visor")).toBeNull();
  });

  it("abre por ID sin model un v2 de PR #8, edita, deshace y guarda sin pérdida", async () => {
    const old = structuredClone(KIT_SEEDS.find((seed) => seed.slug === model)!.design);
    expect(old).not.toHaveProperty("typography");
    stored = {
      id: crypto.randomUUID(),
      nombre: "Guardado con PR #8",
      datos: old,
      schemaVersion: 2,
      miniatura: null,
      createdAt: "2026-12-17",
      updatedAt: "2026-12-17",
    };
    render(
      <ToastProvider>
        <EditorWorkspace designId={stored.id} />
      </ToastProvider>,
    );
    await screen.findByTestId("visor");
    dorsal();
    const previousName = appearance().nombre;
    fill("Nombre (máx. 12 letras)", "LEGADO");
    click("Deshacer");
    expect(appearance().nombre).toBe(previousName);
    save();
    await screen.findByText("Diseño guardado en Mis diseños.");
    expect(stored.datos).toEqual(old);
    expect(designsApi.create).not.toHaveBeenCalled();
    expect(window.location.pathname).not.toBe("/mis-disenos");
  });

  it("móvil permite editar desde BottomSheet y ocultar/abrir las herramientas", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    mount();
    expect(screen.getByRole("region", { name: "Herramientas y resumen" })).toBeTruthy();
    dorsal();
    fill("Nombre (máx. 12 letras)", "MÓVIL");
    expect(appearance().nombre).toBe("MÓVIL");
    click("Ocultar herramientas");
    expect(screen.queryByLabelText("Nombre (máx. 12 letras)")?.closest(".hidden")).toBeTruthy();
    click("Mostrar herramientas");
    click("Deshacer");
    expect(appearance().nombre).not.toBe("MÓVIL");
  });

  it("agrupa nombre, número, grosor y color/hex por gesto, conserva clics discretos", () => {
    mount();
    dorsal();
    const original = appearance().nombre;
    fill("Nombre (máx. 12 letras)", "A");
    fill("Nombre (máx. 12 letras)", "AB");
    fill("Nombre (máx. 12 letras)", "ABC");
    fireEvent.blur(screen.getByLabelText("Nombre (máx. 12 letras)"));
    click("Deshacer");
    expect(appearance().nombre).toBe(original);
    click("Rehacer");
    expect(appearance().nombre).toBe("ABC");
    const originalNumber = appearance().numero;
    fill("Número (0 a 99)", "1");
    fill("Número (0 a 99)", "10");
    fireEvent.blur(screen.getByLabelText("Número (0 a 99)"));
    click("Deshacer");
    expect(appearance().numero).toBe(originalNumber);
    click("Rehacer");
    expect(appearance().numero).toBe("10");
    const slider = screen.getByRole("slider", { name: /Grosor/ });
    fireEvent.change(slider, { target: { value: "8" } });
    fireEvent.change(slider, { target: { value: "12" } });
    fireEvent.pointerUp(slider);
    click("Deshacer");
    expect((slider as HTMLInputElement).value).toBe("5");
    click("Rehacer");
    expect((slider as HTMLInputElement).value).toBe("12");
    fireEvent.click(screen.getByRole("tab", { name: "Color" }));
    const hex = screen.getByLabelText<HTMLInputElement>("Cuerpo: código hex");
    const originalHex = hex.value;
    fill("Cuerpo: código hex", "#123456");
    fill("Cuerpo: código hex", "#234567");
    fireEvent.blur(hex);
    click("Deshacer");
    expect(hex.value).toBe(originalHex);
    click("Rehacer");
    expect(hex.value).toBe("#234567");
    const color = screen.getByLabelText("Cuerpo: selector de color");
    fireEvent.change(color, { target: { value: "#345678" } });
    fireEvent.change(color, { target: { value: "#456789" } });
    fireEvent.blur(color);
    click("Deshacer");
    expect(hex.value).toBe("#234567");
    click("Cuerpo: Rojo");
    click("Cuerpo: Azul");
    click("Deshacer");
    expect(hex.value).toBe("#ef4444");
    click("Deshacer");
    expect(hex.value).toBe("#234567");
  });

  it.each([false, true])(
    "rechaza el documento inválido antes de enviar, existente %s",
    async (existing) => {
      if (existing) {
        mount();
        save();
        await screen.findByText("Diseño guardado en Mis diseños.");
        vi.mocked(designsApi.create).mockClear();
      } else mount();
      click("Simular documento inválido");
      save();
      expect(
        screen
          .getAllByRole("alert")
          .some((node) =>
            node.textContent?.includes("No se puede guardar: el diseño no es válido"),
          ),
      ).toBe(true);
      expect(designsApi.create).not.toHaveBeenCalled();
      expect(designsApi.update).not.toHaveBeenCalled();
    },
  );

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
