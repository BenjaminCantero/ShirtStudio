import { mkdir, writeFile } from "node:fs/promises";
import { Document, NodeIO } from "@gltf-transform/core";
import { optimizeGlb } from "./glb-optimize.ts";

/** Fixtures SINTÉTICOS (no son la camiseta real): planos frente/espalda con UV separadas. */

function addPlane(doc: Document, name: string, subdiv: number, uOffset: number, z: number) {
  const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  const n = subdiv + 1;
  const pos = new Float32Array(n * n * 3);
  const uv = new Float32Array(n * n * 2);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      pos.set([i / subdiv - 0.5, j / subdiv - 0.5, z], k * 3);
      uv.set([uOffset + (i / subdiv) * 0.5, j / subdiv], k * 2);
    }
  const idx = new Uint32Array(subdiv * subdiv * 6);
  let t = 0;
  for (let j = 0; j < subdiv; j++)
    for (let i = 0; i < subdiv; i++) {
      const a = j * n + i;
      idx.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], t);
      t += 6;
    }
  const prim = doc
    .createPrimitive()
    .setName(name)
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(idx).setBuffer(buffer))
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(pos).setBuffer(buffer))
    .setAttribute(
      "TEXCOORD_0",
      doc.createAccessor().setType("VEC2").setArray(uv).setBuffer(buffer),
    );
  const mesh = doc.createMesh(name).addPrimitive(prim);
  return doc.createNode(name).setMesh(mesh);
}

/** Camiseta "de mentira": dos planos (front/back), 2*subdiv^2*2 triángulos. */
export function makeShirtDoc(subdiv: number): Document {
  const doc = new Document();
  doc.createBuffer();
  const scene = doc.createScene("synthetic");
  scene.addChild(addPlane(doc, "front", subdiv, 0, 0.1));
  scene.addChild(addPlane(doc, "back", subdiv, 0.5, -0.1));
  return doc;
}

/** Añade un mesh con datos pseudoaleatorios (incompresibles) para superar un tamaño. */
export function addIncompressibleBallast(doc: Document, bytes: number): void {
  const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
  const floats = new Float32Array(Math.ceil(bytes / 4 / 3) * 3);
  let s = 123456789;
  for (let i = 0; i < floats.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    floats[i] = s / 2 ** 32;
  }
  const prim = doc
    .createPrimitive()
    .setName("ballast")
    .setAttribute(
      "POSITION",
      doc.createAccessor().setType("VEC3").setArray(floats).setBuffer(buffer),
    );
  const node = doc.createNode("ballast").setMesh(doc.createMesh("ballast").addPrimitive(prim));
  doc.getRoot().listScenes()[0]?.addChild(node);
}

export async function writeDoc(doc: Document, path: string): Promise<void> {
  await writeFile(path, await new NodeIO().writeBinary(doc));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = new URL("../fixtures/", import.meta.url).pathname;
  await mkdir(dir, { recursive: true });
  const valid = `${dir}synthetic-valid.glb`;
  await writeDoc(makeShirtDoc(40), valid); // 6 400 triángulos
  await optimizeGlb(valid, valid);
  console.log(`generado ${valid}`);
}
