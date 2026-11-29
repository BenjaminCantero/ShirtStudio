import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Document } from "@gltf-transform/core";
import { checkGlb } from "./glb-check.ts";
import { optimizeGlb } from "./glb-optimize.ts";
import { addIncompressibleBallast, makeShirtDoc, writeDoc } from "./make-fixtures.ts";

const opts = { maxTriangles: 30_000, maxBytes: 2 * 1024 * 1024 };
const cli = new URL("./check-glb.ts", import.meta.url).pathname;
const committed = new URL("../fixtures/synthetic-valid.glb", import.meta.url).pathname;

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "glb-"));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const run = (file: string, ...args: string[]) =>
  spawnSync(process.execPath, [cli, file, ...args], { encoding: "utf8" });

describe("check-glb", () => {
  it("pasa con el fixture sintético válido commiteado (exit 0)", () => {
    const r = run(committed);
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });

  it("falla con > 30k triángulos (exit 1)", async () => {
    const f = join(dir, "tris.glb");
    await writeDoc(makeShirtDoc(90), f); // 32 400 triángulos
    const res = await checkGlb(f, opts);
    expect(res.triangles).toBe(32_400);
    expect(res.errors.join()).toMatch(/Triángulos/);
    const r = run(f);
    expect(r.status).toBe(1);
  });

  it("falla con > 2 MB (exit 1)", async () => {
    const doc = makeShirtDoc(10);
    addIncompressibleBallast(doc, 2.2 * 1024 * 1024);
    const f = join(dir, "big.glb");
    await writeDoc(doc, f);
    const res = await checkGlb(f, opts);
    expect(res.bytes).toBeGreaterThan(opts.maxBytes);
    expect(res.errors.join()).toMatch(/Tamaño/);
    expect(run(f).status).toBe(1);
  });

  it("falla si frente y espalda no están o las UV se solapan", async () => {
    const doc = makeShirtDoc(4);
    const back = doc
      .getRoot()
      .listMeshes()
      .find((m) => m.getName() === "back")!;
    const uv = back.listPrimitives()[0]!.getAttribute("TEXCOORD_0")!;
    uv.setArray(Float32Array.from({ length: uv.getCount() * 2 }, (_, i) => (i % 2 ? 0.5 : 0.25)));
    const f = join(dir, "overlap.glb");
    await writeDoc(doc, f);
    expect((await checkGlb(f, opts)).errors.join()).toMatch(/solapan/);

    const noBack = new Document();
    noBack.createBuffer();
    const f2 = join(dir, "single.glb");
    await writeDoc(noBack, f2);
    expect((await checkGlb(f2, opts)).ok).toBe(false);
  });

  it("falla con exit 2 si el fichero no existe y salta con --skip-if-missing", () => {
    expect(run(join(dir, "nope.glb")).status).toBe(2);
    expect(run(join(dir, "nope.glb"), "--skip-if-missing").status).toBe(0);
  });
});

describe("optimize-glb", () => {
  it("reduce el tamaño con meshopt y mantiene triángulos y UV", async () => {
    const src = join(dir, "raw.glb");
    const out = join(dir, "opt.glb");
    await writeDoc(makeShirtDoc(60), src);
    const { before, after } = await optimizeGlb(src, out);
    expect(after).toBeLessThan(before);
    const a = await checkGlb(src, opts);
    const b = await checkGlb(out, opts);
    expect(b.triangles).toBe(a.triangles);
    expect(b.ok).toBe(true);
    expect(b.notes.join()).not.toMatch(/sin compresión/);
  });
});
