"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { useToast } from "@/components/ui/Toast";
import { ApiError, designsApi } from "@/lib/servicios/designs";
import { plantillaMeta, plantillaDeKit } from "@/lib/kitPresentation";
import { plantillaPorSlug, type Plantilla } from "@/lib/plantillas";
import { createKitDesignSchema, type DesignDto, type KitDesign } from "@shirtstudio/shared";
import { prepararLogo, validarLogo } from "@/lib/composicion/imagenes";
import { BottomSheet } from "./BottomSheet";
import { ControlsPanel, type LogoSlot, type Logos, type TabId } from "./ControlsPanel";
import { EditorToolbar } from "./EditorToolbar";
import { EditorViewer } from "./EditorViewer";
import { InspectorPanel } from "./InspectorPanel";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { TemplatePicker } from "./TemplatePicker";
import { useDisenoEditor } from "./useDisenoEditor";
import { useDisenoRemoto } from "./useDisenoRemoto";

const DESKTOP = "(min-width: 1024px)";

function useEsEscritorio() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(DESKTOP);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

/** Serializa el SVG del visor y lo rasteriza a PNG (2x) con un canvas. */
async function svgAPng(svg: SVGSVGElement): Promise<Blob> {
  const vb = svg.viewBox.baseVal;
  const escala = 2;
  const w = Math.round(vb.width * escala);
  const h = Math.round(vb.height * escala);
  const clon = svg.cloneNode(true) as SVGSVGElement;
  clon.setAttribute("width", String(w));
  clon.setAttribute("height", String(h));
  // var(--font-sans) no existe dentro de una imagen aislada.
  const xml = new XMLSerializer().serializeToString(clon).replaceAll("var(--font-sans), ", "");
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((ok, ko) => {
      img.onload = () => ok();
      img.onerror = () => ko(new Error("No se pudo leer el SVG"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas no disponible");
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((ok, ko) =>
      canvas.toBlob((b) => (b ? ok(b) : ko(new Error("No se pudo crear el PNG"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface Inicial {
  id: string;
  nombre: string;
  diseno: KitDesign;
}

function Editor({
  plantilla,
  inicial,
  onCreado,
}: {
  plantilla: Plantilla;
  inicial?: Inicial;
  onCreado: (id: string) => void;
}) {
  const editor = useDisenoEditor(plantilla, inicial?.diseno);
  const { toast } = useToast();
  const esEscritorio = useEsEscritorio();
  const visorRef = useRef<HTMLDivElement>(null);
  const [nombreDiseno, setNombreDiseno] = useState(
    inicial?.nombre ?? `${plantilla.nombre} (borrador)`,
  );
  const [designId, setDesignId] = useState<string | null>(inicial?.id ?? null);
  const [nombreGuardado, setNombreGuardado] = useState<string | null>(inicial?.nombre ?? null);
  const [guardando, setGuardando] = useState(false);
  // Candado síncrono: dos clics seguidos no lanzan dos guardados (el estado tarda un render).
  const guardandoRef = useRef(false);
  // Id del diseño nuevo, fijado desde el principio para que crear sea idempotente.
  const [idNuevo] = useState(() => crypto.randomUUID());
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [logos, setLogos] = useState<Logos>({});
  const [tab, setTab] = useState<TabId>("color");
  const [autoGiro, setAutoGiro] = useState(false);
  const reduced = useReducedMotion();

  // La ref es el dueño de las URLs; los contadores descartan validaciones antiguas.
  const logosRef = useRef(logos);
  const logoRevisiones = useRef<Record<LogoSlot, number>>({ escudo: 0, sponsor: 0 });
  useEffect(
    () => () => {
      logoRevisiones.current.escudo++;
      logoRevisiones.current.sponsor++;
      Object.values(logosRef.current).forEach((logo) => logo && URL.revokeObjectURL(logo.url));
    },
    [],
  );

  const onLogo = useCallback(async (slot: LogoSlot, f: File | null): Promise<string | null> => {
    const revision = ++logoRevisiones.current[slot];
    try {
      if (f) {
        const error = validarLogo(f);
        if (error) return error;
      }
      const reducido = f ? await prepararLogo(f) : null;
      if (revision !== logoRevisiones.current[slot]) return null;
      const anterior = logosRef.current[slot];
      const next = { ...logosRef.current };
      if (f && reducido) next[slot] = { name: f.name, url: URL.createObjectURL(reducido) };
      else delete next[slot];
      logosRef.current = next;
      setLogos(next);
      if (anterior) URL.revokeObjectURL(anterior.url);
      return null;
    } catch (error) {
      if (revision !== logoRevisiones.current[slot]) return null;
      return error instanceof Error ? error.message : "No se pudo leer el logo.";
    }
  }, []);

  const nombreActual = nombreDiseno.trim() || `${plantilla.nombre} (borrador)`;
  const sinGuardar = designId === null || !editor.guardado || nombreActual !== nombreGuardado;

  // Avisa al cerrar o recargar con cambios pendientes.
  // Un diseño nuevo sin tocar no avisa; en cuanto se edita (o se renombra) sí, aunque no se haya guardado nunca.
  const hayCambios =
    designId === null
      ? editor.hayEdiciones || nombreActual !== `${plantilla.nombre} (borrador)`
      : sinGuardar;
  useEffect(() => {
    if (!hayCambios) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [hayCambios]);

  const guardar = async () => {
    if (guardandoRef.current) return;
    editor.endEdit();
    const validado = createKitDesignSchema(plantillaMeta(plantilla.slug)).safeParse(
      editor.store.getState().design,
    );
    if (!validado.success) {
      const mensaje = `No se puede guardar: el diseño no es válido. ${validado.error.issues.map((issue) => issue.message).join("; ")}`;
      setErrorGuardado(mensaje);
      toast({ type: "error", message: mensaje });
      return;
    }
    guardandoRef.current = true;
    // Revisión y nombre enviados: ediciones durante la petición siguen contando como pendientes.
    const snapshot = editor.snapshot;
    const nombre = nombreActual;
    setGuardando(true);
    setErrorGuardado(null);
    try {
      const datos = validado.data;
      let guardado: DesignDto;
      if (designId) guardado = await designsApi.update(designId, { nombre, datos });
      else {
        try {
          guardado = await designsApi.create({ id: idNuevo, nombre, datos });
        } catch (e) {
          // 409: ese id ya se creó (reintento tras un corte): se actualiza en vez de duplicar.
          if (!(e instanceof ApiError) || e.status !== 409) throw e;
          guardado = await designsApi.update(idNuevo, { nombre, datos });
        }
      }
      if (!designId) {
        setDesignId(guardado.id);
        onCreado(guardado.id);
        const url = new URL(window.location.href);
        url.searchParams.set("model", plantilla.slug);
        url.searchParams.set("id", guardado.id);
        window.history.replaceState(null, "", url);
      }
      editor.marcarGuardado(snapshot);
      setNombreGuardado(nombre);
      toast({ type: "success", message: "Diseño guardado en Mis diseños." });
    } catch (e) {
      const mensaje = e instanceof ApiError ? e.message : "No se pudo guardar el diseño.";
      setErrorGuardado(mensaje);
      toast({ type: "error", message: mensaje });
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const exportarPng = async () => {
    const canvas = visorRef.current?.querySelector("canvas");
    const svg = visorRef.current?.querySelector("svg");
    if (!canvas && !svg) return;
    setExportando(true);
    try {
      const blob = canvas
        ? await new Promise<Blob>((ok, ko) =>
            canvas.toBlob(
              (b) => (b ? ok(b) : ko(new Error("No se pudo crear el PNG"))),
              "image/png",
            ),
          )
        : await svgAPng(svg!);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      const slug = nombreDiseno
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      a.download = `${slug || plantilla.slug}-${editor.vista}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast({ type: "success", message: "PNG exportado." });
    } catch {
      toast({ type: "error", message: "No se pudo exportar el PNG. Inténtalo de nuevo." });
    } finally {
      setExportando(false);
    }
  };

  const controles = (
    <ControlsPanel
      editor={editor}
      plantilla={plantilla}
      logos={logos}
      onLogo={onLogo}
      tab={tab}
      onTab={setTab}
    />
  );
  const inspector = (
    <InspectorPanel
      plantilla={plantilla}
      appearance={editor.appearance}
      logos={logos}
      guardando={guardando}
      errorGuardado={errorGuardado}
      onGuardar={() => void guardar()}
      onExportPng={() => void exportarPng()}
      exportando={exportando}
    />
  );
  const visor = (
    <EditorViewer
      ref={visorRef}
      editor={editor}
      plantilla={plantilla}
      logos={logos}
      autoGiro={autoGiro}
      onAutoGiro={setAutoGiro}
      onIrATab={setTab}
    />
  );

  return (
    <div className="flex h-[calc(100dvh-var(--nav-h))] min-h-0 flex-col">
      <EditorToolbar
        nombreDiseno={nombreDiseno}
        onNombreDiseno={setNombreDiseno}
        guardado={!sinGuardar}
        nuevo={designId === null}
        puedeDeshacer={editor.puedeDeshacer}
        puedeRehacer={editor.puedeRehacer}
        onUndo={editor.undo}
        onRedo={editor.redo}
        autoGiro={autoGiro}
        onAutoGiro={setAutoGiro}
        autoGiroBloqueado={reduced}
        puedeMostrarShort={plantilla.tipo === "conjunto"}
        mostrarShort={editor.mostrarShort}
        onMostrarShort={editor.setMostrarShort}
      />
      {editor.error && (
        <p role="alert" className="text-error-fg px-4 py-2 text-sm">
          {editor.error}
        </p>
      )}
      {Object.keys(logos).length > 0 && (
        <p role="status" className="text-on-surface-variant px-4 py-2 text-sm">
          Los logos son una vista previa local: no se guardan y se perderán al recargar.
        </p>
      )}
      {esEscritorio ? (
        <div className="grid min-h-0 flex-1 grid-cols-[21rem_minmax(0,1fr)_20rem]">
          <aside
            aria-label="Herramientas"
            className="bg-surface border-outline-variant flex min-h-0 flex-col border-r"
          >
            {controles}
          </aside>
          <main className="min-h-0">{visor}</main>
          <aside
            aria-label="Resumen y exportación"
            className="bg-surface border-outline-variant min-h-0 overflow-y-auto border-l"
          >
            {inspector}
          </aside>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <main className="min-h-0 flex-1">{visor}</main>
          <BottomSheet label="Herramientas y resumen">
            {controles}
            <div className="border-outline-variant border-t">{inspector}</div>
          </BottomSheet>
        </div>
      )}
    </div>
  );
}

function EstadoCarga({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[calc(100dvh-var(--nav-h))] items-center justify-center px-6 text-center">
      <div className="max-w-sm space-y-4">{children}</div>
    </div>
  );
}

export function EditorWorkspace({
  modelSlug,
  designId,
}: {
  modelSlug?: string;
  designId?: string;
}) {
  // Diseño creado en esta sesión: ya está en memoria, no hay que volver a pedirlo al servidor.
  const [creado, setCreado] = useState<string | null>(null);
  const aCargar = designId && designId !== creado ? designId : null;
  const remoto = useDisenoRemoto(aCargar);

  if (remoto.estado === "cargando")
    return (
      <EstadoCarga>
        <p role="status" className="text-on-surface-variant text-sm">
          Cargando diseño…
        </p>
      </EstadoCarga>
    );
  if (remoto.estado === "error")
    return (
      <EstadoCarga>
        <h1 className="text-on-surface text-xl font-black uppercase">No se pudo abrir el diseño</h1>
        <p role="alert" className="text-error-fg text-sm">
          {remoto.error}
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" onClick={remoto.reintentar}>
            Reintentar
          </Button>
          <LinkButton href="/mis-disenos" variant="ghost">
            Volver a Mis diseños
          </LinkButton>
        </div>
      </EstadoCarga>
    );

  let kit: KitDesign | undefined;
  let plantilla = plantillaPorSlug(modelSlug);
  let inicial: Inicial | undefined;
  if (remoto.estado === "listo") {
    kit = remoto.dto.datos as KitDesign;
    plantilla = plantillaDeKit(kit);
    if (!plantilla)
      return (
        <EstadoCarga>
          <p role="alert" className="text-error-fg text-sm">
            Este diseño usa una plantilla que ya no está disponible.
          </p>
          <LinkButton href="/mis-disenos" variant="ghost">
            Volver a Mis diseños
          </LinkButton>
        </EstadoCarga>
      );
    inicial = { id: remoto.dto.id, nombre: remoto.dto.nombre, diseno: kit };
  }
  if (!plantilla) return <TemplatePicker notFound={Boolean(modelSlug)} />;
  return (
    <Editor
      key={`${plantilla.slug}:${inicial?.id ?? "nuevo"}`}
      plantilla={plantilla}
      inicial={inicial}
      onCreado={setCreado}
    />
  );
}
