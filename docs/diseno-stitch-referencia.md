# Referencia: diseño exportado desde Stitch (T06/T07)

Estado: **referencia, no aprobada**. Se guarda tal cual lo entregó Stitch para compararlo con
`docs/identidad-visual.md` (T05) y con el plan técnico (T04 GLB, T09 React Three Fiber).
Fecha de captura: 2026-11-28.

## 1. Tokens y sistema de diseño (CSS variables)

```css
:root {
  --primary: #4f46e5; /* Índigo de acción / botones / acento */
  --primary-hover: #4338ca;
  --primary-light: #eef2ff;
  --bg-page: #fafafd; /* Fondo general */
  --surface: #ffffff; /* Tarjetas, modales y lienzos */
  --border: #e5e7eb;
  --text-main: #111827; /* Titulares */
  --text-muted: #6b7280; /* Descripciones y placeholders */
  --font-family: "Plus Jakarta Sans", sans-serif;
}
```

## 2. Componentes clave

### A. Barra superior global (Navbar.html)

```html
<header
  class="sticky top-0 z-50 flex w-full items-center justify-between border-b border-gray-200 bg-white px-6 py-3"
>
  <div class="flex items-center gap-3">
    <div
      class="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 font-bold text-indigo-600"
    >
      <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
        />
      </svg>
    </div>
    <span class="text-xl font-bold tracking-tight text-gray-900">CreateShirt</span>
  </div>

  <nav class="hidden items-center gap-1 rounded-xl bg-gray-100/80 p-1 md:flex">
    <a
      href="/catalogo"
      class="rounded-lg px-4 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >Catálogo</a
    >
    <a
      href="/editor"
      class="rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm"
      >Editor 3D</a
    >
    <a
      href="/mis-disenos"
      class="rounded-lg px-4 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >Mis diseños</a
    >
  </nav>

  <div class="flex items-center gap-3">
    <button
      class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
    >
      Iniciar sesión
    </button>
  </div>
</header>
```

### B. Tarjeta de modelo de camiseta (ShirtCard.html)

```html
<div
  class="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all duration-300 hover:shadow-lg"
>
  <div
    class="relative flex aspect-square items-center justify-center overflow-hidden bg-gray-50 p-6"
  >
    <span
      class="absolute left-3 top-3 rounded-full border border-gray-200 bg-white/90 px-2.5 py-1 text-xs font-semibold text-gray-700 backdrop-blur"
    >
      DryFit Pro
    </span>
    <img
      src="/img/camisetas/dryfit-titular.png"
      alt="Camiseta Titular"
      class="h-full w-full object-contain transition duration-300 group-hover:scale-105"
    />
  </div>

  <div class="flex flex-1 flex-col justify-between p-5">
    <div>
      <h3 class="text-base font-bold text-gray-900">Camiseta Titular Pro Dry-Fit</h3>
      <p class="mt-1 text-xs text-gray-500">
        Corte deportivo sublimado full HD, cuello en V reforzado
      </p>
    </div>

    <div class="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
      <div>
        <span class="block text-xs font-medium text-gray-400">Precio base</span>
        <span class="text-base font-extrabold text-indigo-600">$18.990 CLP</span>
      </div>
      <a
        href="/editor?model=dryfit-titular"
        class="rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-600 transition hover:bg-indigo-600 hover:text-white"
      >
        Personalizar 3D →
      </a>
    </div>
  </div>
</div>
```

### C. Panel de capas y propiedades del editor (EditorPanel.html)

```html
<aside class="flex h-full w-80 flex-col border-l border-gray-200 bg-white">
  <!-- Pestañas de capa activa -->
  <div class="border-b border-gray-200 p-4">
    <h3 class="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500">
      Capas del uniforme
    </h3>
    <div class="space-y-2">
      <div
        class="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5"
      >
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-indigo-600"></span>
          <span class="text-xs font-bold text-gray-900">Dorsal: 10 · VIDAL</span>
        </div>
        <span class="text-xs font-semibold text-indigo-600">Editar</span>
      </div>
      <div
        class="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white p-2.5 hover:bg-gray-50"
      >
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-gray-400"></span>
          <span class="text-xs font-medium text-gray-700">Escudo Club (Pecho)</span>
        </div>
      </div>
      <div
        class="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white p-2.5 hover:bg-gray-50"
      >
        <div class="flex items-center gap-2.5">
          <span class="h-2 w-2 rounded-full bg-gray-400"></span>
          <span class="text-xs font-medium text-gray-700">Sponsor Frontal</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Propiedades de personalización -->
  <div class="flex-1 space-y-4 overflow-y-auto p-4">
    <div>
      <label class="mb-1.5 block text-xs font-bold text-gray-700">Tipografía deportiva</label>
      <select
        class="w-full rounded-xl border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
      >
        <option>Oficial Fútbol 2025</option>
        <option>Bloque Deportivo Pro</option>
        <option>Clásica Calcio 90s</option>
      </select>
    </div>

    <div>
      <label class="mb-1.5 block text-xs font-bold text-gray-700">Número & Nombre</label>
      <div class="grid grid-cols-3 gap-2">
        <input
          type="text"
          value="10"
          maxlength="2"
          class="rounded-xl border-gray-200 bg-gray-50 py-2 text-center text-sm font-bold"
        />
        <input
          type="text"
          value="VIDAL"
          class="col-span-2 rounded-xl border-gray-200 bg-gray-50 px-3 py-2 text-sm font-bold uppercase"
        />
      </div>
    </div>

    <div>
      <label class="mb-1.5 block text-xs font-bold text-gray-700">Color del dorsal</label>
      <div class="flex items-center gap-2">
        <button
          class="h-7 w-7 rounded-full border-2 border-indigo-600 bg-white shadow-sm ring-2 ring-indigo-200"
        ></button>
        <button class="h-7 w-7 rounded-full border border-gray-200 bg-black"></button>
        <button class="h-7 w-7 rounded-full border border-gray-200 bg-yellow-400"></button>
        <button class="h-7 w-7 rounded-full border border-gray-200 bg-red-600"></button>
        <button class="h-7 w-7 rounded-full border border-gray-200 bg-indigo-600"></button>
      </div>
    </div>
  </div>
</aside>
```

## 3. Motor 3D de referencia (Three.js, geometría procedural)

Script entregado por Stitch: torso, mangas y cuello procedurales, dorsal interactivo por arrastre.

```js
import * as THREE from "three";

export function initShirtScene(containerId) {
  const container = document.getElementById(containerId);
  const width = container.clientWidth;
  const height = container.clientHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(0, 0.2, 4.2);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // Iluminación deportiva de estudio
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe0e7ff, 0.45);
  fillLight.position.set(-3, 2, 2);
  scene.add(fillLight);

  const shirtGroup = new THREE.Group();

  // Material de tela deportiva Dry-Fit
  const fabricMat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    shininess: 16,
    specular: 0x222222,
  });

  const accentMat = new THREE.MeshPhongMaterial({
    color: 0x4f46e5,
    shininess: 25,
  });

  // 1. Torso
  const torsoGeo = new THREE.CylinderGeometry(0.82, 0.78, 1.85, 32);
  torsoGeo.scale(1, 1, 0.48);
  const torso = new THREE.Mesh(torsoGeo, fabricMat);
  shirtGroup.add(torso);

  // 2. Mangas deportivas
  const sleeveGeo = new THREE.CylinderGeometry(0.28, 0.24, 0.72, 24);
  const leftSleeve = new THREE.Mesh(sleeveGeo, fabricMat);
  leftSleeve.position.set(-0.92, 0.58, 0);
  leftSleeve.rotation.z = Math.PI / 3.2;
  shirtGroup.add(leftSleeve);

  const rightSleeve = new THREE.Mesh(sleeveGeo, fabricMat);
  rightSleeve.position.set(0.92, 0.58, 0);
  rightSleeve.rotation.z = -Math.PI / 3.2;
  shirtGroup.add(rightSleeve);

  // 3. Cuello atlético en V / Rib
  const collarGeo = new THREE.TorusGeometry(0.32, 0.06, 16, 32);
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1, 1, 0.72);
  const collar = new THREE.Mesh(collarGeo, fabricMat);
  collar.position.set(0, 0.92, 0.02);
  shirtGroup.add(collar);

  // 4. Parche de Escudo / Sponsor Pecho
  const badgeGeo = new THREE.BoxGeometry(0.38, 0.38, 0.02);
  const badge = new THREE.Mesh(badgeGeo, accentMat);
  badge.position.set(0.32, 0.35, 0.4);
  shirtGroup.add(badge);

  scene.add(shirtGroup);

  // Controles de rotación e inercia táctil / mouse
  let isDragging = false;
  let prevX = 0;
  let targetRotY = 0.25;

  container.addEventListener("pointerdown", (e) => {
    isDragging = true;
    prevX = e.clientX;
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    prevX = e.clientX;
    targetRotY += dx * 0.01;
  });

  function animate() {
    requestAnimationFrame(animate);
    if (!isDragging) targetRotY += 0.003; // Rotación automática suave
    shirtGroup.rotation.y += (targetRotY - shirtGroup.rotation.y) * 0.08;
    renderer.render(scene, camera);
  }
  animate();

  return { shirtGroup, fabricMat, accentMat };
}
```

## 4. Decisiones del usuario sobre el diseño de Stitch

| Tema                     | Stitch                               | Decisión                                                                   | Pendiente                                               |
| ------------------------ | ------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------- |
| Nombre del producto      | "CreateShirt"                        | **CreateShirt** reemplaza a ShirtStudio (T05 a rehacer: .cl, INAPI, redes) | Verificación en curso y registro de dominio manual      |
| Tipografía               | Plus Jakarta Sans                    | **Inter** (T05, OFL verificada)                                            | Ninguno                                                 |
| Color de texto principal | #111827                              | Ambos cumplen AA; unificar en un token al implementar T08                  | Elegir un valor en T08                                  |
| Modelo 3D                | Geometría procedural                 | **GLB real** de camiseta cuello redondo (T04)                              | La procedural queda solo como placeholder si hace falta |
| Motor 3D                 | Three.js vanilla                     | Sigue el plan de T09: React Three Fiber + Drei + useGLTF                   | Confirmar al hacer T09                                  |
| Cuello                   | En V ("DryFit Pro")                  | **Cuello redondo** (T04)                                                   | Cambiar el texto del producto de ejemplo                |
| Contenido de ejemplo     | Dorsal "10 · VIDAL", escudo, sponsor | Solo ejemplo visual                                                        | Ninguno                                                 |

Notas:

- Las clases de Tailwind usadas (`bg-indigo-600`, `text-gray-900`, etc.) son las de Tailwind por defecto; no siguen los tokens de T05 hasta que se mapeen en T08.
- El botón "Iniciar sesión" y la navegación (Catálogo, Editor 3D, Mis diseños) cubren los mapas de pantalla de T06.
- Esta referencia no reemplaza los wireframes de T06: solo muestra la dirección visual propuesta.
