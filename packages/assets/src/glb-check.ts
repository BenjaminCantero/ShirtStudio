import { readFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import type { Document, Primitive } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

export const DEFAULT_MAX_TRIANGLES = 30_000; // RNF-REN-01
export const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MiB

const FRONT_RE = /front|frente|delant/i;
const BACK_RE = /back|espalda|trasera|rear/i;
const TRIANGLES = 4;
const TRIANGLE_FAN = 6;

export interface CheckOptions {
  maxTriangles: number;
  maxBytes: number;
}

export interface CheckResult {
  ok: boolean;
  bytes: number;
  triangles: number;
  errors: string[];
  notes: string[];
}

export async function readGlb(path: string): Promise<{ doc: Document; bytes: number }> {
  const buf = await readFile(path);
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const doc = await io.readBinary(new Uint8Array(buf));
  return { doc, bytes: buf.byteLength };
}

export function countTriangles(doc: Document): number {
  let total = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) total += primTriangles(prim);
  }
  return total;
}

function primTriangles(prim: Primitive): number {
  const mode = prim.getMode();
  if (mode < TRIANGLES || mode > TRIANGLE_FAN) return 0;
  const n = prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0;
  if (mode === TRIANGLES) return Math.floor(n / 3);
  return Math.max(0, n - 2); // strip / fan
}

interface Box {
  min: [number, number];
  max: [number, number];
}

function uvBox(prim: Primitive): Box | null {
  const uv = prim.getAttribute("TEXCOORD_0");
  if (!uv || uv.getCount() === 0) return null;
  const box: Box = { min: [Infinity, Infinity], max: [-Infinity, -Infinity] };
  const el: number[] = [0, 0];
  for (let i = 0; i < uv.getCount(); i++) {
    uv.getElement(i, el);
    const u = el[0] ?? 0;
    const v = el[1] ?? 0;
    box.min = [Math.min(box.min[0], u), Math.min(box.min[1], v)];
    box.max = [Math.max(box.max[0], u), Math.max(box.max[1], v)];
  }
  return box;
}

function overlaps(a: Box, b: Box, eps = 1e-6): boolean {
  return (
    a.min[0] < b.max[0] - eps &&
    b.min[0] < a.max[0] - eps &&
    a.min[1] < b.max[1] - eps &&
    b.min[1] < a.max[1] - eps
  );
}

interface Labeled {
  names: string[];
  prim: Primitive;
}

function labeledPrimitives(doc: Document): Labeled[] {
  const out: Labeled[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const prim of mesh.listPrimitives()) {
      out.push({
        names: [
          node.getName(),
          mesh.getName(),
          prim.getName(),
          prim.getMaterial()?.getName() ?? "",
        ],
        prim,
      });
    }
  }
  return out;
}

/**
 * Heurística frente/espalda (documentada en README):
 *  1. Debe haber >= 1 primitiva de triángulos con TEXCOORD_0 cuyo nombre (nodo, malla,
 *     primitiva o material) case /front|frente|delant/ y >= 1 que case /back|espalda|trasera|rear/.
 *  2. Si no hay nombres, vale cualquier par de primitivas con TEXCOORD_0.
 *  3. En ambos casos, las cajas UV (TEXCOORD_0) de la pareja elegida no deben solaparse
 *     ("UV separadas"): frente y espalda ocupan regiones distintas del atlas.
 */
export function checkFrontBack(doc: Document): { errors: string[]; notes: string[] } {
  const all = labeledPrimitives(doc).filter(
    (l) => l.prim.getMode() >= TRIANGLES && l.prim.getAttribute("TEXCOORD_0"),
  );
  const matches = (l: Labeled, re: RegExp) => l.names.some((n) => re.test(n));
  const fronts = all.filter((l) => matches(l, FRONT_RE));
  const backs = all.filter((l) => matches(l, BACK_RE));

  let pairs: [Labeled, Labeled][] = [];
  let mode = "por nombre";
  if (fronts.length > 0 && backs.length > 0) {
    for (const f of fronts) for (const b of backs) if (f !== b) pairs.push([f, b]);
  } else if (all.length >= 2 && fronts.length === 0 && backs.length === 0) {
    mode = "sin nombres (cualquier par con TEXCOORD_0)";
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) pairs.push([all[i]!, all[j]!]);
  } else {
    return {
      errors: [
        `Frente/espalda: faltan primitivas con TEXCOORD_0 nombradas frente(${fronts.length}) y espalda(${backs.length}). ` +
          `Nombra nodo/malla/primitiva/material con front|frente y back|espalda.`,
      ],
      notes: [],
    };
  }

  pairs = pairs.filter(([f, b]) => {
    const fb = uvBox(f.prim);
    const bb = uvBox(b.prim);
    return fb && bb && !overlaps(fb, bb);
  });
  if (pairs.length === 0) {
    return {
      errors: ["Frente/espalda: las UV (TEXCOORD_0) de frente y espalda se solapan o faltan."],
      notes: [],
    };
  }
  return { errors: [], notes: [`frente/espalda OK (${mode}), UV separadas`] };
}

export async function checkGlb(path: string, opts: CheckOptions): Promise<CheckResult> {
  const { doc, bytes } = await readGlb(path);
  const triangles = countTriangles(doc);
  const errors: string[] = [];
  const notes: string[] = [];

  if (triangles > opts.maxTriangles)
    errors.push(`Triángulos ${triangles} > máximo ${opts.maxTriangles}`);
  if (bytes > opts.maxBytes) errors.push(`Tamaño ${bytes} B > máximo ${opts.maxBytes} B`);
  if (triangles === 0) errors.push("El modelo no tiene triángulos");

  const fb = checkFrontBack(doc);
  errors.push(...fb.errors);
  notes.push(...fb.notes);

  const compressed = doc
    .getRoot()
    .listExtensionsUsed()
    .some(
      (e) =>
        e.extensionName === "EXT_meshopt_compression" ||
        e.extensionName === "KHR_draco_mesh_compression",
    );
  if (!compressed) notes.push("aviso: sin compresión meshopt/Draco (ejecuta optimize:glb)");

  return { ok: errors.length === 0, bytes, triangles, errors, notes };
}
