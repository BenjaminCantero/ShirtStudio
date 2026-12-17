# Licencia y procedencia de los modelos

## Origen

Todo el contenido es **propio y procedural**: la geometría de la camiseta y del short, las UV, las máscaras, el esculpido de pliegues, los mapas de normales y de oclusión ambiental horneados y la textura de tejido deportivo se generan con los scripts de `packages/assets/blender/` (Blender 4.5.18 LTS, Python). No se usa ninguna malla, textura, patrón ni marca de terceros.

Versiones anteriores de la camiseta transferían un relieve suave de la prenda «Football Jersey» de Mint (CC0 1.0). Esta versión ya no depende de esa fuente: se eliminó el relieve transferido y su comprobación de SHA256. Los configuradores profesionales de camisetas de fútbol se usaron solo como referencia visual de calidad, sin copiar nada de ellos.

ShirtStudio dedica sus aportes a estos modelos, las texturas, las máscaras y los metadatos del atlas al dominio público bajo **CC0 1.0 Universal**. Se permiten modificación y redistribución, incluido uso comercial, sin atribución obligatoria. La licencia del código del repositorio se mantiene separada.

## Archivos entregados

Los hashes de los GLB corresponden a los archivos **después** de meshopt, no a la exportación intermedia de Blender.

| Archivo                    | Triángulos | Bytes       | SHA256                                                             |
| -------------------------- | ---------- | ----------- | ------------------------------------------------------------------ |
| `tshirt.glb`               | 15.312     | 96.732      | `92edb4554f08f68c17a302c56b2ebb0e5dc9ca657b59614cc7935a3fec4104af` |
| `short.glb`                | 10.018     | 62.480      | `6187b5c001d4c45b5e2d0f18e20ee46318ba5130702aee2b0d584b96514e61eb` |
| **Total GLB**              | **25.330** | **159.212** | —                                                                  |
| `tshirt-normal.webp`       | —          | 58.762      | `4ae870f816bb2ae3adbf2a35a4a6a184abee138047bff2e8108df5b6034be169` |
| `tshirt-ao.webp`           | —          | 87.214      | `6ff9b38f7d199cacb4532d42e254f97efd0ac49d73fafb13a88de9665ca5e9ad` |
| `short-normal.webp`        | —          | 42.688      | `d0500f10758ba8d2e1f21ad110611f43ce6f288cfc6c6ccc132a321fda610687` |
| `short-ao.webp`            | —          | 71.348      | `94f755c44aba1a3303c343b5b22475d9df32cbd0be1b694c6ed5b0061ff0241b` |
| `tejido-malla-normal.webp` | —          | 6.416       | `af7a16c8db1050469bf323f09e0ee7fe2e37861912943bfa6d13f78ae9e070ab` |
| **Total texturas**         | —          | **266.428** | —                                                                  |

`packages/assets/src/verify-kit.ts` recalcula presupuesto, hashes de los GLB, cajas de montaje y solapamientos UV sobre los archivos finales. Los hashes de las texturas se comprueban con `sha256sum`.
