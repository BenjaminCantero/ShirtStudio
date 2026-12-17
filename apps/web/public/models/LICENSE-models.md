# Licencia y procedencia de los modelos

## Origen

Todo el contenido es **propio y procedural**: la geometría de la camiseta y del short, las UV, las máscaras, el esculpido de pliegues, los mapas de normales y de oclusión ambiental horneados y la textura de tejido deportivo se generan con los scripts de `packages/assets/blender/` (Blender 4.5.18 LTS, Python). No se usa ninguna malla, textura, patrón ni marca de terceros.

Versiones anteriores de la camiseta transferían un relieve suave de la prenda «Football Jersey» de Mint (CC0 1.0). Esta versión ya no depende de esa fuente: se eliminó el relieve transferido y su comprobación de SHA256. Los configuradores profesionales de camisetas de fútbol se usaron solo como referencia visual de calidad, sin copiar nada de ellos.

ShirtStudio dedica sus aportes a estos modelos, las texturas, las máscaras y los metadatos del atlas al dominio público bajo **CC0 1.0 Universal**. Se permiten modificación y redistribución, incluido uso comercial, sin atribución obligatoria. La licencia del código del repositorio se mantiene separada.

## Archivos entregados

Los hashes de los GLB corresponden a los archivos **después** de meshopt, no a la exportación intermedia de Blender.

| Archivo                    | Triángulos | Bytes       | SHA256                                                             |
| -------------------------- | ---------- | ----------- | ------------------------------------------------------------------ |
| `tshirt.glb`               | 15.232     | 95.720      | `dbd8b562f74f7511a1094423236b6347edeea95f068a95771f8c8dceda2292a4` |
| `short.glb`                | 9.558      | 57.304      | `c93c06f53e7e25d151785a9368b92e4f7fe0702902aa4e95636818a2fa49677e` |
| **Total GLB**              | **24.790** | **153.024** | —                                                                  |
| `tshirt-normal.webp`       | —          | 92.636      | `12cdff119e1d7bf6f216f4c47f612c1ba6341b4f77493b4e8a48c70838d14baf` |
| `tshirt-ao.webp`           | —          | 82.958      | `d54d14c4881c12a7d28a0f142ad7aa0bf2c97c6b50436f92ddd53313e2ee4ea7` |
| `short-normal.webp`        | —          | 74.752      | `9269561a5fe3768fdf0e218650ace64628664b6d06cced85b6e3a13efec2c6d0` |
| `short-ao.webp`            | —          | 73.802      | `afa89d7a0411d376206532c66e653413cc982afe167060f83ee46fadfc0cec3f` |
| `tejido-malla-normal.webp` | —          | 6.416       | `af7a16c8db1050469bf323f09e0ee7fe2e37861912943bfa6d13f78ae9e070ab` |
| **Total texturas**         | —          | **330.564** | —                                                                  |

`packages/assets/src/verify-kit.ts` recalcula presupuesto, hashes de los GLB, cajas de montaje y solapamientos UV sobre los archivos finales. Los hashes de las texturas se comprueban con `sha256sum`.
