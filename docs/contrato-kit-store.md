# Contrato compartido y store de kit — editor integrado

El contrato v2 de `@shirtstudio/shared` implementa §4.3 de la adenda. Se exportan
los esquemas de color, transformación, siete variantes de capa, diseño y los
metadatos de plantilla necesarios para validar, con sus tipos inferidos. Shared
no depende de React, Next, Nest ni del navegador; genera ESM y CJS para cliente y API.

`KitDesignSchema` valida la estructura estricta. Para aceptar un diseño se debe
usar `createKitDesignSchema(template).parse(payload)` o
`validateKitDesign(payload, template)`, que además comprueban la versión de
plantilla, piezas, zonas, regiones, fuentes, patrones, identidades, orden y
cantidades. El resultado normaliza hexadecimal a mayúsculas y texto a NFC antes
de contar puntos de código Unicode. Los dorsales siguen siendo cadenas: `00` y
`07` conservan sus ceros. Las cadenas son texto plano y nunca se deben interpretar
como HTML. Se rechazan controles, claves desconocidas y números no finitos.

`TemplateMetadataSchema` es el subcontrato de validación del catálogo, no su
manifiesto completo de GLB/UV. Declara piezas, zonas, roles, capacidades, regiones,
patrones, fuentes, dimensiones físicas y posiciones deportivas iniciales. Los
IDs de pieza/zona/región son estables; el UUID identifica la plantilla y cada capa.
No se deduce una zona de una etiqueta de interfaz.
Los patrones permitidos de cada pieza y los tipos de capa permitidos de cada
zona deben ser únicos, igual que regiones, fuentes e identificadores.

Las comprobaciones que necesitan recursos externos entran mediante
`KitValidationContext`: `intersectsPrintable` debe usar máscara y métricas reales;
`assetReady` debe resolver propiedad, estado ready, dimensiones y proporción del
asset. Si no se aportan, solo se aplican las reglas disponibles en el payload y
el catálogo. Esta entrega no acredita validación geométrica, fuentes cargadas ni
assets procesados. La futura API deberá resolver la plantilla versionada y esos
recursos antes de escribir el diseño completo en una transacción.

## Migración y seeds

`migrateKitDesign` acepta v1 o v2 y rechaza explícitamente otras versiones. El
formato v1 de `LegacyDesignV1Schema` representa la camiseta de la SRS: base con
`area: body`, texto con `font`, imagen con `asset_id`, zonas `front/back` y
coordenadas normalizadas planas. Cada capa incorpora su `layer_index` de la fila
histórica. El llamador aporta un UUID para la base si no existe y un mapa de
nombres de fuente históricos a IDs autorizados. No hay sustitución silenciosa de
fuente ni conversión de texto libre a nombre/dorsal.

Se requiere una plantilla de camiseta sin short y con la misma identidad/versión
histórica. La migración crea exactamente una base, conserva IDs, visibilidad,
contenido, referencias a assets y transformaciones, resuelve las zonas y conserva
el orden relativo de las capas localizadas. Renumera `layer_index` de forma
contigua desde cero, con la base primero; no conserva los valores numéricos
históricos de los índices. Rechaza duplicados y
valida el resultado v2 antes de devolverlo; no realiza escrituras.

`kitDesignFromPreset` convierte los presets previos con metadatos e IDs inyectados.
`apps/web/src/lib/kitSeeds.ts` lo aplica a los siete presets actuales sin copiar
sus valores. El editor crea su documento inicial con el mismo generador y los metadatos compartidos. Cuerpo y short se convierten
en bases independientes; mangas/vivos en regiones; patrón, nombre y dorsal en sus
capas. El short de un conjunto no recibe dorsal automáticamente; el preset de
short individual sí conserva el suyo. No se inventan escudos ni assets.

Los metadatos de seed son **candidatos**, con dimensiones y posiciones de trabajo,
sin GLB ni máscaras aprobados. Las seis familias candidatas OFL son Bebas Neue,
Oswald, Anton, Barlow Condensed, Roboto Condensed y Montserrat. Archivos de fuentes,
licencias, hashes y ajuste a UV deberán incorporarse al catálogo validado. Los
seeds no acreditan los requisitos de assets de §7.1.

## Uso del store

`createKitEditorStore(initialDesign, template, options)` crea una instancia vanilla
Zustand por editor. `useDisenoEditor` la consume con `useStore` de Zustand. Las
acciones validan el diseño completo antes de confirmarlo y lanzan errores Zod o
errores de operación en español; el editor los muestra en un `role="alert"`. Un rechazo no modifica diseño, historial ni redo.

- `design` es el único estado persistible y el único seguido por zundo.
- `view` contiene cámara, selección, zona activa y piezas ocultas del visor.
- `drag.preview` contiene la vista previa validada del gesto; `selectKitPreview`
  selecciona esa preview cuando existe, y el diseño confirmado en reposo.
- `serializeKitDesign` serializa exclusivamente el diseño confirmado. No implica
  guardado remoto, revisión confirmada ni autoguardado.

El historial conserva 100 pasos. `beginDrag`, `updateDrag` y `endDrag` agrupan un
gesto en una confirmación; `cancelDrag` lo descarta. Mientras haya arrastre se
rechazan otras ediciones. Undo/redo cancelan la preview antes de operar. Cambios
de vista y ediciones equivalentes no crean historial. `openDesign` valida y abre
otro diseño de la misma versión de plantilla, limpia historial/preview y reinicia
vista; para otra plantilla se crea otra instancia del store. El historial nunca
se serializa.

Hay acciones para base/regiones, patrón, nombre/dorsales independientes, añadir,
editar, mover, reordenar, ocultar, borrar y duplicar capas. Nombre/dorsal vacío
o compuesto solo por espacios elimina la capa opcional; el contenido no vacío
se conserva sin recortar. Las bases no se borran ni duplican. Patrón, nombre,
dorsal y escudo tampoco se duplican, por sus máximos por pieza o zona, y la acción
devuelve un error explícito en español. Reordenar recibe
todos los IDs de capas localizadas; base y patrón conservan su función reservada
en la composición. Ocultar la base mantiene su capa: el futuro compositor debe
usar el color inicial de plantilla como fallback opaco.

`editLayer` bloquea cambios de identidad, tipo, pieza, zona y orden.
`moveLayerToZone(id, zoneId)` cambia explícitamente la zona y su pieza de destino,
conservando la transformación normalizada, y valida capacidades, área imprimible,
reglas por rol y máximos de tipo/zona antes de confirmar. Nombre solo admite
espalda de camiseta, dorsal frente/espalda/short y escudo frente/short/manga
habilitada. Base y patrón no admiten esta acción.

`setPattern(pieceId, kind, properties?)` permite colores secundarios/de acento y
`opacity` opcionales. Al crear una capa, cada color omitido toma el color base
actual de esa pieza y la opacidad omitida vale `1`. Al editar un patrón existente,
los campos omitidos conservan su valor; la opacidad acepta `[0,1]` y se valida
igual que el resto del diseño. `kind: null` elimina el patrón y la ausencia de
capa equivale a sólido.

## Pruebas y trabajo pendiente

`pnpm test` ejecuta Vitest con cobertura V8 y umbral de 70 % en sentencias, ramas,
funciones y líneas para estos módulos. Las pruebas verifican las siete variantes,
límites, capacidades, los cinco rechazos de §7.2.6, Unicode/NFC, acentos, ceros
iniciales, round-trip JSON, migración v1→v2, todos los presets, operaciones del
store, atomicidad y agrupación de cien eventos de arrastre.

Trazabilidad: RF-CAP-01/02/03/04/06/07/09/10/11/13, RF-HIS-01/02/03,
RNF-SEG-08 y RNF-MAN-03/06. RF-CAP-05/08/12 necesitan además geometría, recursos
y/o validación de assets que corresponderán al compositor y API.

El editor está integrado con Zustand y zundo. Se mantienen el visor R3F, sus
marcadores de zona, el fallback SVG, el panel móvil y la exportación. La validación
de máscaras y recursos del catálogo sigue siendo independiente de esta integración.

## Persistencia (API + Prisma)

La persistencia remota está implementada en `apps/api` (`/api/v1/designs`, ver README). Puntos de contrato:

- La API valida `datos` con `createKitDesignSchema(plantilla)`; los metadatos de plantilla vienen del catálogo seed compartido (`SEED_TEMPLATES`, `packages/shared/src/kitSeedTemplates.ts`), que sustituye a la copia local de `kitSeeds.ts`. Plantilla o versión desconocida → 422.
- Se guarda siempre v2 normalizado. Al leer se aplica `migrateKitDesign` (v1 → v2) sin reescribir la fila.
- Guardar y abrir usan `KitDesign` directamente. Se eliminaron el reducer local,
  el tipo plano `Diseno` del editor y el adaptador bidireccional `disenoKit.ts`.
  `kitPresentation.ts` contiene solo metadatos y un selector de lectura que deriva
  los props del visor, los controles y las tarjetas. Esa apariencia nunca se
  edita ni se envía a la API. Los UUID, orden, transformaciones y las capas que
  los controles actuales no exponen se conservan al guardar.
- Cada editor monta una instancia propia con su plantilla. Al abrir otro ID se
  remonta el editor, incluso si comparte plantilla; no mezcla historiales.
- Cámara y piezas ocultas usan `view` y no generan historial. Los botones y
  Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z y Ctrl+Y llaman a zundo. Dentro de campos de texto
  se conserva el deshacer nativo del navegador. El límite sigue siendo 100 pasos;
  los cambios discretos de controles son pasos y los gestos de capas mantienen
  `beginDrag`/`endDrag`. `beginEdit(clave)` agrupa texto (nombre/número), hex,
  selector de color y grosor: el primer cambio registra el estado anterior y
  pausa zundo; los siguientes actualizan el documento confirmado sin añadir
  pasos. `endEdit` reanuda al blur, soltar/cancelar el puntero o soltar una tecla
  del slider; cambiar de campo, deshacer/rehacer, abrir o guardar también cierra
  el grupo. Los clics discretos cierran cualquier grupo antes de editar.
- `setEditorColor` cambia regiones vinculadas (ambas mangas/cuello/vivos) y
  los colores asociados del patrón en una sola confirmación validada.
- El estado de guardado compara la serialización del documento actual con la
  instantánea enviada, no con la respuesta tardía. Editar durante una petición
  deja cambios pendientes; undo hasta la instantánea guardada vuelve a limpio.
  Se mantienen el candado síncrono contra doble clic, el UUID de creación fijo,
  el reintento 409 mediante PATCH y el aviso `beforeunload`.

## Contorno independiente del dorsal

V2 incorpora la propiedad opcional `typography`:

```json
{
  "font_id": "anton",
  "outline_color": "#FACC15",
  "outline_width": 0.005
}
```

Es estado persistible y entra en zundo. `outline_color: null` significa automático;
el grosor está limitado a 0–0,02 y la fuente debe pertenecer a la plantilla.
`setTypography` confirma el estilo y actualiza fuente de nombre/dorsales y
contorno de dorsales de forma atómica. Al añadir o recrear una capa deportiva
se usa este estilo. Se conserva con solo nombre y también sin nombre ni dorsal.
Los valores iniciales de diseños nuevos son Bebas Neue, contorno automático y 0,005.

Los v2 previos sin `typography` siguen siendo válidos: `resolveKitTypography`
lee el dorsal/nombre existentes y aplica valores por defecto solo si faltan.
No se reescriben documentos al leer y no se cambia la versión de esquema ni SQL.
La API valida y conserva la nueva propiedad tanto en POST como en PATCH/GET.

Compatibilidad de actualización: desplegar primero la API con el shared ampliado
(acepta documentos anteriores), y después la web. En esta tarea no se despliega.
Para revertir la web se debe mantener la API ampliada: una API anterior rechaza
el campo adicional en los documentos nuevos. No degradar el contrato de la API
ni eliminar `typography` de datos guardados sin una migración y respaldo explícitos.

## Logos: límite visible y plan pendiente

Escudo y sponsor son previsualizaciones locales con URLs `blob:` revocadas al
cambiar archivo o desmontar. No forman parte del documento, de zundo ni del
resultado del guardado; se pierden al recargar. El tab Logos lo indica antes de
subir y una nota visible sobre el editor lo repite mientras haya logos cargados,
incluso después de guardar. No se suben archivos a S3/RustFS en este PR.

El siguiente paso requiere un flujo de assets: crear un recurso del usuario,
obtener una URL de subida prefirmada, validar/procesar MIME, dimensiones y tamaño,
marcarlo `ready`, y crear una capa `escudo`/`image` con su `asset_id` estable y zona.
La API debe verificar propiedad y estado del asset al guardar. El visor resolverá
el ID a una URL temporal, sin persistir `blob:` ni URLs prefirmadas. Solo entonces
los logos entrarán en undo/redo y en el aviso de cambios sin guardar; las subidas
fallidas no deben generar capas confirmadas y requerirán limpieza de huérfanos.

## Evidencia de integración

- `EditorWorkspace.test.tsx` usa controles y guardado reales con transporte
  simulado validado: edición, zundo, identidad de capas, recarga, contorno sin
  dorsal/sin texto, recreación de dorsal, edición durante guardado y reintento 409.
- `kitEditorStore.test.ts` prueba la atomicidad de mangas/patrón y estilo,
  normalización, rechazo y undo/redo. `kitPresentation.test.ts` cubre el catálogo.
- `apps/api/test/designs.e2e-spec.ts` verifica POST/GET/PATCH contra PostgreSQL real,
  con estilo independiente sin dorsal y sin texto, y rechazo sin escritura parcial.
- Verificación manual local con `DEV_FIXED_USER=1`: conjunto con franjas,
  dorsal 10, nombre ÁLVAREZ, fuente Anton y contorno amarillo; deshacer/rehacer,
  guardar, recargar y abrir desde Mis diseños. Capturas en
  `/home/beeinx/.cache/shirtstudio-review/zustand-capturas/`.

## Correcciones tras la revisión de PR #9

`/editor` sin `model` ni `id` mantiene el selector de plantillas de Develop:
es intencional y sus enlaces abren `/editor?model=<slug>`. Un diseño guardado se
abre por `id` sin necesitar `model`, ya que la plantilla sale del documento.
Ambos recorridos tienen pruebas de workspace; no se añade una plantilla implícita.

El hook se suscribe por diseño, preview, vista consumida, indicadores de historial
y acciones mediante selectores y `useShallow`. La serialización, apariencia,
acciones y objeto devuelto se memorizan. Cambiar selección/zona activa sin cambiar
los slices consumidos no renderiza; cambiar cámara conserva las referencias de
apariencia y acciones.

Antes de POST/PATCH se valida la instantánea con el esquema compartido y la
plantilla del editor. Un rechazo local muestra «No se puede guardar: el diseño
no es válido» con los motivos del contrato y `role="alert"`; no llama a la API.
Los errores remotos mantienen sus mensajes propios. Las pruebas incluyen estado
inválido tanto en creación como en actualización, v2 de PR #8 sin `typography`,
interacción de BottomSheet móvil y varios cambios por gesto con un solo undo.
Las capturas actualizadas están en `zustand-capturas/v2/` dentro de la ruta de
evidencia anterior.
