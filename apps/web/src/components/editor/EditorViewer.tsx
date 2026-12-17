"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { KitPreview, type KitPatron } from "@/components/kit/KitPreview";
import dynamic from "next/dynamic";
import type { MarcadoresPantalla } from "@/components/kit/r3f/anclas";
import type { KitCanvas3DHandle } from "@/components/kit/kit3d/KitCanvas3D";
const KitCanvas3D = dynamic(() => import("@/components/kit/r3f/KitR3F").then((m) => m.KitR3F), {
  ssr: false,
  loading: () => <p role="status">Cargando visor 3D…</p>,
});
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Slider } from "@/components/ui/Slider";
import type { Plantilla } from "@/lib/plantillas";
import { Ico } from "./icons";
import type { DisenoEditor } from "./useDisenoEditor";
import type { Logos, TabId } from "./ControlsPanel";

const VISTAS = [
  { id: "frente", label: "Frente", short: "Frente", angle: 0 },
  { id: "espalda", label: "Espalda", short: "Espalda", angle: 180 },
  { id: "izq", label: "Manga izq", short: "M. izq", angle: -60 },
  { id: "der", label: "Manga der", short: "M. der", angle: 60 },
] as const;
type VistaId = (typeof VISTAS)[number]["id"] | "libre";

const MODO: Record<string, string> = {
  frente: "FRENTE",
  espalda: "ESPALDA",
  izq: "MANGA IZQ",
  der: "MANGA DER",
};
const ESTILOS: { id: KitPatron; label: string }[] = [
  { id: "solido", label: "Sólido" },
  { id: "franjas", label: "Franjas" },
  { id: "bandas", label: "Banda" },
  { id: "hex", label: "Hex" },
  { id: "esports", label: "Esports" },
];
const AUTO_SPEED = 20;

const norm = (a: number) => ((a % 360) + 360) % 360;
const shortest = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

function vistaTexto(a: number) {
  const n = norm(a);
  const d = Math.min(n, 360 - n, Math.abs(n - 180));
  if (d < 8) return n > 90 && n < 270 ? "TRASERA" : "FRONTAL";
  return "3/4";
}

export interface EditorViewerProps {
  editor: DisenoEditor;
  plantilla: Plantilla;
  logos?: Logos;
  autoGiro: boolean;
  /** El usuario tomó el control (arrastre, vista fija): apaga el giro automático. */
  onAutoGiro: (v: boolean) => void;
  onIrATab: (tab: TabId) => void;
}

/**
 * Visor del editor: visor React Three Fiber con modelos GLB con giro libre, vistas, zoom, HUD y hotspots.
 * Mantiene fallback automático a KitPreview SVG si WebGL2 no está disponible.
 * El ref apunta al contenedor del kit (su <canvas> o <svg> es el que se exporta a PNG).
 */
export const EditorViewer = forwardRef<HTMLDivElement, EditorViewerProps>(function EditorViewer(
  { editor, plantilla, logos, autoGiro, onAutoGiro, onIrATab },
  kitRef,
) {
  const reduced = useReducedMotion();
  const [zoom, setZoom] = useState(100);
  const [vistaSel, setVistaSel] = useState<VistaId>("frente");
  const [webglOk, setWebglOk] = useState(true);
  const { appearance: diseno } = editor;
  const auto = autoGiro && !reduced;

  const rotRef = useRef<HTMLDivElement>(null);
  const canvas3dRef = useRef<KitCanvas3DHandle>(null);
  const modoRef = useRef<HTMLSpanElement>(null);
  const vistaRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cbRef = useRef({ setVista: editor.setVista, onAutoGiro });
  const s = useRef({
    ang: 0,
    inicio: 0,
    desde: 0,
    pitch: 6,
    target: null as number | null,
    auto: false,
    drag: false,
    visible: true,
    reduced: false,
    running: false,
    last: 0,
    lastX: 0,
    lastY: 0,
    back: false,
    sel: "frente",
  });
  const kickRef = useRef<() => void>(() => {});
  const escudoRef = useRef<HTMLButtonElement>(null);
  const dorsalRef = useRef<HTMLButtonElement>(null);
  // Los marcadores siguen la prenda 3D: se posicionan por DOM, sin re-render de React.
  const moverMarcadores = useCallback((m: MarcadoresPantalla) => {
    for (const [el, p] of [
      [escudoRef.current, m.escudo],
      [dorsalRef.current, m.dorsal],
    ] as const) {
      if (!el) continue;
      el.style.left = `${p.x.toFixed(2)}%`;
      el.style.top = `${p.y.toFixed(2)}%`;
      el.style.visibility = p.visible ? "visible" : "hidden";
    }
  }, []);

  useEffect(() => {
    cbRef.current = { setVista: editor.setVista, onAutoGiro };
  }, [editor.setVista, onAutoGiro]);

  const apply = useCallback(() => {
    const st = s.current;
    const a = norm(st.ang);
    const back = a > 90 && a < 270;
    const rot = back ? a - 180 : a <= 90 ? a : a - 360;
    canvas3dRef.current?.setPose(a, st.pitch);
    const el = rotRef.current;
    if (el && !webglOk) {
      el.style.transform = `rotateY(${rot.toFixed(2)}deg)`;
      el.style.filter = `brightness(${(1 - 0.4 * Math.abs(Math.sin((rot * Math.PI) / 180))).toFixed(3)})`;
    }
    if (modoRef.current) modoRef.current.textContent = MODO[st.sel] ?? "LIBRE";
    if (vistaRef.current) vistaRef.current.textContent = vistaTexto(a);
    if (back !== st.back) {
      st.back = back;
      cbRef.current.setVista(back ? "espalda" : "frente");
    }
  }, [webglOk]);

  useEffect(() => {
    s.current.auto = auto;
    s.current.reduced = reduced;
    if (auto) {
      s.current.target = null;
      s.current.sel = "libre";
    }
    kickRef.current();
  }, [auto, reduced]);

  useEffect(() => {
    const st = s.current;
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - st.last) / 1000);
      st.last = t;
      if (!st.drag) {
        if (st.target !== null) {
          const progreso = Math.min(1, (t - st.inicio) / 320);
          const d = shortest(st.target - st.desde);
          if (progreso >= 1) {
            st.ang = st.target;
            st.target = null;
          } else st.ang = st.desde + d * (1 - Math.pow(1 - progreso, 3));
        } else if (st.auto) st.ang += dt * AUTO_SPEED;
      }
      apply();
      if (st.visible && !st.drag && (st.target !== null || st.auto)) requestAnimationFrame(tick);
      else st.running = false;
    };
    kickRef.current = () => {
      if (st.running || !st.visible) return;
      if (st.drag || (st.target === null && !st.auto)) return;
      st.running = true;
      st.last = performance.now();
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      st.visible = Boolean(e?.isIntersecting);
      kickRef.current();
    });
    if (stageRef.current) io.observe(stageRef.current);
    apply();
    kickRef.current();
    return () => {
      io.disconnect();
      st.visible = false;
    };
  }, [apply]);

  const sel = (id: VistaId) => {
    s.current.sel = id;
    setVistaSel(id);
  };

  const goTo = (angle: number, id: VistaId) => {
    const st = s.current;
    cbRef.current.onAutoGiro(false);
    st.auto = false;
    sel(id);
    if (st.reduced) {
      st.target = null;
      st.ang = angle;
      apply();
    } else {
      // Gira por el camino corto desde el ángulo actual.
      st.desde = st.ang;
      st.inicio = performance.now();
      st.target = st.ang + shortest(angle - st.ang);
      kickRef.current();
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (webglOk) return;
    const st = s.current;
    st.drag = true;
    st.target = null;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    cbRef.current.onAutoGiro(false);
    st.auto = false;
    sel("libre");
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = s.current;
    if (!st.drag) return;
    st.ang += (e.clientX - st.lastX) * 0.6;
    st.pitch = Math.max(-18, Math.min(22, st.pitch + (e.clientY - st.lastY) * 0.25));
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    apply();
  };
  const onPointerUp = () => {
    s.current.drag = false;
    kickRef.current();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const st = s.current;
    let t: number;
    if (e.key === "ArrowLeft") t = Math.round(st.ang / 15) * 15 - 15;
    else if (e.key === "ArrowRight") t = Math.round(st.ang / 15) * 15 + 15;
    else if (e.key === "Home") t = 0;
    else if (e.key === "End") t = 180;
    else return;
    e.preventDefault();
    goTo(t, e.key === "Home" ? "frente" : e.key === "End" ? "espalda" : "libre");
  };

  const mostrarShort = plantilla.tipo === "short" ? false : editor.mostrarShort;
  const alto = mostrarShort ? 490 : 340;
  const frente = editor.vista === "frente";
  const soloShort = plantilla.tipo === "short";
  const pct = (y: number) => `${(((y - 10) / alto) * 100).toFixed(1)}%`;

  return (
    <div className="bg-surface-lowest relative flex h-full min-h-0 flex-col overflow-hidden">
      {/* Área de giro */}
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="visor 3D"
        aria-label="Kit en 3D. Arrastra o usa las flechas izquierda y derecha para girar."
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className={`group/stage relative min-h-0 flex-1 cursor-grab touch-pan-y select-none overflow-hidden ${webglOk ? "bg-[#e6e7ea]" : "bg-[#181820]"} focus-visible:outline-offset-[-3px] active:cursor-grabbing`}
      >
        {/* HUD superior */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-center gap-2 p-3 sm:justify-between sm:p-4">
          <div className="bg-surface-high/80 border-outline-variant hidden rounded-lg border px-3 py-2 font-mono text-[11px] leading-5 tracking-[0.06em] backdrop-blur-md sm:block">
            <div className="text-on-surface-variant">
              MODO:{" "}
              <span ref={modoRef} className="text-primary font-semibold">
                FRENTE
              </span>
            </div>
            <div className="text-on-surface-variant">
              VISTA:{" "}
              <span ref={vistaRef} className="text-tertiary font-semibold">
                FRONTAL
              </span>
            </div>
          </div>
          <div
            role="group"
            aria-label="Estilo del kit"
            className="bg-surface-high/80 border-outline-variant pointer-events-auto flex rounded-lg border p-1 font-mono text-[11px] backdrop-blur-md"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {ESTILOS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={diseno.patron === p.id}
                onClick={() => editor.setPatron(p.id)}
                className={`rounded-md px-2 py-1.5 tracking-wider transition-colors sm:px-2.5 ${
                  diseno.patron === p.id
                    ? "bg-surface-highest text-primary font-bold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {webglOk && (
          <div ref={kitRef} className="absolute inset-0">
            <KitCanvas3D
              ref={canvas3dRef}
              colorCuerpo={diseno.colores.cuerpo}
              colorMangas={diseno.colores.mangas}
              colorVivos={diseno.colores.vivos}
              colorShort={diseno.colores.short}
              patron={diseno.patron}
              numero={diseno.numero}
              nombre={diseno.nombre}
              fuente={diseno.fuente}
              colorContorno={diseno.contorno ?? undefined}
              grosorContorno={diseno.grosorContorno}
              cuello={plantilla.cuello}
              manga={plantilla.manga}
              mostrarShort={mostrarShort}
              soloShort={soloShort}
              zoom={zoom}
              logos={{
                escudo: logos?.escudo?.url,
                sponsor: logos?.sponsor?.url,
              }}
              onWebGLUnavailable={() => setWebglOk(false)}
              onMarcadores={moverMarcadores}
              onOrbit={(angle, pitch) => {
                s.current.ang = angle;
                s.current.pitch = pitch;
                const back = norm(angle) > 90 && norm(angle) < 270;
                if (back !== s.current.back) {
                  s.current.back = back;
                  editor.setVista(back ? "espalda" : "frente");
                }
              }}
              onInteract={() => {
                s.current.target = null;
                s.current.auto = false;
                onAutoGiro(false);
                sel("libre");
              }}
            />
          </div>
        )}
        {!webglOk && (
          <div className="absolute inset-x-0 bottom-[9%] top-[16%] flex items-center justify-center [perspective:1100px] sm:top-[14%]">
            <div
              className="h-full max-w-full transition-transform duration-150 motion-reduce:transition-none"
              style={{
                aspectRatio: soloShort ? "300 / 240" : `400 / ${alto}`,
                transform: webglOk ? undefined : `scale(${zoom / 100})`,
              }}
            >
              <div
                ref={rotRef}
                className="relative h-full w-full will-change-transform [transform-style:preserve-3d]"
              >
                <div ref={kitRef} className="h-full w-full">
                  {
                    <KitPreview
                      className="h-full w-full"
                      colorCuerpo={diseno.colores.cuerpo}
                      colorMangas={diseno.colores.mangas}
                      colorVivos={diseno.colores.vivos}
                      colorShort={diseno.colores.short}
                      patron={diseno.patron}
                      numero={diseno.numero}
                      nombre={diseno.nombre}
                      cuello={plantilla.cuello}
                      manga={plantilla.manga}
                      vista={editor.vista}
                      mostrarShort={mostrarShort}
                      soloShort={soloShort}
                    />
                  }
                </div>
                {!soloShort && frente && (
                  <Hotspot
                    n={1}
                    tone="primary"
                    style={{ left: "38.8%", top: pct(124) }}
                    title="Escudo"
                    text="Pecho izquierdo"
                    onClick={() => onIrATab("logos")}
                  />
                )}
                {!soloShort && !frente && (
                  <Hotspot
                    n={2}
                    tone="tertiary"
                    style={{ left: "50%", top: pct(172) }}
                    title="Dorsal"
                    text={`#${diseno.numero || "–"}${diseno.nombre ? ` ${diseno.nombre.toUpperCase()}` : ""}`}
                    onClick={() => onIrATab("dorsal")}
                  />
                )}
              </div>
            </div>
          </div>
        )}
        {webglOk && !soloShort && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden={false}>
            <Hotspot
              innerRef={escudoRef}
              n={1}
              tone="primary"
              hidden
              title="Escudo"
              text="Pecho izquierdo"
              onClick={() => onIrATab("logos")}
            />
            <Hotspot
              innerRef={dorsalRef}
              n={2}
              tone="tertiary"
              hidden
              title="Dorsal"
              text={`#${diseno.numero || "–"}${diseno.nombre ? ` ${diseno.nombre.toUpperCase()}` : ""}`}
              onClick={() => onIrATab("dorsal")}
            />
          </div>
        )}
        {/* Con WebGL la sombra de contacto es real (ContactShadows); esta elipse solo cubre el fallback SVG. */}
        {!webglOk && (
          <div
            className="animate-breathe pointer-events-none absolute bottom-[7%] left-1/2 h-5 w-[40%] -translate-x-1/2 rounded-[50%] bg-black blur-md"
            aria-hidden="true"
          />
        )}
        <span
          className={`${webglOk ? "text-neutral-600" : "text-on-surface-variant/80"} pointer-events-none absolute bottom-2 left-4 hidden font-mono text-[11px] tracking-[0.08em] transition-opacity group-active/stage:opacity-0 sm:block`}
        >
          Arrastra para girar
        </span>
      </div>

      {!webglOk && (
        <p role="status" className="p-2 text-center text-xs">
          El visor 3D no está disponible (WebGL 2 ausente o error de carga). Mostrando vista 2D.
        </p>
      )}
      {/* Barra inferior: vistas + zoom */}
      <div className="bg-surface-high/80 border-outline-variant flex shrink-0 flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t px-3 py-2.5 backdrop-blur-md">
        <div
          role="group"
          aria-label="Vista de la prenda"
          className="bg-surface-lowest flex rounded-lg p-1 font-mono text-[11px]"
        >
          <button
            type="button"
            onClick={() => {
              s.current.pitch = 0;
              setZoom(100);
              goTo(0, "frente");
            }}
            className="rounded-md px-2.5 py-1.5"
          >
            Vista inicial
          </button>
          {VISTAS.map((v) => {
            const on = !auto && vistaSel === v.id;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={on}
                onClick={() => goTo(v.angle, v.id)}
                className={`rounded-md px-2.5 py-1.5 tracking-wider transition-colors sm:px-3 ${
                  on
                    ? "bg-surface-highest text-primary font-bold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="sm:hidden">{v.short}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            );
          })}
        </div>
        <label className="hidden items-center gap-3 sm:flex">
          <Ico name="zoom" className="text-on-surface-variant h-4 w-4" />
          <span className="sr-only">Zoom</span>
          <span className="w-36">
            <Slider value={zoom} onValueChange={setZoom} min={60} max={250} step={5} />
          </span>
          <output className="text-on-surface w-10 font-mono text-xs">{zoom}%</output>
        </label>
      </div>
    </div>
  );
});

function Hotspot({
  n,
  tone,
  title,
  text,
  style,
  innerRef,
  hidden,
  onClick,
}: {
  n: number;
  tone: "primary" | "tertiary";
  title: string;
  text: string;
  style?: React.CSSProperties;
  innerRef?: React.Ref<HTMLButtonElement>;
  /** Empieza oculto hasta que el visor 3D calcule su posición. */
  hidden?: boolean;
  onClick: () => void;
}) {
  const c =
    tone === "primary"
      ? { ping: "bg-primary/30", dot: "bg-primary", t: "text-primary" }
      : { ping: "bg-tertiary/30", dot: "bg-tertiary", t: "text-tertiary" };
  return (
    <button
      ref={innerRef}
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClick}
      aria-label={`${title}: ${text}. Editar`}
      className="group/pin pointer-events-auto absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full p-2"
      style={hidden ? { ...style, visibility: "hidden" } : style}
    >
      <span className="relative flex h-6 w-6 items-center justify-center">
        <span
          className={`absolute h-9 w-9 animate-ping rounded-full ${c.ping}`}
          aria-hidden="true"
        />
        <span
          className={`text-on-primary relative flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold shadow-lg ${c.dot}`}
        >
          {n}
        </span>
      </span>
      <span className="bg-surface-highest border-outline-variant pointer-events-none absolute left-1/2 top-full z-20 mt-1 hidden -translate-x-1/2 flex-col whitespace-nowrap rounded-lg border px-3 py-1.5 text-left font-mono text-[11px] shadow-xl group-hover/pin:flex group-focus-visible/pin:flex">
        <span className={`${c.t} font-semibold`}>{title}</span>
        <span className="text-on-surface-variant">{text}</span>
      </span>
    </button>
  );
}
