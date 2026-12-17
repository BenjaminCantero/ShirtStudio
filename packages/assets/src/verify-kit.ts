/** Verifica los GLB finales (incluido meshopt) sin cambiar check:glb.
 * Ejecutar desde raíz: node packages/assets/src/verify-kit.ts [informe.json]
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { countTriangles, readGlb } from "./glb-check.ts";

type Point = [number, number];
type Triangle = [Point, Point, Point];
type Vec3 = [number, number, number];
function checkOpenings(faces: Vec3[][], expected: number) {
  // Las mallas se cuantizan por separado: soldadura geométrica de 0,1 mm.
  const vertices: Vec3[] = [];
  const cells = new Map<string, number[]>();
  const edges = new Map<string, number>();
  const weld = (point: Vec3) => {
    const cell = point.map((v) => Math.floor(v * 10000));
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const list = cells.get(`${cell[0]! + x},${cell[1]! + y},${cell[2]! + z}`) ?? [];
          for (const id of list) {
            const other = vertices[id]!;
            if (Math.hypot(...point.map((v, k) => v - other[k]!)) < 0.0001) return id;
          }
        }
    const id = vertices.length;
    vertices.push(point);
    const key = cell.join(",");
    const list = cells.get(key) ?? [];
    list.push(id);
    cells.set(key, list);
    return id;
  };
  for (const face of faces) {
    const ids = face.map(weld);
    assert.equal(new Set(ids).size, 3, "Triángulo físico degenerado tras cuantizar");
    for (let i = 0; i < 3; i++) {
      const a = ids[i]!,
        b = ids[(i + 1) % 3]!;
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  const boundary = new Map<number, Set<number>>();
  for (const [key, count] of edges) {
    assert(count <= 2, "Arista física no manifold");
    if (count !== 1) continue;
    const [a, b] = key.split(",").map(Number) as [number, number];
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      const list = boundary.get(u!) ?? new Set<number>();
      list.add(v!);
      boundary.set(u!, list);
    }
  }
  for (const neighbors of boundary.values()) assert.equal(neighbors.size, 2, "Costura física rota");
  const loops = [];
  while (boundary.size) {
    const stack = [boundary.keys().next().value!];
    const loop = new Set<number>();
    while (stack.length) {
      const id = stack.pop()!;
      if (loop.has(id)) continue;
      loop.add(id);
      stack.push(...(boundary.get(id) ?? []));
      boundary.delete(id);
    }
    const bounds = [0, 1, 2].map((k) => [
      Math.min(...[...loop].map((id) => vertices[id]![k]!)),
      Math.max(...[...loop].map((id) => vertices[id]![k]!)),
    ]);
    loops.push({ vertices: loop.size, limites: bounds });
  }
  assert.equal(loops.length, expected, "Número de aberturas físicas inesperado");
  return { aberturas: loops, aristasNoManifold: 0 };
}
const cross = (a: Point, b: Point, p: Point) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
function area(points: Point[]): number {
  return Math.abs(
    points.reduce((sum, a, i) => {
      const b = points[(i + 1) % points.length]!;
      return sum + a[0] * b[1] - a[1] * b[0];
    }, 0) / 2,
  );
}
function intersection(a: Triangle, b: Triangle): number {
  let polygon: Point[] = [...a];
  const orientation = cross(b[0], b[1], b[2]) > 0 ? 1 : -1;
  for (let k = 0; k < 3 && polygon.length; k++) {
    const edgeA = b[k]!;
    const edgeB = b[(k + 1) % 3]!;
    const output: Point[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i]!;
      const q = polygon[(i + 1) % polygon.length]!;
      const dp = cross(edgeA, edgeB, p) * orientation;
      const dq = cross(edgeA, edgeB, q) * orientation;
      if (dp >= 0) output.push(p);
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq);
        output.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    polygon = output;
  }
  return area(polygon);
}

function checkOverlap(triangles: Triangle[]) {
  const cells = new Map<string, number[]>();
  let overlaps = 0;
  let maxOverlap = 0;
  triangles.forEach((triangle, index) => {
    assert(area(triangle) > 1e-12, `Triángulo UV degenerado ${index}: ${JSON.stringify(triangle)}`);
    const xs = triangle.map((p) => p[0]);
    const ys = triangle.map((p) => p[1]);
    const seen = new Set<number>();
    for (let x = Math.floor(Math.min(...xs) * 64); x <= Math.floor(Math.max(...xs) * 64); x++) {
      for (let y = Math.floor(Math.min(...ys) * 64); y <= Math.floor(Math.max(...ys) * 64); y++) {
        const key = `${x},${y}`;
        const list = cells.get(key) ?? [];
        for (const other of list) {
          if (seen.has(other)) continue;
          seen.add(other);
          const overlap = intersection(triangle, triangles[other]!);
          maxOverlap = Math.max(maxOverlap, overlap);
          // Error numérico de recorte; los bordes compartidos tienen área cero.
          if (overlap > 1e-10) overlaps++;
        }
        list.push(index);
        cells.set(key, list);
      }
    }
  });
  assert.equal(overlaps, 0, `Solapamientos UV: ${overlaps}; máximo ${maxOverlap}`);
  return { solapamientos: overlaps, areaMaximaInterseccion: maxOverlap };
}

const reports = [];
for (const file of ["tshirt.glb", "short.glb"]) {
  const path = `apps/web/public/models/${file}`;
  const { doc, bytes } = await readGlb(path);
  const triangles: Triangle[] = [];
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const names: string[] = [];
  const density: number[] = [];
  const physicalFaces: Vec3[][] = [];
  let sideUvCount = 0;
  let sideUvError = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    names.push(node.getName());
    const matrix = node.getWorldMatrix();
    for (const primitive of mesh.listPrimitives()) {
      assert.equal(primitive.getMaterial()?.getName(), node.getName(), "Material estable por zona");
      const uv = primitive.getAttribute("TEXCOORD_0");
      const pos = primitive.getAttribute("POSITION")!;
      const indices = primitive.getIndices()!;
      assert(uv, `${node.getName()}: falta TEXCOORD_0`);
      const world = (index: number) => {
        const p = pos.getElement(index, [0, 0, 0]);
        return [0, 1, 2].map(
          (k) =>
            matrix[k]! * p[0]! + matrix[k + 4]! * p[1]! + matrix[k + 8]! * p[2]! + matrix[k + 12]!,
        );
      };
      for (let i = 0; i < pos.getCount(); i++) {
        const p = world(i);
        if (node.getName() === "Short" && Math.abs(p[2]!) < 0.0001 && Math.abs(p[0]!) > 0.2) {
          // El cosido exterior debe conservar U a cualquier altura: evita el
          // retorno de líneas UV que aparentaba una ranura en la cuadrícula.
          const u = uv.getElement<Point>(i, [0, 0])[0];
          const error = Math.min(
            ...[0.034, 0.466, 0.534, 0.966].map((limit) => Math.abs(u - limit)),
          );
          assert(error < 0.0002, "El límite UV del costado del short varía con la altura");
          sideUvCount++;
          sideUvError = Math.max(sideUvError, error);
        }
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k]!, p[k]!);
          max[k] = Math.max(max[k]!, p[k]!);
        }
      }
      for (let i = 0; i < indices.getCount(); i += 3) {
        const ids = [0, 1, 2].map((j) => indices.getScalar(i + j));
        const triangle = ids.map((id) => uv.getElement<Point>(id, [0, 0])) as Triangle;
        for (const p of triangle)
          assert(
            p.every((v) => v >= 0 && v <= 1),
            "UV fuera de 0..1",
          );
        triangles.push(triangle);
        const pp = ids.map(world);
        physicalFaces.push(pp as Vec3[]);
        // Área imprimible del torso: 340 mm desarrollados × 360 mm de alto.
        const centerU = node.getName() === "Back" ? 0.75 : 0.23;
        const printableTorso =
          ["Front", "Back"].includes(node.getName()) &&
          triangle.every((p) => Math.abs(p[0] - centerU) <= 0.102 && p[1] >= 0.18 && p[1] <= 0.396);
        const printableShort =
          node.getName() === "Short" &&
          triangle.every((p) =>
            [
              [0.13, 0.202],
              [0.298, 0.37],
              [0.63, 0.702],
              [0.798, 0.87],
            ].some(([a, b]) => p[0] >= a! && p[0] <= b! && p[1] >= 0.772 && p[1] <= 0.85),
          );
        if (printableTorso || printableShort) {
          const physicalProjection = pp.map((p) => [p[0]!, p[1]!] as Point) as Triangle;
          const orientation = cross(...physicalProjection) * cross(...triangle);
          const back = printableTorso ? node.getName() === "Back" : pp[0]![2]! < 0;
          assert(
            back ? orientation > 0 : orientation < 0,
            "Texto reflejado: orientación del panel incorrecta",
          );
        }
        if (printableTorso) {
          pp.forEach((p, k) => {
            // UV cuantizadas por meshopt: tolerancia < 0,41 px a 2048 px.
            assert(Math.abs(triangle[k]![1] - (0.78 - 0.6 * p[1]!)) < 0.0002, "Eje V incorrecto");
          });
        }
        if (printableTorso || printableShort) {
          const a = pp[1]!.map((v, k) => v - pp[0]![k]!);
          const b = pp[2]!.map((v, k) => v - pp[0]![k]!);
          const physicalArea =
            Math.hypot(
              a[1]! * b[2]! - a[2]! * b[1]!,
              a[2]! * b[0]! - a[0]! * b[2]!,
              a[0]! * b[1]! - a[1]! * b[0]!,
            ) / 2;
          density.push(Math.sqrt(area(triangle) / physicalArea) * 2048);
        }
      }
    }
  }
  assert(
    doc
      .getRoot()
      .listExtensionsUsed()
      .some((e) => e.extensionName === "EXT_meshopt_compression"),
  );
  assert(density.length > 0, "No hay triángulos dentro del área imprimible");
  if (file === "short.glb") assert(sideUvCount > 0, "No se verificó el límite UV del costado");
  assert(
    Math.min(...density) >= 2048 * 0.6 * 0.95 && Math.max(...density) <= 2048 * 0.6 * 1.05,
    `Densidad imprimible fuera de ±5 % de 1228,8 px/m: ${Math.min(...density)}–${Math.max(...density)}`,
  );
  reports.push({
    archivo: path,
    bytes,
    triangulos: countTriangles(doc),
    sha256: createHash("sha256")
      .update(await readFile(path))
      .digest("hex"),
    mallas: names,
    min,
    max,
    ...checkOverlap(triangles),
    ...checkOpenings(physicalFaces, file === "tshirt.glb" ? 4 : 3),
    ...(file === "short.glb"
      ? { costadoUv: { vertices: sideUvCount, errorMaximo: sideUvError } }
      : {}),
    ...(density.length
      ? { densidadImprimiblePxMetro: [Math.min(...density), Math.max(...density)] }
      : {}),
  });
}
const total = {
  bytes: reports.reduce((sum, r) => sum + r.bytes, 0),
  triangulos: reports.reduce((sum, r) => sum + r.triangulos, 0),
};
assert(total.bytes <= 2_000_000, "Presupuesto conjunto: más de 2 MB decimales");
assert(total.triangulos <= 30_000, "Presupuesto conjunto: más de 30.000 triángulos");
const gap = reports[0]!.min[1]! - reports[1]!.max[1]!;
assert(gap >= 0.029, "Las cajas de las piezas se intersecan");
const report = { piezas: reports, total, separacionVerticalMetros: gap };
const text = JSON.stringify(report, null, 2) + "\n";
console.log(text);
if (process.argv[2]) await writeFile(process.argv[2], text);
