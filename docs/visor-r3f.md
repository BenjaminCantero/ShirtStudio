# Visor R3F y composición por zona

El editor usa los GLB de `public/models` con transformación identidad y seis texturas independientes de 2048 × 2048. `KitR3F` adapta el estado actual; `KitVisualViewer` es la entrada para integrar el futuro esquema/store. El motor procedural permanece en `kit3d` como referencia visual, pero el editor ya no lo ejecuta. Retirarlo requiere verificar la paridad y completar la migración de §8 de la adenda.

## Contrato de integración

`KitVisualInput`, en `src/lib/composicion/zonas.ts`, contiene `camiseta`, `short` y un registro `zonas` con los IDs de `kit-atlas.json`: `camiseta.frente`, `camiseta.espalda`, ambas mangas, cuello y `short`. Cada zona recibe `color`, `secundario`, `vivos`, `patron` y, opcionalmente, `nombre`, `dorsal`, `logo` y `sponsor` (URLs de imágenes). El dorsal es una cadena: `07` conserva el cero inicial. Los textos se conservan completos; las restricciones actuales pertenecen al formulario. Las imágenes mantienen su proporción y se recortan al área imprimible.

La integración con Zustand/Zod debe seleccionar las capas visibles, resolver bases/regiones/patrón y entregar estos valores a `KitVisualViewer entrada={visual}`; cámara, zoom e historial no pertenecen a esa entrada. El puente actual es `r3f/adaptador.ts`: no modifica `useDisenoEditor`, `packages/shared` ni los stores. Un dorsal del short solo se crea para una plantilla de short, y ocupa la primera isla frontal derecha: no se replica en otras piernas. Las mangas no aceptan texto/imágenes y el cuello solo recibe color.

Este contrato transitorio cubre los controles existentes, no toda la futura pila de capas: texto/imagen libres, orden, transformaciones arbitrarias, fuentes del catálogo y selección por raycast necesitan ampliar el plan 2D al integrar el esquema compartido. No persistir esta interfaz como sustituto del esquema Zod.

## Composición y recursos

`zonasAfectadas` y `posicionTexto` son funciones puras; `componerZona` dibuja el resultado sobre un canvas recibido, sin importar Three, R3F ni shaders. `patrones.ts` conserva los cinco patrones originales y normaliza sus paneles de referencia a la región del atlas. Las máscaras SVG se seleccionan por ID de malla y se cargan una vez. Color base fuera de la máscara actúa como sangrado de seguridad frente a la cuantización UV; patrones e impresiones se recortan por superficie y las impresiones además por su rectángulo imprimible conservador.

La espalda del GLB ya invierte U para lectura exterior. El compositor no refleja texto y las `CanvasTexture` usan `flipY=false`, según glTF. Se espera `document.fonts.ready` y se usa la fuente de sistema de esta integración transitoria. No se guardan sustituciones de fuentes de catálogo. Los patrones no prometen continuidad en costuras/islas.

El visor usa `frameloop="demand"`, iluminación blanca, fondo liso, MeshoptDecoder local de Three y OrbitControls sin desplazamiento lateral. El zoom está limitado a 0,6–2,5 y la elevación a ±30°. Las vistas rápidas duran 320 ms; con movimiento reducido son inmediatas. Vista inicial restaura frente, elevación y zoom. La interacción manual detiene el giro automático. Las geometrías/materiales clonados pertenecen a cada instancia y se liberan junto con sus texturas al desmontar. Los GLB originales permanecen en la caché acotada de `useGLTF` (dos URLs), sin reutilizar materiales editables entre instancias. Se desactiva la regeneración de mipmaps en cada edición; se conserva filtrado lineal.

Sin WebGL2 se conserva el fallback SVG y se muestra un aviso, con las mismas herramientas del editor. Ese fallback todavía no consume el nuevo compositor ni reproduce logos; la paridad completa de RF-EDI-08 y la retirada definitiva del motor siguen pendientes. Los errores de carga 3D muestran una acción de recuperación por recarga y no desmontan el resto del editor.

## Evidencia y reproducción

Después de `pnpm build`, ejecutar `node apps/web/scripts/medir-editor.mjs /tmp/bundle-editor.json`. Suma gzip de los scripts iniciales únicos del HTML estático de `/editor`, incluidos runtime y React/Next; excluye los módulos diferidos del visor. El script falla al superar 350.000 bytes. No equivale al total descargado después de abrir una plantilla: Three/R3F/Drei sí se descargan entonces.

Medición en Chromium 158.0.8127.107, producción local, 1440 × 1000, Intel Core i5-12450H, ANGLE/Mesa Intel ADL GT2: **200.770 bytes gzip iniciales**, por debajo de RNF-REN-07. En 12 cambios alternados de nombre con franjas, el tiempo evento `input` → frame fue **2,7–59,1 ms** (máximo 59,1 ms); el compositor invalidó únicamente `camiseta.espalda`. `performance.getEntriesByName("kit_actualizacion")` expone el tiempo desde el efecto hasta el siguiente frame y los IDs afectados; para medir evento → frame se resta la marca del evento a `startTime + duration`. Incluye composición y envío del frame; no es una medición del escaneo físico de pantalla. Una prueba anterior de desarrollo con SwiftShader superó 100 ms: no se acredita el requisito en render por software ni en móviles con esta evidencia.

Capturas y JSON de mediciones: `/tmp/shirtstudio-review.VgTh/visor-capturas/`, fuera del repositorio. `frente.png`, `espalda.png` y `tres-cuartos.png` usan franjas, nombre **ÁLVAREZ** y dorsal **07**. La espalda demuestra lectura sin reflejo. El GLB disponible tiene un solo corte y cuello: los presets que anuncian polo/manga larga no cambian su geometría hasta disponer de sus assets validados. No se acredita aquí persistencia, FPS móvil, carga 4G ni cierre completo del PoC.

Las pruebas Vitest verifican dimensiones, invalidación por zona, orientación de coordenadas, texto sin truncado/reflejo y ubicación única del dorsal de short. Validaciones de la entrega: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`.
