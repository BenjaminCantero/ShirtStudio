# Licencia y procedencia de los modelos

## Base de camiseta

- Proveedor y título: Mint, **Football Jersey**.
- Fuente: <https://mint.gg/free-3d-models/football-jersey>.
- Descarga: <https://mint.gg/free-3d-models/download/football-jersey>.
- Licencia declarada por Mint: **CC0 1.0 Universal**, incluida la geometría y sus texturas: <https://creativecommons.org/publicdomain/zero/1.0/>.
- SHA256 de la descarga utilizada: `357b9f659858e7b57766edf3548e55cc775e0b8b4ffe29dc343edb93391ac312`.
- Descargada el 16 de diciembre de 2026. La licencia y la fuente se verificaron en esa fecha.

La base es una prenda plegada y cerrada de 19.694 triángulos. La adaptación reconstruye una silueta vestida con mangas cortas, transfiere un relieve suave de la superficie de Mint y rehace la topología, los paneles y las UV. No conserva sus texturas. El short se modeló desde cero mediante el script del repositorio.

ShirtStudio dedica sus aportes a estos modelos, las máscaras y los metadatos del atlas al dominio público bajo **CC0 1.0 Universal**. Se permiten modificación y redistribución, incluido uso comercial, sin atribución obligatoria. La licencia del código del repositorio se mantiene separada.

## Archivos entregados

Los hashes corresponden a los GLB **después** de meshopt, no a la exportación intermedia de Blender.

| Archivo      | Triángulos | Bytes      | SHA256                                                             |
| ------------ | ---------- | ---------- | ------------------------------------------------------------------ |
| `tshirt.glb` | 3.678      | 31.328     | `213c3060538bf95435a79a581249399e26feb89575e43915f7bebe67f71259b9` |
| `short.glb`  | 2.050      | 16.968     | `f7f66408f5b51f2f4768c544655bc2be8874a784b4ed93f716ccca314dbbd123` |
| **Total**    | **5.728**  | **48.296** | —                                                                  |

`packages/assets/src/verify-kit.ts` recalcula presupuesto, hashes, cajas de montaje y solapamientos UV sobre los archivos finales.
