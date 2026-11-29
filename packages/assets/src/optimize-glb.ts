import { resolve } from "node:path";
import { optimizeGlb } from "./glb-optimize.ts";

const [input, output] = process.argv.slice(2);
if (!input) {
  console.error(
    "uso: optimize:glb <entrada.glb> [salida.glb]  (por defecto sobrescribe la entrada)",
  );
  process.exit(2);
}
const base = process.env.INIT_CWD ?? process.cwd();
const inPath = resolve(base, input);
const outPath = resolve(base, output ?? input);
const { before, after } = await optimizeGlb(inPath, outPath);
console.log(`${inPath} -> ${outPath}: ${before} B -> ${after} B (meshopt)`);
