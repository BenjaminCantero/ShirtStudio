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
| `tshirt-normal.webp`       | —          | 56.920      | `71275c4611058b2b5745f5d7fcebb3746bacedbf331beec807b3ed28455d341f` |
| `tshirt-ao.webp`           | —          | 90.690      | `441ad699163577aaa863e67450b9fbed59ef69ca75b544caa74390d2b6c9b7f1` |
| `short-normal.webp`        | —          | 42.408      | `3c5c9b5e997ba0c35d821e1bfa4d0f1462da98b0e605b2aa5961c982cb91aa62` |
| `short-ao.webp`            | —          | 75.690      | `fda3b06f44d8238d0e0268036fc706945069efaa23202e2efd58d476e579558b` |
| `tejido-malla-normal.webp` | —          | 6.416       | `af7a16c8db1050469bf323f09e0ee7fe2e37861912943bfa6d13f78ae9e070ab` |
| **Total texturas**         | —          | **272.124** | —                                                                  |

`packages/assets/src/verify-kit.ts` recalcula presupuesto, hashes de los GLB, cajas de montaje y solapamientos UV sobre los archivos finales. Los hashes de las texturas se comprueban con `sha256sum`.
