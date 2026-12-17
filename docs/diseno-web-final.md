# Diseño web final (T06 v2) — basado en maqueta Stitch "Obsidian"

Fuente visual: `/home/beeinx/Escritorio/stitch_createshirt_3d_studio/` (4 pantallas + `obsidian/DESIGN.md`).
Fecha: 2026-12-02. Reemplaza en lo visual a `docs/identidad-visual.md` §3–§5 y a `docs/diseno-stitch-referencia.md`.

## 1. Decisiones del usuario (2026-12-02)

1. **La maqueta manda**: solo modo oscuro, violeta + menta, fuente Geist. Se elimina el modo claro.
2. **Producto = herramienta de diseño, no tienda.** CreateShirt NO vende, NO fabrica, NO envía.
   El usuario diseña su conjunto de fútbol (camiseta + short) y lo guarda/exporta.
   Fuera: precios, €/CLP, telas, gramajes, tallas/cantidades, pedidos, fabricación, tracking,
   "ficha de corte", "lotes", "producción".
3. **Alcance solo fútbol**: camiseta, short, conjunto (camiseta + short). Fuera: esports, streetwear,
   motorsport, hoodie, longsleeve, polo retro de moda.
4. **Landing completa** en `/` (deja de redirigir a `/catalogo`).
5. Estilo "tech" de la maqueta: se conserva la estética (etiquetas mono, chips con punto, bordes finos),
   se quitan métricas falsas (FPS, latencia, UUID, "Studio V2.4", "50K+", "4.9/5", "clústeres operativos").

## 2. Tokens (Tailwind v4 `@theme`, `apps/web/src/app/globals.css`)

| Token              | Valor     | Uso                                           |
| ------------------ | --------- | --------------------------------------------- |
| background         | `#09090b` | fondo app                                     |
| surface-lowest     | `#0c0c0f` | bloques hundidos, code                        |
| surface            | `#111113` | tarjetas                                      |
| surface-high       | `#18181b` | hover, inputs                                 |
| surface-highest    | `#1f1f23` | activos                                       |
| outline-variant    | `#27272a` | bordes 1px                                    |
| outline            | `#3f3f46` | bordes de inputs (≥3:1)                       |
| on-surface         | `#fafafa` | texto principal                               |
| on-surface-variant | `#a1a1aa` | texto secundario                              |
| primary            | `#a78bfa` | acción, foco, links                           |
| primary-strong     | `#8b5cf6` | hover                                         |
| on-primary         | `#09090b` | texto sobre violeta (texto oscuro, no blanco) |
| tertiary           | `#34d399` | éxito, estado "guardado", chips de punto      |
| error              | `#ef4444` | solo errores                                  |

### Contraste WCAG (calculado con script, 2026-12-02)

Ratio = (L1+0.05)/(L2+0.05), luminancia relativa sRGB. Umbrales: texto 4.5, UI/foco 3.
Superficies en orden: background / surface / surface-high / surface-highest.

| Par                                                     | Ratio                         | Resultado                                 |
| ------------------------------------------------------- | ----------------------------- | ----------------------------------------- |
| on-surface `#fafafa` / superficies                      | 19.06 / 18.07 / 16.97 / 15.74 | OK                                        |
| on-surface-variant `#a1a1aa` / superficies              | 7.76 / 7.36 / 6.91 / 6.41     | OK                                        |
| primary `#a78bfa` / superficies (texto, foco)           | 7.31 / 6.93 / 6.51 / 6.04     | OK                                        |
| tertiary `#34d399` / superficies                        | 10.35 / 9.81 / 9.22 / 8.54    | OK                                        |
| on-primary `#09090b` / primary `#a78bfa`                | 7.31                          | OK                                        |
| on-primary `#09090b` / primary-strong `#8b5cf6` (hover) | 4.70                          | OK                                        |
| on-surface `#fafafa` / primary-strong `#8b5cf6`         | 4.06                          | FALLA: no usar texto blanco sobre violeta |
| error `#ef4444` / superficies                           | 5.29 / 5.01 / 4.71 / 4.36     | OK salvo surface-highest como texto       |
| outline `#3f3f46` / superficies                         | 1.91 / 1.81 / 1.70 / 1.57     | FALLA (<3) como borde de control          |
| outline-variant `#27272a` / background                  | 1.34                          | decorativo (divisores)                    |

Ajustes aplicados:

- Nuevo `outline-strong` `#71717a` (4.12 / 3.90 / 3.67 / 3.40): borde de inputs y botón secundario hover.
  `outline` queda para divisores y borde en reposo del botón secundario (el texto identifica el control).
- Nuevo `error-fg` `#f87171` (7.19 / 6.82 / 6.40 / 5.94): texto de error. `error` solo para relleno, borde, punto.

Reglas: bordes > sombras; acento solo funcional; foco `2px solid primary` offset 2px;
nunca fondos claros. Verificar contraste WCAG AA con script (no a ojo) y anotarlo aquí.

Tipografía: **Geist** (sans) + **Geist Mono** (etiquetas/chips), vía `next/font` (paquete `geist` o
`next/font/google`, autoalojado). Titulares extrabold, tracking -0.02em, mayúsculas en hero.
Mono: 11–12px, uppercase, tracking 0.08em, solo para etiquetas, nunca para párrafos.

Iconos: SVG inline (lucide-react o propios). NO Material Symbols por CDN.

## 3. Imágenes

Las imágenes de la maqueta (lh3.googleusercontent.com) NO se usan: hotlink + contienen marcas
reales (Razer, Nike, Honda, Pirelli). Reemplazo: componente `KitPreview` SVG
(camiseta + short) parametrizado por colores, patrón, número y nombre, reutilizado en landing,
plantillas, mis diseños y editor. Es la ilustración única del sitio.

## 4. Mapa de pantallas

| Ruta                                                         | Pantalla                                      | Base de maqueta                        |
| ------------------------------------------------------------ | --------------------------------------------- | -------------------------------------- |
| `/`                                                          | Landing                                       | `createshirt_inicio_landing_inmersiva` |
| `/catalogo`                                                  | Plantillas base (camiseta / short / conjunto) | `createshirt_cat_logo_de_modelos_base` |
| `/editor?model=<slug>`                                       | Editor                                        | `createshirt_editor_3d_pro_studio`     |
| `/mis-disenos`                                               | Mis diseños                                   | `createshirt_mis_dise_os_guardados`    |
| `/iniciar-sesion`, `/registro`, `/recuperar`, `/cuenta`, 404 | reestilizar con tokens                        | sin maqueta                            |

Navbar: wordmark `CreateShirt` (Shirt en primary) | Inicio · Plantillas · Editor · Mis diseños | Iniciar sesión / avatar.
Sin buscador ⌘K, sin "WebGL active", sin "Precios & Producción".
Footer único: wordmark + 1 frase + columnas (Producto: Plantillas, Editor, Mis diseños; Cuenta; Legal). Sin métricas.

### Landing

Hero ("DISEÑA LA EQUIPACIÓN DE TU EQUIPO EN 3D", gradiente violeta→menta en 1 línea) + CTA
"Abrir editor" / "Ver plantillas" + visor con `KitPreview` y tabs Frente/Espalda.
Bento de capacidades: Editor 3D 360°, Dorsales y tipografías, Escudos y sponsors (SVG/PNG),
Guardar y exportar (PNG/PDF). Galería "Ideas para empezar" (4 kits de ejemplo SVG con botón
"Usar como base"). CTA final. Sin cifras inventadas.

### Plantillas (`/catalogo`)

Filtros chip: Todos · Conjunto · Camiseta · Short. Filtros secundarios: cuello (redondo, V, polo),
manga (corta, larga). Tarjeta: preview SVG, chip mono (tipo), nombre, descripción corta, specs mono
(cuello, manga, zonas editables), CTA "Abrir en editor", favorito. Sin precio, sin tela.

### Editor

3 columnas desktop (izq: tabs Color / Dorsal / Escudos y sponsors / Patrón; centro: visor + tabs
Frente/Espalda/Short + zoom; der: resumen de plantilla, capas, Guardar en Mis diseños,
Exportar PNG / PDF). Móvil: visor + BottomSheet existente. Undo/redo en barra superior.
Fuera: cantidades por talla, desglose de precio, "Solicitar fabricación", "Producción express".

### Mis diseños

Header + contador + "Nuevo diseño". Filtros: Todos · Borradores · Finalizados. Buscador.
Tarjeta: preview SVG, estado (chip), nombre, plantilla base, modificado, acciones
(Abrir en editor, Duplicar, Renombrar, Eliminar con confirmación, Exportar). Tarjeta vacía "Crear nuevo".
Fuera: pedidos, tracking, fases de fabricación, cotizar.

## 5. Componentes compartidos nuevos

`KitPreview` (SVG), `Chip` (dot + mono), `MonoLabel`, `Footer`, `SectionHeader`, `ColorSwatch`.
Actualizar `ui/*` existentes a tokens nuevos (no crear duplicados).
