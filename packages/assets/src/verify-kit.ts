/** Verifica los GLB finales (incluido meshopt) sin cambiar check:glb.
 * Ejecutar desde raíz: node packages/assets/src/verify-kit.ts [informe.json]
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { countTriangles, readGlb } from "./glb-check.ts";

type Point = [number, number];
type Triangle = [Point, Point, Point];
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
        // Área imprimible del torso, X ±170 mm, Y 640..1000 mm (glTF Y-up).
        if (
          ["Front", "Back"].includes(node.getName()) &&
          pp.every((p) => Math.abs(p[0]!) <= 0.17 && p[1]! >= 0.64 && p[1]! <= 1.0)
        ) {
          pp.forEach((p, k) => {
            const back = node.getName() === "Back";
            const expectedU = (back ? 0.72 : 0.2) + (back ? -0.6 : 0.6) * p[0]!;
            // UV cuantizadas por meshopt: tolerancia < 0,41 px a 2048 px.
            assert(
              Math.abs(triangle[k]![0] - expectedU) < 0.0002,
              "Texto reflejado: eje U incorrecto",
            );
            assert(Math.abs(triangle[k]![1] - (0.78 - 0.6 * p[1]!)) < 0.0002, "Eje V incorrecto");
          });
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
