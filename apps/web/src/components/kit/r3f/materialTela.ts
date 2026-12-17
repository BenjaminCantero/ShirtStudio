import {
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  type Material,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { mapasDeZona, type MapasZona } from "@/lib/composicion/mapas";
import {
  CELDAS_MALLA,
  LADO_TILE_MALLA,
  REPETICION_MALLA,
  alturasMalla,
  normalesDesdeAlturas,
} from "@/lib/composicion/tela";

/** Anisotropía máxima pedida: más no aporta a la distancia de vista de un maniquí. */
export const ANISOTROPIA_MAX = 8;

interface TileMalla {
  normal: DataTexture;
  altura: DataTexture;
}
let tile: TileMalla | undefined;

function datos(bytes: Uint8Array<ArrayBuffer>) {
  const t = new DataTexture(bytes, LADO_TILE_MALLA, LADO_TILE_MALLA, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(REPETICION_MALLA, REPETICION_MALLA);
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = ANISOTROPIA_MAX;
  t.colorSpace = NoColorSpace; // datos, no color: sin conversión sRGB
  t.needsUpdate = true;
  return t;
}

/**
 * Tile procedural compartido por todas las prendas (≈340 KB en GPU con mipmaps, 256² RGBA ×2:
 * normal y altura). Vive todo el ciclo de la página: no se libera al desmontar un modelo.
 */
export function tileProcedural(): TileMalla {
  if (!tile) {
    const alturas = alturasMalla(LADO_TILE_MALLA, CELDAS_MALLA);
    const normal = datos(new Uint8Array(normalesDesdeAlturas(alturas, LADO_TILE_MALLA, 5)));
    const gris = new Uint8Array(alturas.length * 4);
    alturas.forEach((v, i) => {
      gris.fill(Math.round(v * 255), i * 4, i * 4 + 3);
      gris[i * 4 + 3] = 255;
    });
    tile = { normal, altura: datos(gris) };
  }
  return tile;
}

/**
 * Material de poliéster deportivo: rugosidad alta, sheen suave (la fibra dispersa luz en el
 * contorno, que MeshStandardMaterial no modela) y microrrelieve de malla. Se usa
 * MeshPhysicalMaterial solo por `sheen`; sin clearcoat/transmisión/iridiscencia para no pagar
 * esas rutas del shader. Prioridad de mapas: los del GLB > los del atlas > malla procedural.
 */
export function crearMaterialTela(original?: Material): MeshPhysicalMaterial {
  const src = original as Partial<MeshStandardMaterial> | undefined;
  const material = new MeshPhysicalMaterial({
    roughness: 0.84,
    metalness: 0,
    sheen: 0.45,
    sheenRoughness: 0.6,
    sheenColor: new Color("#f2f2f6"),
    envMapIntensity: 1,
    side: DoubleSide,
  });
  const procedural = tileProcedural();
  if (src?.normalMap) {
    // Pliegues horneados del GLB: la malla fina se añade como relieve de segunda capa.
    material.normalMap = src.normalMap;
    material.normalScale = src.normalScale?.clone() ?? new Vector2(1, 1);
    material.bumpMap = procedural.altura;
    material.bumpScale = 0.6;
  } else {
    material.normalMap = procedural.normal;
    material.normalScale = new Vector2(0.9, 0.9);
  }
  if (src?.aoMap) {
    material.aoMap = src.aoMap;
    material.aoMapIntensity = src.aoMapIntensity ?? 1;
  }
  material.userData.origen = { normalGlb: Boolean(src?.normalMap), aoGlb: Boolean(src?.aoMap) };
  return material;
}

const cargador = new TextureLoader();
async function cargarDato(url: string) {
  const t = await cargador.loadAsync(url);
  t.colorSpace = NoColorSpace;
  t.flipY = false; // convención glTF: UV (0,0) arriba a la izquierda
  t.anisotropy = ANISOTROPIA_MAX;
  return t;
}

/**
 * Aplica los mapas que declare kit-atlas.json solo donde el GLB no aportó el suyo.
 * Un archivo ausente o corrupto se registra y se ignora: la malla procedural sigue activa.
 */
export async function aplicarMapasAtlas(
  material: MeshPhysicalMaterial,
  mapasAtlas: unknown,
  zonaId: string,
  nombreMalla: string,
): Promise<Texture[]> {
  const m: MapasZona = mapasDeZona(mapasAtlas, zonaId, nombreMalla);
  const origen = material.userData.origen as { normalGlb: boolean; aoGlb: boolean };
  const cargadas: Texture[] = [];
  const intentar = async (url: string | undefined, usar: (t: Texture) => void) => {
    if (!url) return;
    try {
      const t = await cargarDato(url);
      cargadas.push(t);
      usar(t);
    } catch (error) {
      console.warn(`Mapa del atlas no disponible, se usa la malla procedural: ${url}`, error);
    }
  };
  await Promise.all([
    !origen.normalGlb &&
      intentar(m.normal, (t) => {
        // Pliegues del atlas: pasan a normalMap y la malla procedural baja a relieve fino.
        material.normalMap = t;
        material.normalScale = new Vector2(1, 1);
        material.bumpMap = tileProcedural().altura;
        material.bumpScale = 0.6;
      }),
    !origen.aoGlb &&
      intentar(m.ao, (t) => {
        material.aoMap = t;
        material.aoMapIntensity = 1;
      }),
    !origen.normalGlb &&
      !m.normal &&
      intentar(m.malla?.url, (t) => {
        // Normal de malla del atlas sustituye a la procedural.
        t.wrapS = t.wrapT = RepeatWrapping;
        t.flipY = true;
        const r = m.malla?.repeticion ?? REPETICION_MALLA;
        t.repeat.set(r, r);
        material.normalMap = t;
      }),
  ]);
  if (cargadas.length) material.needsUpdate = true;
  return cargadas;
}
