"use client";

import {
  Suspense,
  forwardRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  Box3,
  Vector3,
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  type Material,
  NeutralToneMapping,
  SRGBColorSpace,
  type BufferGeometry,
  type MeshPhysicalMaterial,
  type Texture,
} from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { cargarImagen } from "@/lib/composicion/imagenes";
import { cargarMascaras, componerZona } from "@/lib/composicion/canvas";
import { cargarFuente } from "@/lib/composicion/fuentes";
import {
  colorSeguro,
  mapasAtlas,
  zonas,
  zonasAfectadas,
  type KitVisualInput,
} from "@/lib/composicion/zonas";
import type { KitCanvas3DHandle, KitCanvas3DProps } from "../kit3d/KitCanvas3D";
import { adaptarKit } from "./adaptador";
import { ErrorVisor } from "./ErrorVisor";
import { calcularAnclas, type Anclas, type MarcadoresPantalla, type PuntoPantalla } from "./anclas";
import {
  ANISOTROPIA_MAX,
  aplicarMapasAtlas,
  crearMaterialTela,
  liberarMaterialTela,
  teñirSheen,
} from "./materialTela";
import { EntornoEstudio, FONDO_ESTUDIO, LUCES_ESTUDIO } from "./escena";

const FOV = 38;

function Progreso() {
  const { active, progress, errors } = useProgress();
  return (
    <div
      role="status"
      className="pointer-events-none absolute bottom-0 left-0 right-0 text-center text-xs text-neutral-700"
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
  onSuelo,
  onAnclas,
}: {
  url: string;
  entrada: KitVisualInput;
  onEstado: (url: string, mensaje: string) => void;
  onSuelo: (url: string, y: number) => void;
  onAnclas?: (anclas: Anclas) => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const gltf = useGLTF(url, false, true, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  const [objeto] = useState(() => {
    const copia = gltf.scene.clone(true);
    copia.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry = (o.geometry as BufferGeometry).clone();
        o.material = crearMaterialTela(o.material as Material);
        o.castShadow = o.receiveShadow = true;
      }
    });
    return copia;
  });
  const gl = useThree((s) => s.gl);
  const anisotropia = Math.min(ANISOTROPIA_MAX, gl.capabilities.getMaxAnisotropy());
  const mapasCargados = useRef<Texture[]>([]);
  const anterior = useRef<KitVisualInput | undefined>(undefined);
  const texturas = useRef<Record<string, CanvasTexture>>({});
  const invalidate = useThree((s) => s.invalidate);
  // El suelo de las sombras de contacto sigue al borde inferior real del modelo cargado.
  useEffect(() => {
    onSuelo(url, new Box3().setFromObject(objeto).min.y);
  }, [objeto, onSuelo, url]);
  // Puntos 3D de los marcadores de zona (escudo en el pecho, dorsal en la espalda).
  useEffect(() => {
    const anclas = calcularAnclas(objeto);
    if (anclas) {
      onAnclas?.(anclas);
      invalidate();
    }
  }, [objeto, onAnclas, invalidate]);
  // Mapas opcionales del atlas: cargan en segundo plano y la malla procedural cubre el hueco.
  useEffect(() => {
    let cancelado = false;
    const cargadas = mapasCargados.current;
    objeto.traverse((o) => {
      const zona = o instanceof Mesh && zonas.find((z) => z.malla === o.name);
      if (!zona || !(o instanceof Mesh)) return;
      void aplicarMapasAtlas(o.material as MeshPhysicalMaterial, mapasAtlas, zona.id, o.name).then(
        (texturas) => {
          if (cancelado) texturas.forEach((t) => t.dispose());
          else {
            cargadas.push(...texturas);
            if (texturas.length) invalidate();
          }
        },
      );
    });
    return () => {
      cancelado = true;
    };
  }, [objeto, invalidate]);
  useEffect(() => {
    let cancelado = false;
    const inicio = performance.now();
    void (async () => {
      const afectadas = zonasAfectadas(anterior.current, entrada).filter(
        (id) => objeto.getObjectByName(zonas.find((zona) => zona.id === id)!.malla) instanceof Mesh,
      );
      if (afectadas.length === 0) return;
      const mascaras = await cargarMascaras();
      // Solo las tipografías de las zonas con texto; si una falla se usa la pila de respaldo.
      await Promise.all(
        [
          ...new Set(
            afectadas
              .filter((id) => entrada.zonas[id]!.nombre || entrada.zonas[id]!.dorsal)
              .map((id) => entrada.zonas[id]!.fuente ?? ""),
          ),
        ].map((f) => cargarFuente(f || undefined)),
      );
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
          // Mipmaps + anisotropía: sin ellos el patrón fino y el texto centellean de costado.
          textura.generateMipmaps = true;
          textura.minFilter = LinearMipmapLinearFilter;
          textura.magFilter = LinearFilter;
          textura.anisotropy = anisotropia;
          textura.colorSpace = SRGBColorSpace;
          texturas.current[id] = textura;
          (malla.material as MeshPhysicalMaterial).map = textura;
          (malla.material as MeshPhysicalMaterial).needsUpdate = true;
        }
        teñirSheen(malla.material as MeshPhysicalMaterial, colorSeguro(entrada.zonas[id]!.color));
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
  }, [entrada, objeto, invalidate, onEstado, url, anisotropia]);
  useEffect(
    () => () => {
      Object.values(texturas.current).forEach((t) => t.dispose());
      mapasCargados.current.forEach((t) => t.dispose());
      objeto.traverse((o) => {
        if (o instanceof Mesh) {
          (o.geometry as BufferGeometry).dispose();
          liberarMaterialTela(o.material as MeshPhysicalMaterial);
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

/** Proyecta los anclajes a pantalla tras cada frame y los entrega sin pasar por React. */
function Marcadores({
  anclas,
  onMarcadores,
}: {
  anclas: React.RefObject<Anclas | null>;
  onMarcadores: (m: MarcadoresPantalla) => void;
}) {
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const a = anclas.current;
    if (!a) return;
    const proyectar = (p: Vector3, normalZ: number): PuntoPantalla => {
      const mirando = (camera.position.z - p.z) * normalZ > 0.15 * camera.position.distanceTo(p);
      v.copy(p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100, visible: mirando };
    };
    onMarcadores({ escudo: proyectar(a.escudo, 1), dorsal: proyectar(a.dorsal, -1) });
  });
  return null;
}

interface Interaccion {
  onOrbit?: (angle: number, pitch: number) => void;
  onInteract?: () => void;
  /** Posición en pantalla de los marcadores de zona, actualizada en cada frame. */
  onMarcadores?: (m: MarcadoresPantalla) => void;
}
const Camara = forwardRef<KitCanvas3DHandle, { zoom: number; soloShort?: boolean } & Interaccion>(
  function Camara({ zoom, soloShort, onOrbit, onInteract }, ref) {
    const controles = useRef<Controls>(null);
    const { camera, invalidate, size } = useThree();
    // Encuadre: el kit (alto×ancho en m) debe caber en vertical y en horizontal según el aspecto.
    const medias = soloShort ? { alto: 0.3, ancho: 0.32 } : { alto: 0.72, ancho: 0.5 };
    const tanMedioFov = Math.tan((FOV * Math.PI) / 360);
    const distancia =
      Math.max(
        medias.alto / tanMedioFov,
        medias.ancho / (tanMedioFov * (size.width / size.height)),
      ) * 1.22;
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
    // En pantallas estrechas el HUD superior ocupa más alto relativo: baja el encuadre un 8 %.
    useEffect(() => {
      if (!(camera instanceof PerspectiveCamera)) return;
      if (size.width < 640)
        camera.setViewOffset(
          size.width,
          size.height,
          0,
          -size.height * 0.08,
          size.width,
          size.height,
        );
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      invalidate();
    }, [camera, size.width, size.height, invalidate]);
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
    const anclas = useRef<Anclas | null>(null);
    const onAnclas = useCallback((a: Anclas) => {
      anclas.current = a;
    }, []);
    const [suelos, setSuelos] = useState<Record<string, number>>({});
    const onSuelo = useCallback(
      (url: string, y: number) =>
        setSuelos((prev) => (prev[url] === y ? prev : { ...prev, [url]: y })),
      [],
    );
    const suelo = Math.min(0, ...Object.values(suelos));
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
        <ErrorVisor onError={onWebGLUnavailable}>
          <Canvas
            frameloop="demand"
            dpr={[1, 2]}
            shadows
            camera={{ position: [0, 0.625, 1.85], fov: FOV, near: 0.05, far: 30 }}
            onCreated={({ gl }) =>
              gl.domElement.addEventListener("webglcontextlost", (e) => {
                e.preventDefault();
                onWebGLUnavailable?.();
              })
            }
            gl={{
              preserveDrawingBuffer: true,
              antialias: true,
              // Khronos PBR Neutral: tonemap pensado para producto; conserva el tono de los
              // colores de equipo (ACES vira rojos/azules saturados).
              toneMapping: NeutralToneMapping,
              toneMappingExposure: 1,
            }}
          >
            <color attach="background" args={[FONDO_ESTUDIO]} />
            <EntornoEstudio />
            <directionalLight
              position={LUCES_ESTUDIO.posicion}
              intensity={LUCES_ESTUDIO.intensidad}
              castShadow
              shadow-mapSize={[LUCES_ESTUDIO.sombra, LUCES_ESTUDIO.sombra]}
              shadow-bias={-0.0004}
              shadow-normalBias={0.012}
              shadow-radius={5}
              shadow-camera-left={-1.1}
              shadow-camera-right={1.1}
              shadow-camera-top={1.6}
              shadow-camera-bottom={-0.3}
              shadow-camera-near={0.5}
              shadow-camera-far={7}
            />
            <ContactShadows
              position={[0, suelo - 0.002, 0]}
              opacity={0.38}
              scale={2.6}
              blur={2.6}
              far={1.3}
              resolution={512}
              color="#25252d"
            />
            <Suspense fallback={null}>
              {visual.camiseta && (
                <Modelo
                  url="/models/tshirt.glb"
                  entrada={visual}
                  onEstado={onEstado}
                  onSuelo={onSuelo}
                  onAnclas={onAnclas}
                />
              )}
              {visual.short && (
                <Modelo
                  url="/models/short.glb"
                  entrada={visual}
                  onEstado={onEstado}
                  onSuelo={onSuelo}
                />
              )}
            </Suspense>
            {props.onMarcadores && <Marcadores anclas={anclas} onMarcadores={props.onMarcadores} />}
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
          className="absolute bottom-2 right-4 text-right text-xs text-neutral-600"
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
        onMarcadores={props.onMarcadores}
      />
    );
  },
);
