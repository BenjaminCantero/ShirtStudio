/**
 * Mapas de relieve/oclusión que `kit-atlas.json` puede declarar de forma opcional.
 * Si el atlas no trae `mapas`, el visor sigue funcionando con la malla procedural.
 *
 * Formas admitidas (rutas relativas a `/models/`, formatos que decodifique el navegador):
 *
 *   "mapas": {
 *     "normal": "tshirt-normal.webp"                            // un archivo para todo, o
 *     "normal": { "camiseta": "tshirt-normal.webp", "short": "short-normal.webp" },
 *     "ao":     { "camiseta": "tshirt-ao.webp",     "short": "short-ao.webp" },
 *     "malla":  "malla-normal.webp"                              // o { "archivo": ..., "repeticion": 80 }
 *   }
 *
 * Las claves de los registros pueden ser la pieza (`camiseta`/`short`), el ID de zona
 * (`camiseta.frente`) o el nombre de malla (`Front`); gana la más específica.
 */
export interface MapasAtlas {
  normal?: string | Record<string, string>;
  ao?: string | Record<string, string>;
  malla?: string | { archivo: string; repeticion?: number };
}
export interface MapasZona {
  normal?: string;
  ao?: string;
  malla?: { url: string; repeticion?: number };
}

const BASE = "/models/";
const url = (valor: unknown) =>
  typeof valor === "string" &&
  valor.trim() &&
  !/^(?:[a-z]+:)?\/\//i.test(valor) &&
  !valor.includes("..")
    ? BASE + valor.replace(/^\/+/, "")
    : undefined;

function elegir(
  valor: string | Record<string, string> | undefined,
  claves: string[],
): string | undefined {
  if (typeof valor === "string") return url(valor);
  if (!valor || typeof valor !== "object") return undefined;
  for (const clave of claves) if (valor[clave]) return url(valor[clave]);
  return undefined;
}

/** Resuelve los mapas declarados para una zona; ignora entradas mal formadas sin lanzar. */
export function mapasDeZona(mapas: unknown, zonaId: string, nombreMalla: string): MapasZona {
  if (!mapas || typeof mapas !== "object") return {};
  const m = mapas as MapasAtlas;
  const pieza = zonaId.split(".")[0]!;
  const claves = [zonaId, nombreMalla, pieza];
  const malla =
    typeof m.malla === "string"
      ? url(m.malla)
        ? { url: url(m.malla)! }
        : undefined
      : m.malla && url(m.malla.archivo)
        ? {
            url: url(m.malla.archivo)!,
            repeticion:
              typeof m.malla.repeticion === "number" && m.malla.repeticion > 0
                ? m.malla.repeticion
                : undefined,
          }
        : undefined;
  return { normal: elegir(m.normal, claves), ao: elegir(m.ao, claves), malla };
}
