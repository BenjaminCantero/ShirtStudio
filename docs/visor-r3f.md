# Visor R3F y composición por zona

El editor usa los GLB de `public/models` con transformación identidad y seis texturas independientes de 2048 × 2048. `KitR3F` adapta el estado actual; `KitVisualViewer` es la entrada para integrar el futuro esquema/store. El motor procedural permanece en `kit3d` como referencia visual, pero el editor ya no lo ejecuta. Retirarlo requiere verificar la paridad y completar la migración de §8 de la adenda.

## Contrato de integración

`KitVisualInput`, en `src/lib/composicion/zonas.ts`, contiene `camiseta`, `short` y un registro `zonas` con los IDs de `kit-atlas.json`: `camiseta.frente`, `camiseta.espalda`, ambas mangas, cuello y `short`. Cada zona recibe `color`, `secundario`, `vivos`, `patron` y, opcionalmente, `nombre`, `dorsal`, `logo` y `sponsor` (URLs de imágenes). El dorsal es una cadena: `07` conserva el cero inicial. Los textos se conservan completos; las restricciones actuales pertenecen al formulario. Las imágenes mantienen su proporción y se recortan al área imprimible.

La integración con Zustand/Zod debe seleccionar las capas visibles, resolver bases/regiones/patrón y entregar estos valores a `KitVisualViewer entrada={visual}`; cámara, zoom e historial no pertenecen a esa entrada. El puente actual es `r3f/adaptador.ts`: no modifica `useDisenoEditor`, `packages/shared` ni los stores. Un dorsal del short solo se crea para una plantilla de short, y ocupa la primera isla frontal derecha: no se replica en otras piernas. Las mangas no aceptan texto/imágenes y el cuello solo recibe color.

Este contrato transitorio cubre los controles existentes, no toda la futura pila de capas: texto/imagen libres, orden, transformaciones arbitrarias, fuentes del catálogo y selección por raycast necesitan ampliar el plan 2D al integrar el esquema compartido. No persistir esta interfaz como sustituto del esquema Zod.

## Composición y recursos

`zonasAfectadas` y `posicionTexto` son funciones puras; `componerZona` dibuja el resultado sobre un canvas recibido, sin importar Three, R3F ni shaders. `patrones.ts` conserva los cinco patrones originales y normaliza sus paneles de referencia a la región del atlas. Las máscaras SVG se seleccionan por ID de malla y se cargan una vez. Los bounds del polígono UV completo (comandos absolutos M/L/Z del atlas actual) definen el dominio del patrón, independientemente del imprimible. Un SVG inválido, un nodo/atributo ausente o una descarga fallida produce un error con archivo e ID; los formatos de path futuros requieren ampliar explícitamente el lector. Color base fuera de la máscara actúa como sangrado de seguridad frente a la cuantización UV; patrones e impresiones se recortan por superficie y las impresiones además por su rectángulo imprimible conservador.

La espalda del GLB ya invierte U para lectura exterior. El compositor no refleja texto y las `CanvasTexture` usan `flipY=false`, según glTF. Las tipografías se cargan con `FontFace` bajo demanda (ver «Realismo del render»); el id de fuente desconocido cae a Bebas Neue. Los patrones no prometen continuidad en costuras/islas.

El visor usa `frameloop="demand"`, entorno de estudio (ver «Realismo del render»), MeshoptDecoder local de Three y OrbitControls sin desplazamiento lateral. El zoom está limitado a 0,6–2,5 y la elevación a ±30°. Las vistas rápidas duran 320 ms; con movimiento reducido son inmediatas. Vista inicial restaura frente, elevación y zoom. La interacción manual detiene el giro automático. Las geometrías/materiales clonados pertenecen a cada instancia y se liberan junto con sus texturas al desmontar. Los GLB originales permanecen en la caché acotada de `useGLTF` (dos URLs), sin reutilizar materiales editables entre instancias. (Revisado en «Realismo del render»: ahora hay mipmaps y anisotropía.) El canvas 2D de 2048 se prepara con `willReadFrequently` y sin alfa para evitar la lectura implícita de otro contexto GPU antes de copiarlo a WebGL. La firma anterior solo se confirma al terminar la composición con éxito y sin cancelación.

Sin WebGL2 se conserva el fallback SVG y se muestra un aviso, con las mismas herramientas del editor. Ese fallback todavía no consume el nuevo compositor ni reproduce logos; la paridad completa de RF-EDI-08 y la retirada definitiva del motor siguen pendientes. Los errores de carga 3D muestran una acción de recuperación por recarga y no desmontan el resto del editor.

## Evidencia y reproducción

Después de `pnpm build`, ejecutar `node apps/web/scripts/medir-editor.mjs /tmp/bundle-editor.json`. Suma gzip de los scripts iniciales únicos del HTML estático de `/editor`, incluidos runtime y React/Next; excluye los módulos diferidos del visor. El script falla al superar 350.000 bytes. No equivale al total descargado después de abrir una plantilla: Three/R3F/Drei sí se descargan entonces.

Medición v2 en Chromium 158.0.8127.107, producción local, 1440 × 1000, Intel Core i5-12450H, ANGLE/Mesa Intel ADL GT2: **201.553 bytes gzip iniciales**, por debajo de RNF-REN-07. En 18 cambios (seis por caso), el tiempo evento → frame fue:

| Cambio                       | Zonas                          | Rango        |
| ---------------------------- | ------------------------------ | ------------ |
| Nombre                       | Espalda                        | 20,6–28,5 ms |
| Franjas ↔ esports            | Frente, espalda y ambas mangas | 64,3–79,5 ms |
| Color secundario con franjas | Frente, espalda y ambas mangas | 60,1–83,2 ms |

`performance.getEntriesByName("kit_actualizacion")` expone el tiempo desde el efecto hasta el siguiente frame y los IDs afectados; para medir evento → frame se resta la marca del evento a `startTime + duration`. Incluye composición y envío del frame; no es una medición del escaneo físico de pantalla. Antes de preparar el canvas en CPU se observaron hasta 216,3 ms al cambiar cuatro zonas; se conserva la resolución de 2048 al corregir ese coste. La corrida previa de desarrollo con SwiftShader superó 100 ms: no se acredita el requisito en render por software ni en móviles con esta evidencia.

Capturas y JSON de mediciones v2: `/tmp/shirtstudio-review.VgTh/visor-capturas/v2/`, fuera del repositorio. `frente.png`, `espalda.png` y `tres-cuartos.png` usan franjas, nombre **ÁLVAREZ** y dorsal **07**. La espalda demuestra lectura sin reflejo. El GLB disponible tiene un solo corte y cuello: los presets que anuncian polo/manga larga no cambian su geometría hasta disponer de sus assets validados. No se acredita aquí persistencia, FPS móvil, carga 4G ni cierre completo del PoC.

Las pruebas Vitest verifican dimensiones, invalidación por zona, orientación de coordenadas, texto sin truncado/reflejo y ubicación única del dorsal de short. Validaciones de la entrega: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`.

## Correcciones de revisión y logos

`imagenes.ts` comprueba PNG/JPEG/WebP, máximo 5.000.000 bytes, firma binaria coherente y dimensiones de hasta 4096 px por lado antes de aceptar el archivo en el editor. El bitmap preparado conserva proporción y tiene un máximo de 1024 px por lado antes de entrar al compositor. No se fuerza `crossOrigin` en `blob:` ni `data:`; los fallos de decodificación se anuncian en un estado visible con `role=status` y `aria-live`. Los rechazos de formulario usan `role=alert`. La validación y el reescalado liberan siempre su URL temporal; al sustituir/quitar se revoca la URL previa, y al desmontar se revocan las restantes. Los contadores por slot descartan resultados de validaciones antiguas.

La evidencia `v2/antes/` reproduce el defecto original: franjas solo en parte de una pierna y una banda sin patrón en los hombros. `v2/despues/` muestra frente/short y costados con franjas/esports usando los bounds completos. Se usó un arnés temporal de `KitVisualViewer` porque la interfaz legada mantiene el short sólido; su fuente se conserva fuera del repositorio en `v2/arnes-cobertura.tsx.txt`. La ruta del arnés no forma parte del producto ni del bundle entregado. `logos.json` registra seis URLs creadas y las seis revocadas al desmontar; hay capturas de logo/sponsor correctos, archivo rechazado y logo no disponible. El fallback 2D con paridad se aplaza explícitamente a otra entrega del MVP.

Las 23 pruebas web incluyen cobertura fuera del imprimible, esports en torso/short/mangas, proporción y recorte de logo/sponsor, múltiples zonas afectadas, SVG/nodo/atributo ausentes, descarga fallida con reintento, tipo/firma/tamaño/dimensiones de imagen, reducción, CORS y revocación incluso ante fallo de decodificación.

## Realismo del render

**Material.** `MeshPhysicalMaterial` (`r3f/materialTela.ts`) y no `MeshStandardMaterial`, solo por `sheen`: la fibra de poliéster dispersa luz en el contorno de la prenda, algo que el PBR estándar no modela. `roughness` 0,84, `sheen` 0,3 teñido con el color de la zona (un velo blanco aclaraba los oscuros y difuminaba la silueta) y sin clearcoat/transmisión. Prioridad de mapas: (1) `normalMap`/`aoMap` del propio GLB, (2) los declarados en `kit-atlas.json › mapas`, (3) malla procedural. Si hay normal de pliegues (1 o 2), la malla procedural entra como `bumpMap` fino; si no, es el `normalMap`. Sin mapas declarados el visor funciona igual (degradación limpia); un archivo de mapa que falle se avisa por consola y se ignora.

**Malla procedural** (`lib/composicion/tela.ts`). Tile de 256 px con 8×8 hoyuelos escalonados (tipo birdseye) sobre un punto sutil, tileable por derivación toroidal. Celda ≈ 2,6 mm reales (0,6 UV/m). Sin texturas de terceros.

**Contrato `mapas` del atlas** (opcional; rutas relativas a `/models/`):

```json
"mapas": {
  "normal": { "camiseta": "tshirt-normal.webp", "short": "short-normal.webp" },
  "ao": { "camiseta": "tshirt-ao.webp", "short": "short-ao.webp" },
  "malla": { "archivo": "malla-normal.webp", "repeticion": 80 }
}
```

Cada valor puede ser un string (todas las zonas) o un registro por pieza (`camiseta`/`short`), ID de zona o nombre de malla; gana la clave más específica. Se rechazan URL absolutas y `..`. Los mapas de AO/normal se cargan con `flipY=false` (convención glTF, UV 0,0 arriba-izquierda) y espacio de color no-color. `mapas.malla` solo se usa si no hay normal de pliegues.

**Escena** (`r3f/escena.tsx`). Entorno de estudio **procedural** (softboxes `Lightformer` sobre bóveda gris, cubemap de 256 px renderizado una vez): cero bytes de red, sin HDRI de terceros ni licencia que documentar. Una luz direccional con sombra suave (mapa de 1024 px) para la sombra propia de mangas/cuello, y `ContactShadows` bajo el borde inferior real del modelo. Fondo `#e6e7ea`. Tone mapping **Khronos PBR Neutral** (ACES vira rojos/azules saturados; para colores de equipo interesa la fidelidad). Texturas compuestas en sRGB; normales/AO sin conversión. El visor ocupa todo el área del escenario y el encuadre se calcula según el aspecto. Los marcadores numerados de zona (1 escudo, 2 dorsal) se mantienen y ahora siguen la prenda 3D: se anclan por raycast a Front/Back, se proyectan a pantalla tras cada frame y solo se muestran cuando su cara mira a la cámara; se posicionan por DOM, sin re-render de React. Vistas rápidas frente/espalda/mangas, zoom 60–250 % y límites de órbita ya existían en `EditorViewer`.

**Tipografías y contorno.** `public/fonts/` (licencias OFL y `LICENSE-fonts.md`): Bebas Neue, Anton y Barlow Condensed (WOFF2). Nombre y dorsal se dibujan con trazo exterior redondeado + relleno encima, a 2048 px; el texto se reduce (no se deforma) si no cabe. Contorno por defecto: color de vivos si contrasta con el texto, si no el inverso; contorno personalizado del mismo tono que el texto deja el interior del color de la prenda. `ZonaVisual` gana `fuente`, `contorno` y `grosorContorno` (0–0,02 de lienzo). El editor expone tipografía, color de contorno y grosor en la pestaña Dorsal. **Esquema compartido:** `packages/shared/src/kit.ts` ya define `font_id`, `outline_color` (opcional) y `outline_width` (0–0,02) en la capa de dorsal, y `font_id` en nombre/texto; no se necesitó campo nuevo ni migración. El catálogo debe publicar `font_ids` `bebas-neue`, `anton` y `barlow-condensed`; un id desconocido usa Bebas Neue.

**Presupuesto añadido.**

| Recurso                                    | Disco/red                                            | GPU aprox.                             |
| ------------------------------------------ | ---------------------------------------------------- | -------------------------------------- |
| Fuentes WOFF2 (3)                          | 118 KB total; se descarga solo la elegida (22–57 KB) | —                                      |
| Tile normal + tile altura 256²             | 0 (generados)                                        | 2 × 341 KB con mips                    |
| Mipmaps de las 6 texturas compuestas 2048² | 0                                                    | +5,6 MB por zona (+33 %), máx. 33,6 MB |
| Mapa de sombra 1024²                       | 0                                                    | ≈ 4 MB                                 |
| ContactShadows 512² + cubemap entorno 256² | 0                                                    | ≈ 3 MB                                 |
| Mapas declarados por el atlas (si existen) | los que declare el atlas                             | según su tamaño                        |

**Mediciones** (Chromium 158, producción local, 1440×1000, ANGLE/Mesa Intel ADL GT2; misma sesión y máquina para base y rama, equipo con carga de otros procesos, por eso los valores absolutos son mayores que los de la tabla histórica de arriba). Reposo: 0 llamadas de dibujado en 3 s (`frameloop="demand"` se mantiene). Arrastre de órbita: ≈ 60 FPS, p95 de frame 16,8 ms. Recomposición evento → frame, media de 6 cambios:

| Cambio                      | Develop    | Esta rama  |
| --------------------------- | ---------- | ---------- |
| Nombre (1 zona)             | 45–52 ms   | 53–62 ms   |
| Tipografía (1 zona)         | —          | 59–64 ms   |
| Franjas ↔ esports (4 zonas) | 162–223 ms | 198–212 ms |
| Color de mangas (4 zonas)   | 143–190 ms | 184–207 ms |

El coste extra (≈ 5–15 ms) es la generación de mipmaps; no se aisló con precisión por el ruido de la máquina.

**Limitaciones.** La silueta es la del GLB actual (tubos sin pliegues, sin interior de cuello): la diferencia mayor frente a configuradores profesionales es de geometría y mapas horneados, que aportan los GLB nuevos. Sin AO de pantalla: las sombras propias vienen de una luz y del entorno. El sheen es uniforme (no hay máscara de brillo por zona). Capturas en `/tmp/shirtstudio-review.VgTh/visor-realismo-capturas/` (fuera del repo).

## Revisión del PR #6

- **Fallo 3D → fallback SVG.** `ErrorVisor` (`r3f/ErrorVisor.tsx`) llama a `onWebGLUnavailable` en `componentDidCatch`, de modo que cualquier error de render o de carga tras montar (GLB, composición, Suspense) sustituye el visor por el fallback SVG; también se activa si el contexto WebGL se pierde (`webglcontextlost`). El aviso 2D ya no dice solo «WebGL 2 no está disponible».
- **Encuadre.** El canvas ocupa todo el escenario y el encuadre se calcula por cámara según el aspecto; verificado a 1440, 1024 (panel estrecho), 768 y 390 px sin desbordes horizontales. En anchos < 640 px el encuadre baja un 8 % para no solaparse con el HUD superior. El slider de zoom (≥ sm) y la rueda/pellizco actúan sobre la distancia de cámara.
- **Saneado en la capa de composición** (`sanearZona`): colores no `#RRGGBB` → gris seguro (nunca `NaN`), dorsal 1–2 dígitos, nombre NFC sin caracteres de control y ≤ 12, grosor 0–0,02, patrón desconocido → sólido.
- **SSR.** `cargarFuente` devuelve `false` sin tocar `document`/`FontFace` si no existen.
- **Tile procedural.** Con recuento de usos: se crea con el primer material y se libera (`dispose`) al soltar el último (`liberarMaterialTela`).
- **Mapas del atlas.** `cargarMapa` usa `fetch` con tope de 10 s (AbortController), 6 MB y 4096 px por lado; un mapa que llega tras liberar el material se descarta.
