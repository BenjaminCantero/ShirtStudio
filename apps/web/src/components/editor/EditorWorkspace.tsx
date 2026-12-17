"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSession } from "@/app/providers";
import { useToast } from "@/components/ui/Toast";
import { plantillaPorSlug, type Plantilla } from "@/lib/plantillas";
import { prepararLogo, validarLogo } from "@/lib/composicion/imagenes";
import { BottomSheet } from "./BottomSheet";
import { ControlsPanel, type LogoSlot, type Logos, type TabId } from "./ControlsPanel";
import { EditorToolbar } from "./EditorToolbar";
import { EditorViewer } from "./EditorViewer";
import { InspectorPanel } from "./InspectorPanel";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { TemplatePicker } from "./TemplatePicker";
import { useDisenoEditor } from "./useDisenoEditor";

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

function Editor({ plantilla }: { plantilla: Plantilla }) {
  const editor = useDisenoEditor(plantilla);
  const { session } = useSession();
  const { toast } = useToast();
  const esEscritorio = useEsEscritorio();
  const visorRef = useRef<HTMLDivElement>(null);
  const [nombreDiseno, setNombreDiseno] = useState(`${plantilla.nombre} (borrador)`);
  const [avisoLogin, setAvisoLogin] = useState(false);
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

  const guardar = () => {
    if (!session.user) {
      setAvisoLogin(true);
      toast({ type: "info", message: "Inicia sesión para guardar en Mis diseños." });
      return;
    }
    // TODO (API): persistir el diseño (plantilla, colores, patrón, dorsal, logos).
    editor.marcarGuardado();
    toast({ type: "success", message: "Diseño guardado en Mis diseños." });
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

  const loginHref = `/iniciar-sesion?next=${encodeURIComponent(`/editor?model=${plantilla.slug}`)}`;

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
      diseno={editor.diseno}
      logos={logos}
      haySesion={Boolean(session.user)}
      avisoLogin={avisoLogin}
      loginHref={loginHref}
      onGuardar={guardar}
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
        guardado={editor.guardado}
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

export function EditorWorkspace({ modelSlug }: { modelSlug?: string }) {
  const plantilla = plantillaPorSlug(modelSlug);
  if (!plantilla) return <TemplatePicker notFound={Boolean(modelSlug)} />;
  return <Editor key={plantilla.slug} plantilla={plantilla} />;
}
