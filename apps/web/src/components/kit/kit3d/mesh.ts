import type { KitCuello, KitManga } from "../KitPreview";

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
}

class MeshBuilder {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  addVertex(x: number, y: number, z: number, u: number, v: number): number {
    const i = this.pos.length / 3;
    this.pos.push(x, y, z);
    this.uv.push(u, v);
    return i;
  }

  addTri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }

  addQuad(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, c, a, c, d);
  }

  build(): MeshData {
    const vCount = this.pos.length / 3;
    const normals = new Float32Array(vCount * 3);
    const pos = new Float32Array(this.pos);
    const uvs = new Float32Array(this.uv);
    const indices = new Uint16Array(this.idx);

    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i]! * 3;
      const ib = indices[i + 1]! * 3;
      const ic = indices[i + 2]! * 3;

      const ax = pos[ia]!,
        ay = pos[ia + 1]!,
        az = pos[ia + 2]!;
      const bx = pos[ib]!,
        by = pos[ib + 1]!,
        bz = pos[ib + 2]!;
      const cx = pos[ic]!,
        cy = pos[ic + 1]!,
        cz = pos[ic + 2]!;

      const abx = bx - ax,
        aby = by - ay,
        abz = bz - az;
      const acx = cx - ax,
        acy = cy - ay,
        acz = cz - az;

      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;

      normals[ia]! += nx;
      normals[ia + 1]! += ny;
      normals[ia + 2]! += nz;
      normals[ib]! += nx;
      normals[ib + 1]! += ny;
      normals[ib + 2]! += nz;
      normals[ic]! += nx;
      normals[ic + 1]! += ny;
      normals[ic + 2]! += nz;
    }

    // Suaviza costuras: vértices en la misma posición (UV distinto) comparten normal
    const groups = new Map<string, number[]>();
    for (let v = 0; v < vCount; v++) {
      const key = `${Math.round(pos[v * 3]! * 1e4)},${Math.round(pos[v * 3 + 1]! * 1e4)},${Math.round(pos[v * 3 + 2]! * 1e4)}`;
      const g = groups.get(key);
      if (g) g.push(v);
      else groups.set(key, [v]);
    }
    for (const g of groups.values()) {
      if (g.length < 2) continue;
      let sx = 0,
        sy = 0,
        sz = 0;
      for (const v of g) {
        sx += normals[v * 3]!;
        sy += normals[v * 3 + 1]!;
        sz += normals[v * 3 + 2]!;
      }
      for (const v of g) {
        normals[v * 3] = sx;
        normals[v * 3 + 1] = sy;
        normals[v * 3 + 2] = sz;
      }
    }

    for (let i = 0; i < normals.length; i += 3) {
      const nx = normals[i]!,
        ny = normals[i + 1]!,
        nz = normals[i + 2]!;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals[i] = nx / len;
      normals[i + 1] = ny / len;
      normals[i + 2] = nz / len;
    }

    return { positions: pos, normals, uvs, indices };
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const HEM_Y = -0.52;
const SHOULDER_Y = 0.46;
const NECK_Y = 0.635;
const NECK_RX = 0.19;
const NECK_RZ = 0.14;

/** Caída del escote según el lado (sa > 0 = frente). Compartida por torso y cuello. */
function neckDip(sa: number, cuello: KitCuello): number {
  if (sa > 0) {
    if (cuello === "v") {
      // V real: caída lineal hacia el centro con vértice apenas redondeado
      const ca = Math.sqrt(Math.max(0, 1 - sa * sa));
      const lin = Math.max(0, 1 - ca / 0.85);
      return 0.03 * sa + 0.17 * Math.pow(lin, 1.15);
    }
    if (cuello === "polo") return 0.08 * sa;
    return 0.105 * Math.pow(sa, 1.3);
  }
  return 0.035 * Math.pow(-sa, 1.2);
}

function bodyRx(s: number): number {
  return 0.44 - 0.022 * Math.sin(Math.min(1, s * 1.1) * Math.PI) + 0.042 * smoothstep(0.4, 0.9, s);
}

function bodyRz(s: number): number {
  return 0.215 + 0.04 * smoothstep(0.3, 0.75, s) - 0.035 * smoothstep(0.85, 1, s);
}

/**
 * Torso cerrado: cuerpo + hombros redondeados que terminan exactamente en el anillo del cuello.
 * Frente en UV [0.02..0.48, 0.02..0.48], espalda en [0.52..0.98, 0.02..0.48].
 */
function addTorso(mb: MeshBuilder, cuello: KitCuello, yOffset: number) {
  const rows = 34;
  const cols = 32; // por cada cara (frente y espalda)
  const bodyEnd = 0.76; // fracción de filas para el cuerpo; el resto son hombros

  for (const isBack of [false, true]) {
    const grid: number[][] = [];
    for (let r = 0; r <= rows; r++) {
      const tY = r / rows;
      const row: number[] = [];

      for (let c = 0; c <= cols; c++) {
        const tX = c / cols; // 0 (izq) -> 1 (der)
        // Ángulo: frente va de PI -> 0; espalda va de 0 -> -PI
        const theta = isBack ? -tX * Math.PI : Math.PI * (1 - tX);
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let rx: number;
        let rz: number;
        let y: number;
        let fold = 0;
        // Línea de hombro: más baja en el frente/espalda para que el pecho
        // redondee hasta el escote en vez de formar una repisa
        const shY = SHOULDER_Y - 0.045 * Math.abs(sinT);

        if (tY <= bodyEnd) {
          const s = tY / bodyEnd;
          // Corte atlético: cintura entallada, pecho y espalda anchos
          rx = bodyRx(s);
          rz = bodyRz(s);
          y = HEM_Y + s * (shY - HEM_Y);
          // Arrugas: ondas suaves en el bajo y pliegues diagonales bajo la sisa
          const side = smoothstep(0.55, 0.95, Math.abs(cosT));
          const armpit = side * smoothstep(0.5, 0.75, s) * (1 - smoothstep(0.92, 1, s));
          fold =
            Math.sin(tX * Math.PI * 7 + (isBack ? 1.3 : 0)) * 0.006 * Math.pow(1 - s, 2) +
            Math.sin(y * 34 - Math.abs(cosT) * 14) * 0.007 * armpit +
            Math.sin(tX * Math.PI * 3.2 + s * 2.4) * 0.003;
        } else {
          // Cuarto de elipse: pared vertical abajo, plano inclinado hacia el cuello arriba
          const s = (tY - bodyEnd) / (1 - bodyEnd);
          const phi = s * (Math.PI / 2);
          const rxS = bodyRx(1);
          const rzS = bodyRz(1);
          rx = NECK_RX + (rxS - NECK_RX) * Math.cos(phi);
          rz = NECK_RZ + (rzS - NECK_RZ) * Math.cos(phi);
          const yTop = NECK_Y - neckDip(sinT, cuello);
          y = shY + (yTop - shY) * Math.sin(phi);
        }

        // Sección superelíptica: frente y espalda más planos, costados redondeados
        const p = tY <= bodyEnd ? 0.78 : 0.78 + 0.22 * ((tY - bodyEnd) / (1 - bodyEnd));
        const sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), p);
        const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), p);
        const x = rx * sx + cosT * fold;
        const z = rz * sz + sinT * fold;

        // UV lineal en altura para que escudo, número y dorsal no se deformen
        const tV = Math.max(0, Math.min(1, (y - HEM_Y) / (NECK_Y - HEM_Y)));
        const u = (isBack ? 0.52 : 0.02) + tX * 0.46;
        const v = 0.02 + (1 - tV) * 0.46;

        row.push(mb.addVertex(x, y + yOffset, z, u, v));
      }
      grid.push(row);
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = grid[r]![c]!;
        const b = grid[r]![c + 1]!;
        const d = grid[r + 1]![c]!;
        const e = grid[r + 1]![c + 1]!;
        mb.addQuad(a, b, e, d);
      }
    }
  }

  // Interior oscuro del cuello (tapa hundida para dar profundidad)
  const neckCols = 32;
  const centerIdx = mb.addVertex(0, NECK_Y - 0.16 + yOffset, 0, 0.88, 0.94);
  const ring: number[] = [];
  for (let c = 0; c <= neckCols; c++) {
    const a = (c / neckCols) * Math.PI * 2;
    const sa = Math.sin(a);
    ring.push(
      mb.addVertex(
        Math.cos(a) * (NECK_RX - 0.012),
        NECK_Y - neckDip(sa, cuello) + yOffset,
        sa * (NECK_RZ - 0.012),
        0.88,
        0.94,
      ),
    );
  }
  for (let c = 0; c < neckCols; c++) {
    mb.addTri(centerIdx, ring[c + 1]!, ring[c]!);
  }
}

/**
 * Manga tubular (corta o larga) que nace dentro del hombro + puño en UV [0.02..0.48, 0.52..0.98].
 */
function addSleeve(mb: MeshBuilder, side: -1 | 1, manga: KitManga, yOffset: number) {
  const isLong = manga === "larga";
  const segs = 14;
  const radial = 24;
  const length = isLong ? 1.02 : 0.47;
  const angle = isLong ? -1.15 : -0.74; // inclinación hacia abajo (~42° en manga corta)

  // Raíz dentro del torso: la parte superior continúa la línea del hombro (corte raglán)
  const rootX = side * 0.33;
  const rootY = 0.322 + yOffset;

  const dirX = side * Math.cos(angle);
  const dirY = Math.sin(angle);
  const perpX = -side * Math.sin(angle);
  const perpY = Math.cos(angle);

  const grid: number[][] = [];
  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    const dist = t * length;
    const cx = rootX + dirX * dist;
    const cy = rootY + dirY * dist;
    const cz = 0.005 + (isLong ? 0.04 * Math.sin(t * Math.PI) : 0);

    // Leve abombado cerca del hombro y estrechamiento hacia el puño
    const bulge = 0.014 * Math.sin(Math.min(1, t * 2) * Math.PI);
    const rVert = 0.188 - t * (isLong ? 0.11 : 0.045) + bulge;
    const rDepth = 0.158 - t * (isLong ? 0.085 : 0.03) + bulge;
    const row: number[] = [];

    for (let r = 0; r <= radial; r++) {
      const a = (r / radial) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      // Pliegues longitudinales suaves de la tela
      const wr =
        1 + 0.035 * Math.sin(a * 3 + t * 5) * (1 - t * 0.6) + 0.02 * Math.sin(a * 5 - t * 3);
      const x = cx + perpX * ca * rVert * wr;
      const y = cy + perpY * ca * rVert * wr;
      const z = cz + sa * rDepth * wr;

      const u = 0.02 + (r / radial) * 0.46;
      const v = 0.52 + t * 0.46;
      row.push(mb.addVertex(x, y, z, u, v));
    }
    grid.push(row);
  }

  for (let s = 0; s < segs; s++) {
    for (let r = 0; r < radial; r++) {
      const a = grid[s]![r]!;
      const b = grid[s]![r + 1]!;
      const d = grid[s + 1]![r]!;
      const e = grid[s + 1]![r + 1]!;
      if (side === 1) mb.addQuad(a, b, e, d);
      else mb.addQuad(a, d, e, b);
    }
  }
}

/**
 * Construye el cuello 3D (ribbed collar) en UV [0.52..0.72, 0.85..0.98].
 */
function addCollar(mb: MeshBuilder, cuello: KitCuello, yOffset: number) {
  const segs = 28;
  const tubeSegs = 6;
  const topY = NECK_Y + yOffset;
  const grid: number[][] = [];

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a); // > 0 es frente
    const isFront = sa > 0;
    const dip = neckDip(sa, cuello);

    const cx = ca * NECK_RX;
    const cy = topY - dip;
    const cz = sa * NECK_RZ;

    const ring: number[] = [];
    for (let j = 0; j <= tubeSegs; j++) {
      const ta = (j / tubeSegs) * Math.PI * 2;
      const tr = cuello === "polo" && isFront ? 0.024 : 0.019;
      const nx = cx + ca * Math.cos(ta) * tr;
      const ny = cy + Math.sin(ta) * tr * 1.15;
      const nz = cz + sa * Math.cos(ta) * tr;
      ring.push(mb.addVertex(nx, ny, nz, 0.62, 0.9));
    }
    grid.push(ring);
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < tubeSegs; j++) {
      mb.addQuad(grid[i]![j]!, grid[i]![j + 1]!, grid[i + 1]![j + 1]!, grid[i + 1]![j]!);
    }
  }

  // Solapas de cuello polo
  if (cuello === "polo") {
    for (const side of [-1, 1] as const) {
      const p0 = mb.addVertex(side * 0.03, topY - 0.075, 0.155, 0.62, 0.9);
      const p1 = mb.addVertex(side * 0.17, topY - 0.025, 0.11, 0.62, 0.9);
      const p2 = mb.addVertex(side * 0.19, topY - 0.105, 0.125, 0.62, 0.9);
      const p3 = mb.addVertex(side * 0.04, topY - 0.145, 0.165, 0.62, 0.9);
      if (side === 1) mb.addQuad(p0, p1, p2, p3);
      else mb.addQuad(p0, p3, p2, p1);
    }
  }
}

/**
 * Construye el short deportivo 3D en UV [0.52..0.98, 0.52..0.84].
 */
function addShorts(mb: MeshBuilder, yOffset: number) {
  // Cintura + cadera superior
  const waistRows = 8;
  const waistCols = 28;
  const wGrid: number[][] = [];
  for (let r = 0; r <= waistRows; r++) {
    const tY = r / waistRows; // 0 = entrepierna, 1 = cintura
    const y = -0.76 + tY * 0.33 + yOffset;
    const rx = 0.415 - tY * 0.03;
    const rz = 0.2 - tY * 0.012;
    const row: number[] = [];
    for (let c = 0; c <= waistCols; c++) {
      const a = (c / waistCols) * Math.PI * 2;
      const x = Math.cos(a) * rx;
      const z = Math.sin(a) * rz;
      // UV en [0.52..0.98, 0.52..0.64] (cinturilla en la parte superior)
      const u = 0.52 + (c / waistCols) * 0.46;
      const v = 0.52 + (1 - tY) * 0.12;
      row.push(mb.addVertex(x, y, z, u, v));
    }
    wGrid.push(row);
  }
  for (let r = 0; r < waistRows; r++) {
    for (let c = 0; c < waistCols; c++) {
      mb.addQuad(wGrid[r]![c]!, wGrid[r + 1]![c]!, wGrid[r + 1]![c + 1]!, wGrid[r]![c + 1]!);
    }
  }

  // Dos piernas del short
  for (const side of [-1, 1] as const) {
    const legRows = 10;
    const legCols = 20;
    const lGrid: number[][] = [];
    for (let r = 0; r <= legRows; r++) {
      const tY = r / legRows; // 0 = borde inferior pierna, 1 = unión cadera
      const y = -1.16 + tY * 0.42 + yOffset;
      const centerX = side * (0.215 - tY * 0.02);
      const rx = 0.228 - tY * 0.025;
      const rz = 0.21 - tY * 0.015;
      const row: number[] = [];
      for (let c = 0; c <= legCols; c++) {
        const a = (c / legCols) * Math.PI * 2;
        const x = centerX + Math.cos(a) * rx;
        const z = Math.sin(a) * rz;
        const u = 0.52 + (c / legCols) * 0.46;
        const v = 0.64 + (1 - tY) * 0.2;
        row.push(mb.addVertex(x, y, z, u, v));
      }
      lGrid.push(row);
    }
    for (let r = 0; r < legRows; r++) {
      for (let c = 0; c < legCols; c++) {
        mb.addQuad(lGrid[r]![c]!, lGrid[r + 1]![c]!, lGrid[r + 1]![c + 1]!, lGrid[r]![c + 1]!);
      }
    }
  }
}

export function buildKitMesh(options: {
  cuello: KitCuello;
  manga: KitManga;
  mostrarShort: boolean;
  soloShort: boolean;
}): MeshData {
  const mb = new MeshBuilder();
  const { cuello, manga, mostrarShort, soloShort } = options;

  if (soloShort) {
    addShorts(mb, 0.92);
    return mb.build();
  }

  const yOffset = mostrarShort ? 0.26 : -0.05;
  addTorso(mb, cuello, yOffset);
  addSleeve(mb, -1, manga, yOffset);
  addSleeve(mb, 1, manga, yOffset);
  addCollar(mb, cuello, yOffset);
  if (mostrarShort) {
    addShorts(mb, yOffset);
  }

  return mb.build();
}
