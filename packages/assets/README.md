# Assets del kit de fútbol

El kit estático inicial entrega `apps/web/public/models/tshirt.glb` y `short.glb`, en metros y glTF Y-up. Se montan con transformación identidad; el frente mira hacia +Z. La camiseta mide aproximadamente 907 × 693 × 260 mm; el short, 530 × 430 × 238 mm. Hay 30 mm de separación vertical entre las piezas para garantizar montaje sin intersecciones. No hay esqueleto ni animación.

| Pieza        | Triángulos | Bytes       |
| ------------ | ---------- | ----------- |
| Camiseta     | 15.540     | 91.100      |
| Short        | 8.750      | 48.848      |
| **Conjunto** | **24.290** | **139.948** |

El total cumple RNF-REN-01 de la adenda incluso usando 2 MB decimales (2.000.000 bytes), además del límite de 2 MiB del check existente. Los GLB usan `EXT_meshopt_compression` y `KHR_mesh_quantization`; el futuro GLTFLoader debe configurar MeshoptDecoder. No se modifica el visor en esta entrega.

## Procedencia y adaptación

Fuente: Mint [Football Jersey](https://mint.gg/free-3d-models/football-jersey), **CC0 1.0 Universal**, 19.694 triángulos. Descargar desde <https://mint.gg/free-3d-models/download/football-jersey>. Hash de entrada, licencia y hashes finales: [LICENSE-models.md](../../apps/web/public/models/LICENSE-models.md).

La fuente es una camiseta **plegada y cerrada**, sin mangas útiles como prenda vestida. Un corte lateral de la malla original no produce un kit utilizable. `blender/build_kit.py` reconstruye la silueta con retopología restringida y transfiere, mediante rayos BVH, hasta 0,375 mm de relieve de la tela original. Se sustituyen topología, proporciones, mangas, UV y materiales; no es un despliegue fiel del patrón de confección original. El short es geometría propia con cintura abierta, entrepierna y dos piernas abiertas. No se incluyen las texturas de Mint.

## Reproducción

Se utilizó **Blender 4.5.18 LTS**, Linux x64, compilación `4b433dc91dcc` del 15 de diciembre de 2026. Descarga portable oficial: <https://download.blender.org/release/Blender4.5/blender-4.5.18-linux-x64.tar.xz>. No instalar con sudo. Estos comandos se ejecutan desde la raíz del repositorio; todo lo descargado queda fuera de él.

```sh
kit_tmp=$(mktemp -d /tmp/shirtstudio-kit.XXXXXX)
curl -fL https://download.blender.org/release/Blender4.5/blender-4.5.18-linux-x64.tar.xz -o "$kit_tmp/blender.tar.xz"
tar -xJf "$kit_tmp/blender.tar.xz" -C "$kit_tmp"
curl -fL https://mint.gg/free-3d-models/download/football-jersey -o "$kit_tmp/mint-football-jersey.glb"
"$kit_tmp/blender-4.5.18-linux-x64/blender" -b --python packages/assets/blender/build_kit.py -- --source "$kit_tmp/mint-football-jersey.glb"
pnpm install --frozen-lockfile
pnpm --filter @shirtstudio/assets optimize:glb "$PWD/apps/web/public/models/tshirt.glb"
pnpm --filter @shirtstudio/assets optimize:glb "$PWD/apps/web/public/models/short.glb"
pnpm exec prettier --write apps/web/public/models/kit-atlas.json
pnpm check:glb
node packages/assets/src/verify-kit.ts
rm -rf -- "$kit_tmp"
```

La fuente debe coincidir con el SHA256 fijado en el script; una descarga diferente falla explícitamente. El algoritmo no usa aleatoriedad. La reproducción binaria requiere estas versiones de Blender y las dependencias fijadas en `pnpm-lock.yaml`; al cambiarlas hay que recalcular hashes y revisar las capturas. Los scripts de optimización se invocan con ruta absoluta porque pnpm cambia el directorio al del paquete.

## Paneles, UV y máscaras

Nodos, mallas y materiales estables: **Front**, **Back**, **Sleeve_L**, **Sleeve_R**, **Collar** y **Short**. Izquierda/derecha se refieren a quien lleva la prenda. Los paneles se cortan por los costados; cada manga contiene caras de frente/espalda e islas distintas. Los perfiles ovalados se cosen por los costados sin tapas rectangulares. El cuello en V tiene un ribete continuo y material/zona Collar independiente; su única abertura es la de la cabeza. Cada manga forma un tubo abierto con sección ovalada. El short une suavemente cadera y dos perneras tubulares, con cintura abierta y entrepierna. Las mangas admiten color/patrón, sin área de texto declarada.

El desarrollo por longitud de arco de las secciones del torso y las perneras usa una escala común de **0,60 UV/m**, equivalente a 1.228,8 px/m en un canvas de 2048 px. Back invierte U respecto del eje físico X, para que el texto se lea desde fuera; ambos paneles tienen V hacia arriba en Blender. El exportador convierte V al convenio glTF, con origen arriba a la izquierda. Frente y espalda tienen cajas UV disjuntas incluso contando costuras; todas las caras del short, incluidas ambas piernas y sus costuras, ocupan islas sin superposición.

`kit-atlas.json` identifica zonas, mallas/materiales, coordenadas y rectángulos imprimibles conservadores: 340 × 360 mm en cada cara del torso y 120 × 130 mm en cada pierna/cara del short. Los SVG `camiseta-mascara.svg` y `short-mascara.svg` contienen máscaras decorables blancas sobre fondo transparente, con un `path` por malla (su `id` coincide con el nombre). Seleccionar ese path para componer una zona; el fragmento `#Front` del JSON identifica el elemento, no impone que el cargador SVG recorte automáticamente el documento. Rasterizar a 2048 × 2048 y aplicar un margen interior de 1 px cubre la cuantización UV de meshopt. Las áreas imprimibles son subconjuntos de estas máscaras; no incluyen costuras ni huecos.

En el short, el arco horizontal se normaliza por fila a un semiperímetro de referencia de 360 mm. Así los cuatro límites U del cosido exterior permanecen en 0,034 / 0,466 / 0,534 / 0,966 a cualquier altura. La cuadrícula anterior dibujaba una lente estrecha al retornar sobre el costado y parecía una ranura; la comparación con material sólido y la topología confirmaron que la superficie estaba cerrada. Esta corrección cambia solo UV del short: sus posiciones y normales coinciden con v2, y la camiseta es idéntica byte por byte. El verificador comprueba también esos límites UV para detectar una regresión.

Son metadatos geométricos iniciales: falta la aprobación visual de catálogo y el seed completo de plantilla con fuentes, paleta, presets y capas. No se declara cerrado §7.1 de la adenda por añadir solamente los modelos.

## Verificación y capturas

```sh
pnpm check:glb
pnpm check:glb apps/web/public/models/short.glb
node packages/assets/src/verify-kit.ts /tmp/verificacion-kit.json
pnpm --filter @shirtstudio/assets test
```

La camiseta pasa `check:glb` tal cual. El short cumple bytes y triángulos, pero el mismo check falla porque exige primitivas llamadas frente/espalda: Short tiene una sola malla/material, como permite la adenda. No se altera ese check ni se añaden nombres ficticios. `verify-kit.ts` decodifica ambos GLB finales y comprueba el **presupuesto conjunto**, materiales por zona, UV en 0..1, ausencia de triángulos UV degenerados, intersecciones de área entre todos los triángulos UV, orientación del torso, separación de las cajas físicas y topología tras soldar costuras a 0,1 mm. Debe haber exactamente cuatro bucles de abertura en camiseta (cabeza, dos puños y bajo) y tres en short (cintura y dos perneras), sin aristas no manifold ni costuras rotas.

Resultado: cero solapamientos UV; densidad medida del torso imprimible tras cuantizar: **1.179,87–1.262,38 px/m** en camiseta y **1.173,21–1.268,43 px/m** en short, dentro de ±5 % de la escala nominal de 1.228,8 px/m. Los rectángulos del short se sitúan en los muslos, fuera de la transición de entrepierna. La orientación usa el desarrollo del arco horizontal: origen U 0,23 en Front y 0,75 en Back; V conserva la escala física vertical. Las regiones imprimibles excluyen costuras y cuello. No se promete continuidad de patrón entre islas.

Para regenerar evidencia se necesita Python 3 con Pillow y una fuente accesible por fontconfig, o `KIT_FONT=/ruta/fuente.ttf`. Los GLB de producción no contienen las texturas de prueba.

```sh
python packages/assets/blender/make_evidence_textures.py /tmp/glb-capturas
"$kit_tmp/blender-4.5.18-linux-x64/blender" -b --python packages/assets/blender/build_kit.py -- --source "$kit_tmp/mint-football-jersey.glb" --evidence /tmp/glb-capturas
rsvg-convert /tmp/glb-capturas/uv-camiseta.svg -o /tmp/glb-capturas/uv-camiseta.png
rsvg-convert /tmp/glb-capturas/uv-short.svg -o /tmp/glb-capturas/uv-short.png
```

Ejecutar este bloque antes de borrar `kit_tmp`. El script vuelve a exportar GLB sin comprimir: después hay que repetir optimización y verificación. `rsvg-convert` es opcional; los layouts SVG ya son imágenes vectoriales completas.

Evidencia de esta entrega, fuera del repositorio: `/tmp/shirtstudio-review.VgTh/glb-capturas/v3/`. Contiene `kit-frente.png`, `kit-espalda.png`, `kit-perfil.png`, `kit-tres-cuartos.png`, `kit-cuello.png`, `kit-solido-tres-cuartos.png`, `short-costado.png`, `short-costado-solido.png`, `uv-camiseta.svg/png`, `uv-short.svg/png`, texturas de cuadrícula con **FRENTE/ESPALDA**, flechas y etiquetas de cada pierna, y los informes `verificacion.json` (GLB finales) y `topologia.json` (malla Blender). La vista ampliada de cuello y la vista sólida permiten revisar la geometría además de la cuadrícula. Los renders headless usan la misma geometría previa a meshopt; la orientación y ausencia de solapamientos se verifican además sobre los GLB comprimidos. La retícula del torso y las etiquetas se leen sin reflejo; las discontinuidades visibles en mangas/costuras se mantienen fuera del área imprimible.

Esta verificación de assets no mide FPS, carga móvil, persistencia ni comportamiento del futuro editor R3F. El acabado es una base simple para PoC, no una simulación de tela o un patrón industrial.
