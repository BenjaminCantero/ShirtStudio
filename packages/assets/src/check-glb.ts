import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { checkGlb, DEFAULT_MAX_BYTES, DEFAULT_MAX_TRIANGLES } from "./glb-check.ts";

const DEFAULT_PATH = "apps/web/public/models/tshirt.glb";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    "max-triangles": { type: "string" },
    "max-bytes": { type: "string" },
    "skip-if-missing": { type: "boolean", default: false },
  },
});

// Ruta: argumento posicional > GLB_PATH > default. Relativa a INIT_CWD (cwd desde donde se llamó pnpm).
const base = process.env.INIT_CWD ?? process.cwd();
const rel = positionals[0] ?? process.env.GLB_PATH ?? DEFAULT_PATH;
const path = new URL(rel, `file://${base}/`).pathname;

const maxTriangles = Number(
  values["max-triangles"] ?? process.env.GLB_MAX_TRIANGLES ?? DEFAULT_MAX_TRIANGLES,
);
const maxBytes = Number(values["max-bytes"] ?? process.env.GLB_MAX_BYTES ?? DEFAULT_MAX_BYTES);
if (!Number.isFinite(maxTriangles) || !Number.isFinite(maxBytes)) {
  console.error("max-triangles / max-bytes deben ser numéricos");
  process.exit(2);
}

if (!existsSync(path)) {
  if (values["skip-if-missing"]) {
    console.log(`SKIP: ${path} no existe (se activa al añadir el modelo)`);
    process.exit(0);
  }
  console.error(`FAIL: no existe ${path}`);
  process.exit(2);
}

try {
  const r = await checkGlb(path, { maxTriangles, maxBytes });
  console.log(
    `${path}\n  triángulos: ${r.triangles} (máx ${maxTriangles})\n  bytes: ${r.bytes} (máx ${maxBytes})`,
  );
  for (const n of r.notes) console.log(`  ${n}`);
  for (const e of r.errors) console.error(`  ERROR: ${e}`);
  console.log(r.ok ? "OK" : "FAIL");
  process.exit(r.ok ? 0 : 1);
} catch (err) {
  console.error(
    `FAIL: no se pudo leer el GLB: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(2);
}
