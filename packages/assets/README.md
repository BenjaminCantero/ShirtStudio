# Assets del kit de fútbol

El kit estático entrega `apps/web/public/models/tshirt.glb` y `short.glb`, en metros y glTF Y-up. Se montan con transformación identidad; el frente mira hacia +Z. Medidas aproximadas: ver `verify-kit.ts` (cajas de cada pieza). Hay 30 mm de separación vertical entre las piezas para garantizar montaje sin intersecciones. No hay esqueleto ni animación.

| Pieza        | Triángulos | Bytes       |
| ------------ | ---------- | ----------- |
| Camiseta     | 15.312     | 96.732      |
| Short        | 10.018     | 62.480      |
| **Conjunto** | **25.330** | **159.212** |

El total cumple RNF-REN-01 de la adenda (≤ 30.000 triángulos y ≤ 2 MB decimales, 2.000.000 bytes) y el límite de 2 MiB del check existente. Los GLB usan `EXT_meshopt_compression` y `KHR_mesh_quantization`; el visor debe configurar MeshoptDecoder. Llevan además tangentes (`TANGENT`) para que el mapa de normales se lea igual en cualquier visor. No se modifica el visor en esta entrega.

## Realismo: geometría, pliegues y texturas

Todo es procedural y reproducible; no hay mallas ni texturas de terceros (ver [LICENSE-models.md](../../apps/web/public/models/LICENSE-models.md)). `blender/build_kit.py` hace:

1. **Geometría de baja resolución** (la que se exporta): hombros inclinados 23°, mangas que caen 36° y ligeramente hacia delante, cuello redondo con tira de rib con espesor (cara exterior, canto y cara interior, inclinada hacia el cuello, con el interior visible), bajo tipo faldón y puños con espesor (borde doblado hacia dentro), ligera holgura en el torso y pliegues grandes reales en la malla (caída del bajo, mangas, costados). Short con cintura elástica con espesor, perneras con vuelo y dobladillos con espesor. Los pliegues de la malla se desvanecen dentro de las áreas imprimibles para no alterar la densidad UV.
2. **Alta resolución esculpida**: cada prenda se subdivide ×16 (≈230.000 triángulos la camiseta) y se esculpe de forma **procedural** sobre la prenda «vestida», sin maniquí visible: pliegues radiales de axila, caída vertical desde el pecho, ondas de cintura, ondas del bajo, arrugas concéntricas del hombro, ondulaciones y pliegues de las mangas; en el short, reborde, pespuntes y fruncido de la cintura, pliegues de entrepierna y caída de las perneras, más ruido fino. No se usó simulación de tela de Blender: el esculpido procedural (permitido por el encargo) es determinista y controlable; ver limitaciones.
3. **Horneado** (Cycles, CPU) a las UV de baja resolución: mapa de normales tangente (convención glTF/OpenGL) y oclusión ambiental calculada sobre la alta resolución. La AO se limpia con un cierre morfológico y rellenando los texels negros sin rayo válido dentro de las islas (más 20 px de sangrado) con sus vecinos; eso eliminó marcas oscuras en bajos y cintura. En los texels de normal sin impacto se copia el vecino válido más cercano y se aplica un desenfoque de ≈ 5 px a las normales para quitar los escalones del esculpido (visibles en hombros y mangas); los pliegues anchos se conservan. Las caras de espesor (dobladillos, rib) no se esculpen y quedan neutras. Se limpian los texels sin impacto de rayo y las motas oscuras aisladas.
4. **Tejido deportivo**: normal map de 512 px, tileable, malla fina de orificios escalonados sobre punto jersey, generada por una función matemática.

### Texturas estáticas (fuera del GLB)

Se entregan junto al GLB, en `apps/web/public/models/`, y están descritas en `kit-atlas.json`: el bloque `mapas` sigue el formato que lee el visor del PR #6 (`docs/visor-r3f.md`: `normal`/`ao` por prenda y `malla` con `archivo` y `repeticion`, rutas relativas a `/models/`) y el bloque `texturas` conserva el detalle (espacio de color, convención, uso). Usan el **mismo atlas UV** (`TEXCOORD_0`) que los GLB: hay un mapa por prenda, que sirve a todas las piezas de la prenda (Front, Back, Sleeve_L, Sleeve_R, Collar / Short).

| Archivo                    | Contenido                                               | Tamaño | Bytes       |
| -------------------------- | ------------------------------------------------------- | ------ | ----------- |
| `tshirt-normal.webp`       | normales tangentes de pliegues, camiseta                | 2048²  | 58.762      |
| `tshirt-ao.webp`           | oclusión ambiental (gris), camiseta                     | 2048²  | 87.214      |
| `short-normal.webp`        | normales tangentes de pliegues, short                   | 2048²  | 42.688      |
| `short-ao.webp`            | oclusión ambiental (gris), short                        | 2048²  | 71.348      |
| `tejido-malla-normal.webp` | normal de tejido deportivo, tileable (WebP sin pérdida) | 512²   | 6.416       |
| **Total**                  |                                                         |        | **266.428** |

Cumple RNF-REN-04 (texturas estáticas en WebP). Su peso **no** cuenta para el límite de 2 MB del GLB. Uso en el visor: `normalMap` y `aoMap` (canal R) con espacio de color lineal; el tejido es un segundo normal map de detalle con `RepeatWrapping`, `repeat` = `repeticiones_por_unidad_uv` (166,67: una repetición cada 10 mm a 0,60 UV/m). Los materiales deben ser de doble cara para ver el interior del cuello y de las mangas.

## Procedencia

Sin fuentes externas. Los configuradores profesionales de camisetas de fútbol se usaron solo como referencia visual de calidad; no se copió ningún modelo, marca, diseño ni textura.

## Reproducción

Blender **4.5.18 LTS**, Linux x64, compilación `4b433dc91dcc`. Descarga portable oficial: <https://download.blender.org/release/Blender4.5/blender-4.5.18-linux-x64.tar.xz>, con SHA256 `1109ac2261edee8d1074283ddefc6f150a7590e1d6c73ac00144ce64cc81ffad` (publicado en <https://download.blender.org/release/Blender4.5/blender-4.5.18.sha256>). `blender/descargar_blender.sh` descarga y verifica ese hash contra el publicado y aborta si no coincide; no usa sudo y todo queda fuera del repositorio. Los scripts de Python externos (codificación WebP, evidencias) necesitan Python 3.14.10 y las versiones fijadas de `requirements.txt` (Pillow 13.0.0). Desde la raíz:

```sh
kit_tmp=$(mktemp -d /tmp/shirtstudio-kit.XXXXXX)
python3 -m venv "$kit_tmp/venv" && "$kit_tmp/venv/bin/pip" install -r packages/assets/requirements.txt
blender=$(packages/assets/blender/descargar_blender.sh "$kit_tmp/blender")
mkdir "$kit_tmp/trabajo"
"$blender" -t 4 -b --python packages/assets/blender/build_kit.py -- --work "$kit_tmp/trabajo" --evidence "$kit_tmp/evidencia"
"$kit_tmp/venv/bin/python" packages/assets/blender/encode_texturas.py "$kit_tmp/trabajo" apps/web/public/models
cp "$kit_tmp/trabajo/tshirt.glb" "$kit_tmp/trabajo/short.glb" apps/web/public/models/
pnpm install --frozen-lockfile
pnpm --filter @shirtstudio/assets optimize:glb "$PWD/apps/web/public/models/tshirt.glb"
pnpm --filter @shirtstudio/assets optimize:glb "$PWD/apps/web/public/models/short.glb"
pnpm exec prettier --write apps/web/public/models/kit-atlas.json
pnpm check:glb
node packages/assets/src/verify-kit.ts
```

El proceso no usa aleatoriedad (ruido de valor con semilla fija, Cycles con semilla fija): dos ejecuciones seguidas producen archivos idénticos byte a byte (comprobado con `sha256sum`). El horneado en CPU depende del número de hilos de Blender: los hashes publicados corresponden a `-t 4` (los GLB no dependen de ello); con otro número de hilos las texturas cambian de bytes aunque se vean igual. `--no-bake` regenera solo la geometría. Tarda ≈1 minuto en CPU. Los scripts de optimización se invocan con ruta absoluta porque pnpm cambia el directorio al del paquete. Al cambiar de versión de Blender o de dependencias hay que recalcular hashes y revisar las capturas.

## Paneles, UV y máscaras

Nodos, mallas y materiales estables: **Front**, **Back**, **Sleeve_L**, **Sleeve_R**, **Collar** y **Short**. Izquierda/derecha se refieren a quien lleva la prenda. Los paneles se cortan por los costados; cada manga contiene caras de frente/espalda e islas distintas. Los perfiles ovalados se cosen por los costados sin tapas rectangulares. El cuello redondo tiene una tira de rib continua con espesor y material/zona Collar independiente; su única abertura es la de la cabeza. Los puños, el bajo y la cintura del short tienen borde doblado hacia dentro (mismo material y UV continuas por debajo/encima de la isla). Cada manga forma un tubo abierto con sección ovalada. El short une suavemente cadera y dos perneras tubulares, con cintura abierta y entrepierna. Las mangas admiten color/patrón, sin área de texto declarada.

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

Resultado: cero solapamientos UV; densidad medida del torso imprimible tras cuantizar: **1.170,77–1.256,41 px/m** en camiseta y **1.168,39–1.260,75 px/m** en short, dentro de ±5 % de la escala nominal de 1.228,8 px/m. Los rectángulos del short se sitúan en los muslos, fuera de la transición de entrepierna. La orientación usa el desarrollo del arco horizontal: origen U 0,23 en Front y 0,75 en Back; V conserva la escala física vertical. Las regiones imprimibles excluyen costuras y cuello. No se promete continuidad de patrón entre islas.

Para regenerar evidencia se necesita Python 3 con Pillow y una fuente accesible por fontconfig, o `KIT_FONT=/ruta/fuente.ttf`. Los GLB de producción no contienen las texturas de prueba. Con la carpeta de trabajo de la reproducción (`$kit_tmp/trabajo`) y antes de borrar `kit_tmp`:

```sh
"$kit_tmp/venv/bin/python" packages/assets/blender/make_evidence_textures.py /tmp/kit-cuadricula
"$blender" -b --python packages/assets/blender/render_review.py -- --work "$kit_tmp/trabajo" --out /tmp/kit-capturas --grid /tmp/kit-cuadricula
```

`render_review.py` importa los GLB sin comprimir (mismas UV y normales que los finales), aplica normales, AO y tejido y renderiza con Cycles, luz de estudio suave y fondo claro: frente, espalda, tres cuartos, perfil, cuello, manga, dobladillo, macro de tejido y, del short, cintura, en rojo sólido y con la cuadrícula de prueba (`--quick` baja las muestras). `build_kit.py --evidence` escribe además `uv-*.svg` y `topologia.json`.

Las capturas de esta entrega se generan fuera del repositorio con los comandos anteriores y se describen en el PR. La retícula del torso y las etiquetas se leen sin reflejo; la orientación y la ausencia de solapamientos UV se verifican además sobre los GLB comprimidos.

## Limitaciones conocidas

- Los pliegues son esculpido procedural, no una simulación de tela: leen bien como caída suave, pero no reproducen el comportamiento físico de una prenda real sobre un cuerpo concreto.
- Los bordes doblados siguen los pliegues de la prenda, pero con 1 cm de malla el borde inferior de perneras y dobladillo muestra algo de facetado en la silueta de muy cerca.
- La AO está horneada solo para la cara exterior; el interior de la prenda reutiliza ese mapa.
- Cuello, dobladillos y puños son tiras de espesor de pocos milímetros con 1 cm de resolución de malla; de muy cerca se aprecia el facetado del canto del cuello.
- El short no incluye abertura lateral (opcional en el encargo); las perneras tienen vuelo pero sin corte.
- El visor combina el normal de pliegues con la malla deportiva como normal de detalle (`mapas.malla`, ver `materialTela.ts`).
