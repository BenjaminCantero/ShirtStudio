import { Box3, Mesh, Raycaster, Vector3, type Object3D } from "three";

export interface PuntoPantalla {
  /** Posición en % del lienzo. */
  x: number;
  y: number;
  /** La zona mira a la cámara (no está en la cara oculta). */
  visible: boolean;
}
export interface MarcadoresPantalla {
  escudo: PuntoPantalla;
  dorsal: PuntoPantalla;
}
export interface Anclas {
  escudo: Vector3;
  dorsal: Vector3;
}

/**
 * Ancla cada marcador sobre la superficie real: lanza un rayo contra Front/Back en la
 * posición relativa del pecho izquierdo y del centro de la espalda (proporciones del SVG).
 */
export function calcularAnclas(objeto: { getObjectByName: (n: string) => unknown }): Anclas | null {
  const frente = objeto.getObjectByName("Front");
  const espalda = objeto.getObjectByName("Back");
  if (!(frente instanceof Mesh) || !(espalda instanceof Mesh)) return null;
  frente.updateWorldMatrix(true, false);
  espalda.updateWorldMatrix(true, false);
  const caja = new Box3().setFromObject(frente);
  const cx = (caja.min.x + caja.max.x) / 2;
  const ancho = caja.max.x - caja.min.x;
  const alto = caja.max.y - caja.min.y;
  const rayo = new Raycaster();
  const punto = (malla: Object3D, x: number, y: number, z: number, dz: number) => {
    rayo.set(new Vector3(x, y, z), new Vector3(0, 0, dz));
    return rayo.intersectObject(malla)[0]?.point ?? new Vector3(x, y, 0);
  };
  return {
    escudo: punto(frente, cx - 0.26 * ancho, caja.max.y - 0.31 * alto, 3, -1),
    dorsal: punto(espalda, cx, caja.max.y - 0.47 * alto, -3, 1),
  };
}
