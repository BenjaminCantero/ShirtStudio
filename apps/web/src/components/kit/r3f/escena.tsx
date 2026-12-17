import { Environment, Lightformer } from "@react-three/drei";
import { BackSide } from "three";

/** Fondo claro neutro del estudio (también color de la escena). */
export const FONDO_ESTUDIO = "#e6e7ea";

/**
 * Entorno de estudio procedural: pantallas de luz (softboxes) sobre una bóveda gris cálida.
 * Se renderiza una vez a un cubemap de 256 px para el IBL, sin descargar ningún HDRI
 * (cero bytes de red, sin licencias de terceros, sin dependencia de CDN).
 */
export function EntornoEstudio() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.75}>
      {/* Bóveda: aporta la luz ambiente difusa de una sala de estudio. */}
      <mesh scale={50}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshBasicMaterial color="#b9b6b4" side={BackSide} toneMapped={false} />
      </mesh>
      {/* Softbox principal, alto y ligeramente a la izquierda de la cámara. */}
      <Lightformer
        form="rect"
        intensity={3.2}
        color="#fff6ec"
        position={[-2.5, 3.2, 3]}
        scale={[4, 3, 1]}
        target={[0, 0.6, 0]}
      />
      {/* Relleno lateral frío, más suave. */}
      <Lightformer
        form="rect"
        intensity={1.4}
        color="#e8eeff"
        position={[3.5, 1.2, 2]}
        scale={[3, 4, 1]}
        target={[0, 0.6, 0]}
      />
      {/* Contraluz alto: marca el borde de hombros y mangas. */}
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#ffffff"
        position={[0, 3, -3.5]}
        scale={[5, 2, 1]}
        target={[0, 0.6, 0]}
      />
      {/* Rebote del suelo claro: evita que la parte baja caiga en negro. */}
      <Lightformer
        form="rect"
        intensity={0.9}
        color="#fff"
        position={[0, -1.5, 1.5]}
        rotation-x={Math.PI / 2}
        scale={[6, 6, 1]}
      />
    </Environment>
  );
}

/** Luz direccional única con sombras suaves: aporta la sombra propia de mangas y cuello. */
export const LUCES_ESTUDIO = {
  posicion: [-1.6, 2.6, 2.4] as const,
  intensidad: 1.9,
  sombra: 1024,
};
