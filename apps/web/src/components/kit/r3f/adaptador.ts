import type { KitCanvas3DProps } from "../kit3d/KitCanvas3D";
import { zonas, type KitVisualInput } from "@/lib/composicion/zonas";

/** Adaptador del editor legado; sustituible por un selector de capas compartidas. */
export function adaptarKit(p: KitCanvas3DProps): KitVisualInput {
  return {
    camiseta: !p.soloShort,
    short: p.mostrarShort || Boolean(p.soloShort),
    zonas: Object.fromEntries(
      zonas.map(({ id }) => [
        id,
        {
          color:
            id === "short"
              ? p.colorShort
              : id.includes("manga")
                ? p.colorMangas
                : id.includes("cuello")
                  ? p.colorVivos
                  : p.colorCuerpo,
          secundario: p.colorMangas,
          vivos: p.colorVivos,
          patron: id === "short" || id.includes("cuello") ? "solido" : p.patron,
          fuente: p.fuente,
          contorno: p.colorContorno,
          grosorContorno: p.grosorContorno,
          nombre: id === "camiseta.espalda" ? p.nombre : undefined,
          dorsal:
            id === "camiseta.espalda" || (id === "short" && p.soloShort)
              ? String(p.numero)
              : undefined,
          logo: id === "camiseta.frente" ? p.logos?.escudo : undefined,
          sponsor: id === "camiseta.frente" ? p.logos?.sponsor : undefined,
        },
      ]),
    ),
  };
}
