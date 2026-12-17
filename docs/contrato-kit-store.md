# Contrato compartido y store de kit — entrega 4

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
sus valores ni conectar el catálogo actual al store. Cuerpo y short se convierten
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
Zustand por editor. La UI futura puede consumirla con `useStore` de Zustand. Las
acciones validan el diseño completo antes de confirmarlo y lanzan errores Zod o
errores de operación en español; la integración deberá mostrarlos en un mensaje
accesible. Un rechazo no modifica diseño, historial ni redo.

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

**La integración del editor queda para un PR posterior**, coordinada con el visor
R3F/composición 2D. `useDisenoEditor` permanece intacto. Faltan conectar controles,
atajos y mensajes accesibles, validar el catálogo real y sus recursos, conectar
persistencia NestJS/Prisma y verificar rendering y recorte reales.

## Persistencia (API + Prisma)

La persistencia remota está implementada en `apps/api` (`/api/v1/designs`, ver README). Puntos de contrato:

- La API valida `datos` con `createKitDesignSchema(plantilla)`; los metadatos de plantilla vienen del catálogo seed compartido (`SEED_TEMPLATES`, `packages/shared/src/kitSeedTemplates.ts`), que sustituye a la copia local de `kitSeeds.ts`. Plantilla o versión desconocida → 422.
- Se guarda siempre v2 normalizado. Al leer se aplica `migrateKitDesign` (v1 → v2) sin reescribir la fila.
- `apps/web/src/lib/disenoKit.ts` convierte entre el estado plano del editor (`useDisenoEditor`) y `KitDesign`. **El editor aún no usa el store Zustand** (`kitEditorStore`): abrir un diseño carga el `Diseno` inicial del reducer del editor. Migrar la UI al store sigue pendiente.
- Limitaciones del adaptador: no se persisten logos/sponsor (TODO previo de subida a almacenamiento) ni colores de piezas que la plantilla no tiene (p. ej. `short` en una camiseta); sin dorsal ni nombre no hay capa tipográfica y la fuente/contorno vuelven a sus valores por defecto.
