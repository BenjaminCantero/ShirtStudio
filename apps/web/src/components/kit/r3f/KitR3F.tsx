"use client";

import {
  Suspense,
  Component,
  forwardRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  CanvasTexture,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  DoubleSide,
  type BufferGeometry,
} from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { cargarImagen } from "@/lib/composicion/imagenes";
import { cargarMascaras, componerZona } from "@/lib/composicion/canvas";
import { zonas, zonasAfectadas, type KitVisualInput } from "@/lib/composicion/zonas";
import type { KitCanvas3DHandle, KitCanvas3DProps } from "../kit3d/KitCanvas3D";
import { adaptarKit } from "./adaptador";

class ErrorVisor extends Component<{ children: React.ReactNode }, { error: boolean }> {
  override state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  override render() {
    return this.state.error ? (
      <p role="alert">No se pudo cargar el kit 3D. Recarga el editor para reintentar.</p>
    ) : (
      this.props.children
    );
  }
}

function Progreso() {
  const { active, progress, errors } = useProgress();
  return (
    <div
      role="status"
      className="pointer-events-none absolute bottom-0 left-0 right-0 text-center text-xs"
      aria-live="polite"
    >
      {errors.length ? (
        "No se pudo cargar el modelo. Recarga el editor."
      ) : active ? (
        <>
          Cargando modelo… <progress aria-label="Carga del modelo" value={progress} max={100} />{" "}
          {Math.round(progress)}%
        </>
      ) : null}
    </div>
  );
}

function Modelo({
  url,
  entrada,
  onEstado,
}: {
  url: string;
  entrada: KitVisualInput;
  onEstado: (url: string, mensaje: string) => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const gltf = useGLTF(url, false, true, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  const [objeto] = useState(() => {
    const copia = gltf.scene.clone(true);
    copia.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry = (o.geometry as BufferGeometry).clone();
        o.material = new MeshStandardMaterial({
          roughness: 0.92,
          side: DoubleSide,
        });
      }
    });
    return copia;
  });
  const anterior = useRef<KitVisualInput | undefined>(undefined);
  const texturas = useRef<Record<string, CanvasTexture>>({});
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let cancelado = false;
    const inicio = performance.now();
    void (async () => {
      const afectadas = zonasAfectadas(anterior.current, entrada).filter(
        (id) => objeto.getObjectByName(zonas.find((zona) => zona.id === id)!.malla) instanceof Mesh,
      );
      if (afectadas.length === 0) return;
      const mascaras = await cargarMascaras();
      await document.fonts.ready;
      const imagenes: Record<string, HTMLCanvasElement> = {};
      const fallos: string[] = [];
      const urls = [
        ...new Set(
          afectadas
            .flatMap((id) => [entrada.zonas[id]!.logo, entrada.zonas[id]!.sponsor])
            .filter((u): u is string => Boolean(u)),
        ),
      ];
      await Promise.all(
        urls.map(async (url) => {
          try {
            imagenes[url] = await cargarImagen(url);
          } catch (error) {
            fallos.push(error instanceof Error ? error.message : "Logo no disponible.");
          }
        }),
      );
      if (cancelado) return;
      for (const id of afectadas) {
        const zona = zonas.find((z) => z.id === id)!;
        const malla = objeto.getObjectByName(zona.malla);
        if (!(malla instanceof Mesh)) continue;
        let textura = texturas.current[id];
        if (!textura) {
          textura = new CanvasTexture(document.createElement("canvas"));
          textura.flipY = false;
          textura.generateMipmaps = false;
          textura.minFilter = LinearFilter;
          textura.colorSpace = SRGBColorSpace;
          texturas.current[id] = textura;
          (malla.material as MeshStandardMaterial).map = textura;
          (malla.material as MeshStandardMaterial).needsUpdate = true;
        }
        componerZona(textura.image, id, entrada.zonas[id]!, mascaras[id]!, imagenes);
        textura.needsUpdate = true;
      }
      if (cancelado) return;
      anterior.current = entrada;
      onEstado(url, fallos.join(" ") || "Kit 3D listo.");
      invalidate();
      requestAnimationFrame(() => {
        if (!cancelado)
          performance.measure("kit_actualizacion", {
            start: inicio,
            end: performance.now(),
            detail: { zonas: afectadas },
          });
      });
    })().catch((error: unknown) => {
      if (!cancelado) setError(error);
    });
    return () => {
      cancelado = true;
    };
  }, [entrada, objeto, invalidate, onEstado, url]);
  useEffect(
    () => () => {
      Object.values(texturas.current).forEach((t) => t.dispose());
      objeto.traverse((o) => {
        if (o instanceof Mesh) {
          (o.geometry as BufferGeometry).dispose();
          (o.material as MeshStandardMaterial).dispose();
        }
      });
    },
    [objeto],
  );
  if (error)
    throw error instanceof Error
      ? error
      : new Error("No se pudo componer la zona", { cause: error });
  return <primitive object={objeto} dispose={null} />;
}

interface Interaccion {
  onOrbit?: (angle: number, pitch: number) => void;
  onInteract?: () => void;
}
const Camara = forwardRef<KitCanvas3DHandle, { zoom: number; soloShort?: boolean } & Interaccion>(
  function Camara({ zoom, soloShort, onOrbit, onInteract }, ref) {
    const controles = useRef<Controls>(null);
    const { camera, invalidate, size } = useThree();
    const distancia = (soloShort ? 0.9 : 1.85) * Math.max(1, (size.height / size.width) * 0.9);
    const centro = soloShort ? 0.275 : 0.625;
    useImperativeHandle(
      ref,
      () => ({
        setPose(angle, pitch = 0) {
          const yaw = (angle * Math.PI) / 180;
          const elevacion = (Math.max(-30, Math.min(30, pitch)) * Math.PI) / 180;
          const r = distancia / (zoom / 100);
          camera.position.set(
            Math.sin(yaw) * Math.cos(elevacion) * r,
            centro + Math.sin(elevacion) * r,
            Math.cos(yaw) * Math.cos(elevacion) * r,
          );
          controles.current?.target.set(0, centro, 0);
          controles.current?.update();
          invalidate();
        },
      }),
      [camera, centro, distancia, invalidate, zoom],
    );
    useEffect(() => {
      const direccion = camera.position.clone().sub(controles.current!.target).normalize();
      camera.position
        .copy(controles.current!.target)
        .addScaledVector(direccion, distancia / (zoom / 100));
      controles.current!.update();
      invalidate();
    }, [camera, distancia, zoom, invalidate]);
    return (
      <OrbitControls
        onStart={onInteract}
        onChange={() => {
          if (controles.current)
            onOrbit?.(
              (controles.current.getAzimuthalAngle() * 180) / Math.PI,
              90 - (controles.current.getPolarAngle() * 180) / Math.PI,
            );
        }}
        ref={controles}
        target={[0, centro, 0]}
        enablePan={false}
        enableDamping={false}
        minDistance={distancia / 2.5}
        maxDistance={distancia / 0.6}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(2 * Math.PI) / 3}
      />
    );
  },
);

export interface KitVisualViewerProps extends Interaccion {
  entrada: KitVisualInput;
  zoom?: number;
  onWebGLUnavailable?: () => void;
}

export const KitVisualViewer = forwardRef<KitCanvas3DHandle, KitVisualViewerProps>(
  function KitVisualViewer(props, ref) {
    const { entrada } = props;
    const [estados, setEstados] = useState<Record<string, string>>({});
    const onEstado = useCallback(
      (url: string, mensaje: string) => setEstados((prev) => ({ ...prev, [url]: mensaje })),
      [],
    );
    // La identidad depende de valores visuales; la órbita no recompone las zonas.
    const clave = JSON.stringify(entrada);
    const visual = useMemo(() => JSON.parse(clave) as KitVisualInput, [clave]);
    const onWebGLUnavailable = props.onWebGLUnavailable;
    const [disponible] = useState(() => {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return Boolean(gl);
    });
    useEffect(() => {
      if (!disponible) onWebGLUnavailable?.();
    }, [disponible, onWebGLUnavailable]);
    if (!disponible) return null;
    return (
      <div className="relative h-full w-full" onPointerDown={(e) => e.stopPropagation()}>
        <ErrorVisor>
          <Canvas
            frameloop="demand"
            dpr={[1, 2]}
            camera={{ position: [0, 0.625, 1.85], fov: 45, near: 0.01, far: 30 }}
            gl={{ preserveDrawingBuffer: true }}
          >
            <color attach="background" args={["#181820"]} />
            <ambientLight intensity={1.5} />
            <directionalLight position={[2, 3, 4]} intensity={2} />
            <directionalLight position={[-2, 1, -3]} intensity={1.5} />
            <Suspense fallback={null}>
              {visual.camiseta && (
                <Modelo url="/models/tshirt.glb" entrada={visual} onEstado={onEstado} />
              )}
              {visual.short && (
                <Modelo url="/models/short.glb" entrada={visual} onEstado={onEstado} />
              )}
            </Suspense>
            <Camara
              ref={ref}
              zoom={props.zoom ?? 100}
              soloShort={!entrada.camiseta}
              onOrbit={props.onOrbit}
              onInteract={props.onInteract}
            />
          </Canvas>
        </ErrorVisor>
        <Progreso />
        <p
          role="status"
          aria-live="polite"
          className="absolute bottom-5 left-0 right-0 text-center text-xs"
        >
          {[...new Set(Object.values(estados))].join(" ")}
        </p>
      </div>
    );
  },
);

/** Puente temporal del editor: el visor público recibe KitVisualInput. */
export const KitR3F = forwardRef<KitCanvas3DHandle, KitCanvas3DProps & Interaccion>(
  function KitR3F(props, ref) {
    return (
      <KitVisualViewer
        ref={ref}
        entrada={adaptarKit(props)}
        zoom={props.zoom}
        onWebGLUnavailable={props.onWebGLUnavailable}
        onOrbit={props.onOrbit}
        onInteract={props.onInteract}
      />
    );
  },
);
