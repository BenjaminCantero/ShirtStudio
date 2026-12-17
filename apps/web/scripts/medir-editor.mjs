import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

// Ejecutar después de pnpm build. Cuenta cada script inicial una sola vez.
const raiz = new URL("../.next/", import.meta.url);
const html = await readFile(new URL("server/app/editor.html", raiz), "utf8");
const rutas = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]))];
const archivos = await Promise.all(
  rutas.map(async (ruta) => ({
    ruta,
    gzip_bytes: gzipSync(await readFile(new URL(ruta.replace("/_next/", ""), raiz))).length,
  })),
);
const total = archivos.reduce((suma, archivo) => suma + archivo.gzip_bytes, 0);
const informe = {
  ruta: "/editor",
  archivos,
  gzip_bytes: total,
  limite_bytes: 350_000,
  cumple: total <= 350_000,
};
console.log(JSON.stringify(informe, null, 2));
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(informe, null, 2));
if (!informe.cumple) process.exitCode = 1;
