"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { KitPreview, type KitPreviewProps, type KitVista } from "./KitPreview";
import { KitCanvas3D, type KitCanvas3DHandle } from "./kit3d/KitCanvas3D";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

export interface KitStageProps extends Pick<
  KitPreviewProps,
  | "colorCuerpo"
  | "colorMangas"
  | "colorVivos"
  | "colorShort"
  | "patron"
  | "numero"
  | "nombre"
  | "cuello"
  | "manga"
  | "mostrarShort"
> {
  /** Etiqueta HUD de la barra superior. */
  label?: string;
  /** Gira sola al montar (se ignora con prefers-reduced-motion). */
  autoRotate?: boolean;
  /** Muestra los hotspots de escudo y dorsal. */
  hotspots?: boolean;
  className?: string;
  /** Alto del área de giro (clases de Tailwind). */
  stageClassName?: string;
}

type Preset = "frente" | "espalda" | "tres" | "libre";

const PRESETS: { id: Exclude<Preset, "libre">; label: string; angle: number }[] = [
  { id: "frente", label: "FRENTE", angle: 0 },
  { id: "espalda", label: "ESPALDA", angle: 180 },
  { id: "tres", label: "3/4", angle: 35 },
];

const PATRON = {
  solido: "Sólido",
  franjas: "Franjas",
  bandas: "Banda",
  hex: "Hexágonos",
  esports: "Esports",
} as const;
const CUELLO = { redondo: "Redondo", v: "En V", polo: "Polo" } as const;
const AUTO_SPEED = 20; // grados por segundo

const norm = (a: number) => ((a % 360) + 360) % 360;
const shortest = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/**
 * Visor 3D de identidad: kit dentro de un marco "viewport" con HUD.
 * El giro es CSS (perspective + rotateY) y se actualiza por ref en rAF; solo se
 * re-renderiza el kit al cruzar los 90° (cambio frente/espalda).
 */
export function KitStage({
  colorCuerpo = "#a78bfa",
  colorMangas,
  colorVivos,
  colorShort,
  patron = "solido",
  numero = "10",
  nombre = "",
  cuello = "redondo",
  manga,
  mostrarShort = true,
  label = "VIEWPORT // KIT_LOCAL_2027",
  autoRotate = true,
  hotspots = true,
  className,
  stageClassName = "h-[400px] sm:h-[500px] lg:h-[560px]",
}: KitStageProps) {
  const reduced = useReducedMotion();
  const [vista, setVista] = useState<KitVista>("frente");
  const [preset, setPreset] = useState<Preset>("libre");
  const [autoPref, setAutoPref] = useState(autoRotate);
  const [webglOk, setWebglOk] = useState(true);
  const auto = autoPref && !reduced;

  const rotRef = useRef<HTMLDivElement>(null);
  const canvas3dRef = useRef<KitCanvas3DHandle>(null);
  const readRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const s = useRef({
    ang: 0,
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
  });
  const kickRef = useRef<() => void>(() => {});

  // Sincroniza flags que lee el bucle rAF.
  useEffect(() => {
    s.current.auto = auto;
    s.current.reduced = reduced;
    kickRef.current();
  }, [auto, reduced]);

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
    if (readRef.current)
      readRef.current.textContent = `ROT_Y ${String(Math.round(a) % 360).padStart(3, "0")}°`;
    if (back !== st.back) {
      st.back = back;
      setVista(back ? "espalda" : "frente");
    }
  }, [webglOk]);

  useEffect(() => {
    const st = s.current;
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - st.last) / 1000);
      st.last = t;
      if (!st.drag) {
        if (st.target !== null) {
          const d = shortest(st.target - st.ang);
          if (Math.abs(d) < 0.15) {
            st.ang = st.target;
            st.target = null;
          } else st.ang += d * Math.min(1, dt * 6);
        } else if (st.auto) st.ang += dt * AUTO_SPEED;
      }
      apply();
      const alive = st.visible && !st.drag && (st.target !== null || st.auto);
      if (alive) requestAnimationFrame(tick);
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

  const goTo = (angle: number) => {
    const st = s.current;
    setAutoPref(false);
    st.auto = false;
    if (st.reduced) {
      st.target = null;
      st.ang = angle;
      apply();
    } else {
      st.target = angle;
      kickRef.current();
    }
  };

  const onPreset = (p: (typeof PRESETS)[number]) => {
    setPreset(p.id);
    goTo(p.angle);
  };

  const onAuto = () => {
    if (reduced) return;
    const next = !autoPref;
    setAutoPref(next);
    s.current.auto = next;
    if (next) {
      s.current.target = null;
      setPreset("libre");
    }
    kickRef.current();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const st = s.current;
    st.drag = true;
    st.target = null;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    setPreset("libre");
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
    else if (e.key === "Home") t = Math.round(st.ang / 360) * 360;
    else if (e.key === "End") t = Math.round((st.ang - 180) / 360) * 360 + 180;
    else return;
    e.preventDefault();
    setPreset("libre");
    goTo(t);
  };

  const alto = mostrarShort ? 490 : 340;
  const pct = (y: number) => `${(((y - 10) / alto) * 100).toFixed(1)}%`;
  const frente = vista === "frente";

  return (
    <div
      className={`gradient-border bg-surface-lowest border-outline-variant relative overflow-hidden rounded-2xl border shadow-2xl shadow-black/50 ${className ?? ""}`}
    >
      {/* Barra HUD */}
      <div className="bg-surface-high/90 border-outline-variant flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="bg-surface-highest h-2.5 w-2.5 rounded-full" />
            <span className="bg-surface-highest h-2.5 w-2.5 rounded-full" />
            <span className="bg-surface-highest h-2.5 w-2.5 rounded-full" />
          </div>
          <span className="bg-outline-variant hidden h-4 w-px sm:block" aria-hidden="true" />
          <span className="text-primary hidden truncate font-mono text-[11px] font-semibold tracking-[0.08em] sm:block">
            {label}
          </span>
        </div>
        <div
          role="group"
          aria-label="Vista de la cámara"
          className="bg-surface-lowest flex rounded-lg p-1 font-mono text-[11px]"
        >
          {PRESETS.map((p) => {
            const on = preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => onPreset(p)}
                className={`rounded-md px-2.5 py-1.5 tracking-wider transition-colors ${
                  on
                    ? "bg-surface-highest text-primary font-bold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={auto}
            disabled={reduced}
            onClick={onAuto}
            title={
              reduced ? "Giro automático desactivado por preferencia de movimiento" : undefined
            }
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              auto
                ? "bg-surface-highest text-tertiary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${auto ? "bg-tertiary animate-pulse" : "bg-on-surface-variant"}`}
              aria-hidden="true"
            />
            AUTO
          </button>
        </div>
      </div>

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
        className={`group/stage bg-surface-lowest relative cursor-grab touch-pan-y select-none overflow-hidden focus-visible:outline-offset-[-3px] active:cursor-grabbing ${stageClassName}`}
      >
        <div className="bg-dots-primary absolute inset-0 opacity-30" aria-hidden="true" />
        <div
          className="bg-primary/15 pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] transition-colors duration-700"
          aria-hidden="true"
        />
        <div
          className="bg-tertiary/10 pointer-events-none absolute -bottom-10 -right-10 h-56 w-56 rounded-full blur-[100px]"
          aria-hidden="true"
        />

        <div className="absolute inset-x-0 bottom-[10%] top-[3%] flex items-center justify-center [perspective:1100px]">
          <div className="animate-float h-full max-w-full" style={{ aspectRatio: `400 / ${alto}` }}>
            <div
              ref={rotRef}
              className="relative h-full w-full will-change-transform [transform-style:preserve-3d]"
            >
              {webglOk ? (
                <KitCanvas3D
                  ref={canvas3dRef}
                  colorCuerpo={colorCuerpo}
                  colorMangas={colorMangas ?? colorCuerpo}
                  colorVivos={colorVivos ?? "#34d399"}
                  colorShort={colorShort ?? "#09090b"}
                  patron={patron}
                  cuello={cuello}
                  manga={manga ?? "corta"}
                  numero={numero}
                  nombre={nombre}
                  mostrarShort={mostrarShort}
                  onWebGLUnavailable={() => setWebglOk(false)}
                />
              ) : (
                <KitPreview
                  className="h-full w-full"
                  colorCuerpo={colorCuerpo}
                  colorMangas={colorMangas}
                  colorVivos={colorVivos}
                  colorShort={colorShort}
                  patron={patron}
                  numero={numero}
                  nombre={nombre}
                  cuello={cuello}
                  manga={manga}
                  mostrarShort={mostrarShort}
                  vista={vista}
                />
              )}
              {hotspots && frente && (
                <Hotspot
                  tone="primary"
                  style={{ left: "38.8%", top: pct(124) }}
                  title="ESCUDO // PECHO"
                  text="Zona editable: escudo del club"
                />
              )}
              {hotspots && !frente && (
                <Hotspot
                  tone="tertiary"
                  style={{ left: "50%", top: pct(172) }}
                  title="DORSAL // ESPALDA"
                  text={`#${numero}${nombre ? ` ${nombre.toUpperCase()}` : ""}`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Sombra de suelo */}
        <div
          className="animate-breathe absolute bottom-[6%] left-1/2 h-5 w-[44%] -translate-x-1/2 rounded-[50%] bg-black blur-md"
          aria-hidden="true"
        />
        <div
          className="bg-primary/20 absolute bottom-[5%] left-1/2 h-px w-[60%] -translate-x-1/2 blur-[2px]"
          aria-hidden="true"
        />
        <span className="text-on-surface-variant/80 pointer-events-none absolute bottom-3 left-4 font-mono text-[11px] tracking-[0.08em] transition-opacity group-active/stage:opacity-0">
          Arrastra para girar
        </span>
      </div>

      {/* Datos reales del diseño */}
      <div className="border-outline-variant bg-surface-high/70 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 font-mono text-[11px] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <Dato k="Patrón" v={PATRON[patron]} />
          <Dato k="Cuerpo" v={colorCuerpo.toUpperCase()} swatch={colorCuerpo} />
          <Dato k="Cuello" v={CUELLO[cuello]} />
        </div>
        <span className="text-tertiary flex items-center gap-2" aria-hidden="true">
          <span className="bg-tertiary h-1.5 w-1.5 animate-pulse rounded-full" />
          <span ref={readRef}>ROT_Y 000°</span>
        </span>
      </div>
    </div>
  );
}

function Dato({ k, v, swatch }: { k: string; v: string; swatch?: string }) {
  return (
    <span className="bg-surface-highest/80 flex items-center gap-2 rounded-lg px-2.5 py-1.5">
      <span className="text-on-surface-variant">{k}:</span>
      {swatch && (
        <span
          className="border-outline-strong h-3 w-3 rounded-full border transition-colors duration-500"
          style={{ backgroundColor: swatch }}
          aria-hidden="true"
        />
      )}
      <span className="text-on-surface font-semibold">{v}</span>
    </span>
  );
}

function Hotspot({
  tone,
  title,
  text,
  style,
}: {
  tone: "primary" | "tertiary";
  title: string;
  text: string;
  style: React.CSSProperties;
}) {
  const c =
    tone === "primary"
      ? { ping: "bg-primary/30", dot: "bg-primary", t: "text-primary" }
      : { ping: "bg-tertiary/30", dot: "bg-tertiary", t: "text-tertiary" };
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={`${title}: ${text}`}
      className="group/pin absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full p-2"
      style={style}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <span
          className={`absolute h-8 w-8 animate-ping rounded-full ${c.ping}`}
          aria-hidden="true"
        />
        <span className={`relative h-3 w-3 rounded-full shadow-lg ${c.dot}`} />
      </span>
      <span className="bg-surface-highest border-outline-variant pointer-events-none absolute left-1/2 top-full z-20 mt-1 hidden -translate-x-1/2 flex-col whitespace-nowrap rounded-lg border px-3 py-1.5 text-left font-mono text-[11px] shadow-xl group-hover/pin:flex group-focus-visible/pin:flex">
        <span className={`${c.t} font-semibold`}>{title}</span>
        <span className="text-on-surface-variant">{text}</span>
      </span>
    </button>
  );
}
