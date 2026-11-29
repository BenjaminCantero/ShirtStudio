import { readFile, writeFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, reorder, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

/**
 * Meshopt (EXT_meshopt_compression) en vez de Draco: three.js lo soporta con
 * GLTFLoader.setMeshoptDecoder (decoder WASM embebido en un único .js, sin servir
 * ficheros extra), decodifica más rápido y conserva el orden de vértices.
 * `meshopt()` cuantiza (KHR_mesh_quantization) y comprime.
 */
export async function optimizeGlb(
  input: string,
  output: string,
): Promise<{ before: number; after: number }> {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
  const raw = await readFile(input);
  const doc = await io.readBinary(new Uint8Array(raw));
  await doc.transform(
    dedup(),
    prune(),
    weld(),
    reorder({ encoder: MeshoptEncoder }),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  const out = await io.writeBinary(doc);
  await writeFile(output, out);
  return { before: raw.byteLength, after: out.byteLength };
}
