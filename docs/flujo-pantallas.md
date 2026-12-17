# Flujo y wireframes (T06) — Trazabilidad: sección 5.1 (casos de uso)

Estado: **borrador para revisión**. Producto: CreateShirt (el repo aún se llama ShirtStudio).
Fecha: 2026-11-28.

> **AVISO — la especificación de casos de uso (sección 5.1, CU-01 a CU-05) NO está en el repo.**
> Los CU de este documento son **SUPUESTOS** inferidos de las pantallas de Stitch y del producto.
> Ninguno es oficial. Se validan solo contra el mapa de pantallas de este documento.
> Hay que contrastarlos con la spec real (ver sección 5).

Entradas usadas: `docs/diseno-stitch-referencia.md` (referencia visual, no verdad), `docs/identidad-visual.md`.
Decisiones del usuario aplicadas: GLB real de camiseta cuello redondo, Inter, cuello redondo
(el texto "cuello en V" de la tarjeta de Stitch se descarta).

---

## 1. Mapa de pantallas

Estado de implementación observado: `apps/web` solo tiene el esqueleto T01; no hay rutas de producto.
Todo lo de abajo es propuesta.

| #   | Pantalla             | Ruta                                                                           | Acceso                                    | Wireframe                                              |
| --- | -------------------- | ------------------------------------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------ |
| P0  | Inicio               | `/`                                                                            | público                                   | redirige a `/catalogo` (propuesta, sin landing en MVP) |
| P1  | Catálogo             | `/catalogo`                                                                    | público                                   | 3.1                                                    |
| P2  | Editor 3D            | `/editor?model=<slug>` (diseño nuevo) y `/editor/<designId>` (diseño guardado) | público para editar; guardar exige sesión | 3.2 (solo estructura; detalle en T07)                  |
| P3  | Mis diseños          | `/mis-disenos`                                                                 | requiere sesión                           | 3.3                                                    |
| P4  | Cuenta               | `/cuenta`                                                                      | requiere sesión                           | 3.4                                                    |
| P5  | Iniciar sesión       | `/iniciar-sesion` (`?next=<ruta>`)                                             | público                                   | 3.5                                                    |
| P6  | Registro             | `/registro` (`?next=<ruta>`)                                                   | público                                   | 3.5                                                    |
| P7  | Recuperar contraseña | `/recuperar`                                                                   | público                                   | 3.5                                                    |
| P8  | 404 / error          | `/404`, error boundary                                                         | cualquiera                                | texto                                                  |

Árbol:

```
/                     -> /catalogo
/catalogo             P1
/editor               P2 (sin ?model y sin id: redirige, ver 2.2)
  ?model=<slug>       diseño nuevo
/editor/<designId>    P2 diseño guardado (solo dueño)
/mis-disenos          P3  (sin sesión -> /iniciar-sesion?next=/mis-disenos)
/cuenta               P4  (sin sesión -> /iniciar-sesion?next=/cuenta)
/iniciar-sesion       P5
/registro             P6
/recuperar            P7
```

### 1.1 Navegación global

Navbar fija (de Stitch, ajustada): wordmark `createshirt.` (izq, enlaza a `/catalogo`) | Catálogo · Editor 3D · Mis diseños | derecha: "Iniciar sesión" (sin sesión) o menú de usuario (con sesión: Mi cuenta, Cerrar sesión).

- Pestaña activa marcada con texto + estilo (no solo color; identidad-visual.md §7).
- Móvil: nav colapsa a menú; el editor usa pantalla completa con barra mínima (detalle T07).
- "Mis diseños" visible siempre; sin sesión lleva a login con `next`.
- "Editor 3D" en nav: ver issue I-01 abajo.

---

## 2. Flujo y decisiones

### 2.1 Flujo principal

```
Entrada --> /catalogo --"Personalizar 3D"--> /editor?model=x
                                                 | editar (anónimo permitido: SUPUESTO)
                                                 | Guardar
                                  con sesión <---+---> sin sesión
                                      |                   |
                                      |        /iniciar-sesion?next=/editor...  (borrador conservado)
                                      v                   v
                                 guardado en /editor/<id> (estado "Guardado")
                                      |
                       /mis-disenos <-+-> abrir/duplicar/renombrar/eliminar
```

### 2.2 Issues observados (priorizados)

Observados = sacados de la referencia Stitch o del mapa. Marcados (A) los que dependen de un supuesto.

| ID   | Prio  | Issue                                                                                                                                   | Fix mínimo                                                                                                                                       |
| ---- | ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-01 | Alta  | Navbar de Stitch pone "Editor 3D" como pestaña principal, pero el editor necesita modelo. Entrar sin modelo = pantalla rota o vacía.    | `/editor` sin contexto: si hay borrador local o último diseño, abrirlo; si no, redirigir a `/catalogo` con aviso "Elige un modelo para empezar". |
| I-02 | Alta  | (A) Guardar exige sesión pero el usuario ya invirtió trabajo en el editor. Login a mitad pierde el diseño.                              | Conservar borrador local antes de ir a login y restaurarlo al volver (`next`). Mostrar el motivo: "Inicia sesión para guardar".                  |
| I-03 | Alta  | Stitch no muestra estado de guardado ni errores (no hay feedback de red, sin conexión, fallo de guardado).                              | Estado de guardado visible en editor (T07); fallo = mensaje persistente + reintentar sin perder cambios.                                         |
| I-04 | Alta  | Catálogo sin estados vacío/error/carga definidos. GLB pesado: la tarjeta usa imagen estática, correcto; el GLB solo carga en el editor. | Skeletons en la grilla; error con "Reintentar"; vacío con mensaje. En editor: progreso de carga del GLB y fallback si WebGL falla.               |
| I-05 | Media | Tarjeta de Stitch: "cuello en V", precio CLP. Contradice decisión (cuello redondo). El precio implica compra, no confirmado en spec.    | Texto "cuello redondo". Precio: pendiente de spec (Q-11).                                                                                        |
| I-06 | Media | Etiquetas pequeñas: `text-xs` en acciones críticas ("Personalizar 3D", "Editar"). Mínimo táctil y legibilidad en móvil.                 | Botones >= 44 px de alto, texto >= 14 px (identidad: text-sm mínimo para acciones).                                                              |
| I-07 | Media | Panel de capas de Stitch mezcla lista de capas y propiedades sin vínculo claro con la capa activa.                                      | Estructura: lista de capas arriba, propiedades de la capa seleccionada abajo (T07).                                                              |
| I-08 | Media | "Mis diseños" sin vacío ni confirmación de borrado definidos.                                                                           | Vacío con CTA a catálogo; borrar con confirmación o deshacer.                                                                                    |
| I-09 | Baja  | Dos tokens para texto principal (#111827 vs neutral-900).                                                                               | Resuelto en T08, no afecta flujo.                                                                                                                |
| I-10 | Baja  | "Finalizar" aparece en el requisito del editor pero no tiene destino definido.                                                          | Ver Q-10. Mientras: botón existe, destino = pendiente.                                                                                           |

---

## 3. Wireframes (una pantalla a la vez)

Convención: `[ ]` botón, `( )` campo, `{ }` estado condicional, `...` repetición.

### 3.1 P1 Catálogo — `/catalogo`

Objetivo: elegir un modelo y entrar al editor en un clic.

```
+----------------------------------------------------------------+
| NAVBAR                                                         |
+----------------------------------------------------------------+
| Catálogo                                       (Buscar?) (Filtro?) |
| Elige un modelo y personalízalo en 3D                           |
|                                                                |
| +-----------+  +-----------+  +-----------+                     |
| | [badge]   |  | [badge]   |  | [badge]   |                     |
| | imagen    |  | imagen    |  | imagen    |   grilla 3/2/1 col  |
| | modelo    |  | modelo    |  | modelo    |                     |
| | Nombre    |  | Nombre    |  | Nombre    |                     |
| | cuello red|  | ...       |  | ...       |                     |
| | {precio?} |  |           |  |           |                     |
| | [Personalizar 3D ->]                                           |
| +-----------+  +-----------+  +-----------+                     |
+----------------------------------------------------------------+
```

- Toda la tarjeta es clicable; CTA "Personalizar 3D" -> `/editor?model=<slug>`.
- Buscar/filtrar: solo si hay > 1 pantalla de modelos (MVP probable: pocos modelos, sin filtros). Q-12.
- Estados: **carga** skeletons; **vacío** "Aún no hay modelos disponibles" (sin CTA útil; contacto); **error** "No pudimos cargar el catálogo" + [Reintentar]; modelo inexistente referido desde editor -> aviso en catálogo.
- Fuera de alcance: detalle de producto separado (no hay en Stitch).

### 3.2 P2 Editor 3D — `/editor?model=<slug>` | `/editor/<id>` (solo estructura; detalle en T07)

```
+----------------------------------------------------------------+
| BARRA DEL EDITOR (reemplaza la navbar completa o la reduce)     |
| [<- Catálogo]  Nombre del diseño   {estado guardado}  [Guardar] [Finalizar] |
+--------------------------------------------------+-------------+
| Barra de herramientas (deshacer/rehacer, ...)    |  PANEL      |
|                                                  |  Capas      |
|            LIENZO 3D (GLB)                       |  ---------  |
|            rotar / zoom                          |  Propiedades|
|            {cargando GLB} {error WebGL}          |  de capa    |
|                                                  |  activa     |
+--------------------------------------------------+-------------+
```

- Zonas fijas: barra superior, herramientas, lienzo, panel lateral derecho (capas arriba, propiedades abajo).
- Móvil: lienzo arriba, panel como hoja inferior (T07).
- Salir con cambios sin guardar: confirmación "Tienes cambios sin guardar".
- Estados estructurales: cargando GLB, error de carga/WebGL (mensaje + volver al catálogo), diseño inexistente o ajeno (`/editor/<id>` -> 404 o login), guardado (idle/guardando/guardado/error).
- Todo lo demás (herramientas, atajos, propiedades, deshacer) = T07.

### 3.3 P3 Mis diseños — `/mis-disenos`

```
+----------------------------------------------------------------+
| NAVBAR                                                         |
+----------------------------------------------------------------+
| Mis diseños                              [+ Nuevo diseño]       |
| (Ordenar: más recientes v)                                      |
|                                                                |
| +-----------+  +-----------+                                    |
| | miniatura |  | miniatura |                                    |
| | Nombre    |  | Nombre    |                                    |
| | Modelo · Editado hace 2 d |                                    |
| | [Abrir]  [...menú: Renombrar, Duplicar, Eliminar]            |
| +-----------+  +-----------+                                    |
+----------------------------------------------------------------+
```

- Sin sesión: redirige a `/iniciar-sesion?next=/mis-disenos`.
- **Vacío**: "Aún no tienes diseños" + [Elegir un modelo] -> `/catalogo`.
- **Carga**: skeletons. **Error**: mensaje + [Reintentar].
- Eliminar: diálogo de confirmación (o toast con Deshacer). Duplicar/renombrar: SUPUESTO (Q-6).
- [+ Nuevo diseño] -> `/catalogo`.

### 3.4 P4 Cuenta — `/cuenta`

```
+----------------------------------------------------------------+
| NAVBAR                                                         |
+----------------------------------------------------------------+
| Mi cuenta                                                      |
| Perfil      Nombre (    )   Correo (    ) {solo lectura?}       |
|             [Guardar cambios]                                  |
| Seguridad   [Cambiar contraseña]                               |
| Sesión      [Cerrar sesión]                                    |
| Zona peligrosa  [Eliminar cuenta]  (SUPUESTO, Q-8)             |
+----------------------------------------------------------------+
```

- Sin sesión: redirige a login con `next=/cuenta`.
- Errores: validación inline junto al campo; fallo de red = mensaje y conservar datos.
- Eliminar cuenta: confirmación explícita y aviso sobre diseños guardados.

### 3.5 P5/P6/P7 Autenticación — `/iniciar-sesion`, `/registro`, `/recuperar`

```
Iniciar sesión                        Registro
+----------------------+             +-------------------------+
| Correo (        )    |             | Nombre (        )       |
| Contraseña (    )    |             | Correo (        )       |
| [Iniciar sesión]     |             | Contraseña (    )       |
| ¿Olvidaste? -> /recuperar          | [Crear cuenta]          |
| ¿Sin cuenta? -> /registro          | ¿Ya tienes? -> /iniciar-sesion |
+----------------------+             +-------------------------+
{contexto: "Inicia sesión para guardar tu diseño"}  si viene de editor
Recuperar: (Correo) [Enviar enlace]  -> confirmación neutra (no revela si existe el correo)
```

- Tras éxito: ir a `next` (si es ruta interna válida) o a `/mis-disenos`.
- Errores: credenciales incorrectas (mensaje genérico), correo ya registrado, contraseña débil, sin red. Mensajes en el campo y con texto, no solo color.
- Método de autenticación (correo+clave, social, enlace mágico): pendiente de spec (Q-5).
- Si solo hay un método de acceso en MVP, P6/P7 pueden no existir (Q-5).

---

## 4. Validación de CU-01 a CU-05 (SUPUESTOS, no oficiales)

Cada CU es inferido. Estado: **VALIDADO SOBRE MAPA** = el recorrido es alcanzable en el mapa propuesto, con pasos y pantallas definidos; **PENDIENTE DE SPEC** = el alcance real depende de la spec 5.1. En todos los casos la validación solo prueba coherencia del mapa, no cumplimiento de la spec oficial. Por eso ninguno es "oficial".

### CU-01 (SUPUESTO) Explorar catálogo y elegir modelo

- Actor: visitante o usuario con sesión.
- Pantallas: P1 -> P2.
- Pasos: 1) entra a `/catalogo` (directo o vía `/`). 2) ve tarjetas de modelos. 3) elige una. 4) pulsa "Personalizar 3D". 5) llega a `/editor?model=<slug>` con el GLB del modelo.
- Alternos/errores: catálogo vacío; error de carga (Reintentar); `slug` inválido -> vuelta a catálogo con aviso.
- Alcanzable: sí, 1 clic desde la entrada.
- Estado: **VALIDADO SOBRE MAPA**. Pendiente de spec: si hay filtros/búsqueda, precio y alcance (Q-1, Q-11, Q-12).

### CU-02 (SUPUESTO) Personalizar camiseta en el editor 3D

- Actor: visitante o usuario con sesión.
- Pantallas: P2.
- Pasos: 1) editor carga GLB. 2) rota/zoom. 3) edita capas y propiedades (tipografía, número y nombre, color de dorsal, escudo, sponsor: ejemplos de Stitch, no confirmados). 4) deshacer/rehacer. 5) ve el estado de guardado.
- Alternos/errores: fallo GLB/WebGL; salir con cambios sin guardar; dispositivo táctil.
- Alcanzable: sí desde CU-01. Edición anónima: SUPUESTO.
- Estado: **PENDIENTE DE SPEC**. El mapa cubre la entrada y la estructura; qué se puede personalizar y cuánto lo define la spec y T07 (Q-2, Q-3).

### CU-03 (SUPUESTO) Guardar diseño

- Actor: usuario con sesión (SUPUESTO: se exige sesión).
- Pantallas: P2, P5/P6, P3.
- Pasos: 1) pulsa Guardar en el editor. 2a) con sesión: se guarda, estado "Guardado", URL pasa a `/editor/<id>`. 2b) sin sesión: se conserva el borrador local, va a `/iniciar-sesion?next=/editor...`, tras entrar se restaura y se guarda. 3) el diseño aparece en `/mis-disenos`.
- Alternos/errores: fallo de red/servidor (reintentar, sin perder cambios); sesión expirada al guardar; nombre vacío o duplicado; límite de diseños (si existe).
- Alcanzable: sí, condicionado a conservar el borrador a través del login (I-02).
- Estado: **PENDIENTE DE SPEC**. Mapa coherente, pero sesión obligatoria, autoguardado vs manual y límites dependen de la spec (Q-4, Q-7).

### CU-04 (SUPUESTO) Gestionar mis diseños

- Actor: usuario con sesión.
- Pantallas: P3 -> P2.
- Pasos: 1) abre `/mis-disenos`. 2) ve la lista con miniaturas. 3) abre uno -> `/editor/<id>`. 4) o renombra, duplica, elimina (con confirmación). 5) o crea nuevo -> `/catalogo`.
- Alternos/errores: sin sesión -> login con `next`; lista vacía (CTA a catálogo); error de carga; diseño borrado en otra sesión (404 amable); fallo al eliminar.
- Alcanzable: sí desde navbar y tras CU-03.
- Estado: **PENDIENTE DE SPEC**. Recorrido abrir/crear validado en mapa; renombrar/duplicar/eliminar son supuestos (Q-6).

### CU-05 (SUPUESTO) Gestionar cuenta (registro, acceso, perfil)

- Actor: visitante / usuario.
- Pantallas: P5, P6, P7, P4.
- Pasos: 1) "Iniciar sesión" en navbar. 2) login o registro. 3) vuelta a `next` o `/mis-disenos`. 4) en `/cuenta` edita perfil o cierra sesión. 5) recuperar contraseña desde `/recuperar`.
- Alternos/errores: credenciales inválidas, correo duplicado, enlace de recuperación vencido, sesión expirada, error de red.
- Alcanzable: sí, desde navbar y desde guardar (CU-03).
- Estado: **PENDIENTE DE SPEC**. Método de autenticación y alcance de la cuenta no confirmados (Q-5, Q-8).

Resumen:

| CU (supuesto)                           | Pantallas     | Estado              |
| --------------------------------------- | ------------- | ------------------- |
| CU-01 Explorar catálogo y elegir modelo | P1, P2        | VALIDADO SOBRE MAPA |
| CU-02 Personalizar en editor 3D         | P2            | PENDIENTE DE SPEC   |
| CU-03 Guardar diseño                    | P2, P5/P6, P3 | PENDIENTE DE SPEC   |
| CU-04 Gestionar mis diseños             | P3, P2        | PENDIENTE DE SPEC   |
| CU-05 Gestionar cuenta                  | P5-P7, P4     | PENDIENTE DE SPEC   |

Recorrido extremo a extremo (CU-01 -> 02 -> 03 -> 04): alcanzable en el mapa sin pasos muertos, siempre que se conserve el borrador al pasar por login (I-02).

---

## 5. Preguntas para el usuario

Si tiene la spec 5.1, pegarla (o ponerla en `docs/`) y se contrasta contra la sección 4. Si no, responder:

1. **Lista de CU.** ¿CU-01 a CU-05 en la spec son exactamente: explorar catálogo, personalizar, guardar, mis diseños, cuenta? Si no, ¿cuáles son (título, actor, objetivo) y en qué orden?
2. **CU-02.** ¿Qué es personalizable en el MVP? ¿Color de camiseta, texto/número/nombre, imagen subida, escudo, sponsor, o solo los ejemplos de Stitch?
3. **Edición anónima.** ¿Se puede editar sin cuenta y exigir login solo al guardar, o el editor requiere sesión desde el inicio?
4. **CU-03.** ¿Guardado manual, autoguardado o ambos? ¿Hay un límite de diseños por usuario? ¿El diseño necesita nombre al guardar?
5. **Autenticación.** ¿Método: correo y contraseña, social, enlace mágico? ¿Hace falta recuperar contraseña y verificación de correo?
6. **CU-04.** ¿Qué acciones hay sobre un diseño guardado: abrir, renombrar, duplicar, eliminar, compartir, exportar?
7. **Roles.** ¿Hay solo un tipo de usuario o también administrador (gestionar catálogo)? ¿El catálogo se administra desde la app o por datos?
8. **CU-05.** ¿Qué incluye "cuenta": perfil, cambiar contraseña, eliminar cuenta, direcciones, historial de pedidos?
9. **Idioma y región.** ¿Solo español (Chile)? ¿Se necesita más de un idioma?
10. **"Finalizar".** ¿Qué hace: ¿exportar imagen/PDF, enviar a producción/cotización, solo marcar como terminado? ¿A qué pantalla lleva?
11. **Compra y precio.** ¿El MVP tiene precio (CLP en Stitch), carrito o pago? Si no, se quita el precio de la tarjeta y no hay pantallas de compra.
12. **Catálogo.** ¿Cuántos modelos en el MVP? ¿Se necesitan búsqueda, filtros o categorías, o basta una grilla?
13. **Plataformas.** ¿Móvil es obligatorio para el editor o solo escritorio en el MVP?

Supuestos de este documento que no vienen de ninguna fuente y necesitan confirmación: edición anónima, sesión requerida al guardar, renombrar/duplicar/eliminar, eliminar cuenta, rutas en español (`/catalogo`, `/mis-disenos`, `/cuenta` vienen de Stitch; `/iniciar-sesion`, `/registro`, `/recuperar` son propuesta), `/` redirige a catálogo.

## Decisiones del usuario (MVP)

| Tema                   | Decisión                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Edición sin cuenta     | Sí. Editar anónimo con borrador local; login solo al guardar o finalizar; el borrador se restaura al volver del login. |
| Personalizable en MVP  | Color del dorsal, imagen subida, número y nombre, escudo y sponsor.                                                    |
| Precio, carrito o pago | No en el MVP. Se quita el precio de la tarjeta del diseño de Stitch.                                                   |
| Guardado               | Ambos: autoguardado periódico y botón guardar explícito; indicador de estado en la UI (T07).                           |

Pendientes de respuesta del usuario: método de autenticación, acciones sobre diseños guardados, rol administrador, alcance de la cuenta, idiomas, destino de "Finalizar", cantidad de modelos y búsqueda/filtros, y si el editor es obligatorio en móvil.
