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
  Texture,
  UnsignedByteType,
  Vector2,
  type Material,
  type MeshStandardMaterial,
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
let usosTile = 0;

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

function crearTile(): TileMalla {
  const alturas = alturasMalla(LADO_TILE_MALLA, CELDAS_MALLA);
  const normal = datos(new Uint8Array(normalesDesdeAlturas(alturas, LADO_TILE_MALLA, 5)));
  const gris = new Uint8Array(alturas.length * 4);
  alturas.forEach((v, i) => {
    gris.fill(Math.round(v * 255), i * 4, i * 4 + 3);
    gris[i * 4 + 3] = 255;
  });
  return { normal, altura: datos(gris) };
}

/**
 * Tile procedural compartido (≈ 680 KB en GPU con mipmaps, normal + altura de 256²) con
 * recuento de usos: se crea con el primer material y se libera al soltar el último.
 */
export function adquirirTile(): TileMalla {
  usosTile++;
  return (tile ??= crearTile());
}
export function liberarTile() {
  if (usosTile === 0) return;
  if (--usosTile === 0 && tile) {
    tile.normal.dispose();
    tile.altura.dispose();
    tile = undefined;
  }
}
/** Solo para tests. */
export function usosTileActivos() {
  return usosTile;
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
    // Sheen tenue y teñido con el color de la zona (ver `teñirSheen`): un velo blanco
    // aclararía los oscuros y difuminaría la silueta contra el fondo claro.
    sheen: 0.3,
    sheenRoughness: 0.55,
    sheenColor: new Color("#808080"),
    envMapIntensity: 1,
    side: DoubleSide,
  });
  const procedural = adquirirTile();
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

/** Intensidad del normal de detalle (malla deportiva del atlas) sobre los pliegues horneados. */
export const ESCALA_DETALLE = 0.8;

/**
 * Combina el normal de detalle tileable (malla del atlas) con el normal de pliegues ya
 * asignado: en el fragment shader se suma al `mapN` tangente (mezcla UDN) muestreado con las
 * mismas UV, repetido `repeticion` veces. Sin canvas intermedio ni segundo juego de UV; la
 * textura la libera quien la cargó. Si el chunk de three cambia y el parche no encaja, se
 * conserva el material sin detalle.
 */
export function aplicarDetalleNormal(
  material: MeshPhysicalMaterial,
  textura: Texture,
  repeticion: number,
  escala = ESCALA_DETALLE,
) {
  textura.wrapS = textura.wrapT = RepeatWrapping;
  material.userData.detalle = { textura, repeticion, escala };
  material.onBeforeCompile = (shader) => {
    const marca = "mapN.xy *= normalScale;";
    if (!shader.fragmentShader.includes(marca)) return;
    shader.uniforms.detalleMap = { value: textura };
    shader.uniforms.detalleRepeticion = { value: repeticion };
    shader.uniforms.detalleEscala = { value: escala };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        "uniform sampler2D detalleMap;\nuniform float detalleRepeticion;\nuniform float detalleEscala;\nvoid main() {",
      )
      .replace(
        marca,
        `${marca}
	mapN.xy += ( texture2D( detalleMap, vNormalMapUv * detalleRepeticion ).xy * 2.0 - 1.0 ) * detalleEscala;`,
      );
  };
  material.customProgramCacheKey = () => "tela-detalle";
}

/** Límites de la carga de mapas del atlas: peso, lado y tiempo. */
export const LIMITES_MAPA = { bytes: 6_000_000, lado: 4096, ms: 10_000 };

/**
 * Descarga un mapa del atlas con tope de tiempo, de bytes y de dimensiones, y lo decodifica
 * sin voltear (UV glTF con origen arriba-izquierda). Lanza si se excede cualquier límite.
 */
export async function cargarMapa(url: string): Promise<Texture> {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), LIMITES_MAPA.ms);
  try {
    const respuesta = await fetch(url, { signal: controlador.signal });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const declarado = Number(respuesta.headers.get("content-length") ?? 0);
    if (declarado > LIMITES_MAPA.bytes)
      throw new Error(`Mapa de ${declarado} bytes: excede el límite`);
    const blob = await respuesta.blob();
    if (blob.size > LIMITES_MAPA.bytes)
      throw new Error(`Mapa de ${blob.size} bytes: excede el límite`);
    const bitmap = await createImageBitmap(blob, { imageOrientation: "none" });
    if (bitmap.width > LIMITES_MAPA.lado || bitmap.height > LIMITES_MAPA.lado) {
      bitmap.close();
      throw new Error(`Mapa de ${bitmap.width}×${bitmap.height}: excede ${LIMITES_MAPA.lado} px`);
    }
    const t = new Texture(bitmap);
    t.colorSpace = NoColorSpace;
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = ANISOTROPIA_MAX;
    t.needsUpdate = true;
    return t;
  } finally {
    clearTimeout(temporizador);
  }
}

function tileActual() {
  return tile ?? adquirirTile();
}

/** Libera el material y su referencia al tile compartido (una sola vez). */
export function liberarMaterialTela(material: MeshPhysicalMaterial) {
  if (material.userData.liberado) return;
  material.userData.liberado = true;
  material.dispose();
  liberarTile();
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
      if (material.userData.liberado) return;
      const t = await cargarMapa(url);
      if (material.userData.liberado) {
        t.dispose();
        return;
      }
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
        material.bumpMap = tileActual().altura;
        material.bumpScale = 0.6;
      }),
    !origen.aoGlb &&
      intentar(m.ao, (t) => {
        material.aoMap = t;
        material.aoMapIntensity = 1;
      }),
    intentar(m.malla?.url, (t) => {
      const r = m.malla?.repeticion ?? REPETICION_MALLA;
      if (!origen.normalGlb && !m.normal) {
        // Sin pliegues horneados: la malla del atlas sustituye a la procedural.
        t.wrapS = t.wrapT = RepeatWrapping;
        t.repeat.set(r, r);
        material.normalMap = t;
      } else {
        // Con pliegues horneados (GLB o atlas): la malla se suma como normal de detalle.
        aplicarDetalleNormal(material, t, r);
      }
    }),
  ]);
  // La malla del atlas ya cubre el microrrelieve: se retira el bump procedural duplicado.
  if (material.userData.detalle) material.bumpMap = null;
  if (cargadas.length) material.needsUpdate = true;
  return cargadas;
}

/** Sheen del color de la zona, algo aclarado: mantiene fieles los tonos oscuros. */
export function teñirSheen(material: MeshPhysicalMaterial, color: string) {
  material.sheenColor.set(color).lerp(BLANCO, 0.25);
}
const BLANCO = new Color("#ffffff");
