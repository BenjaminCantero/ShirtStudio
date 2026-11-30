# Referencia: diseño exportado desde Stitch (T06/T07)

Estado: **referencia, no aprobada**. Se guarda tal cual lo entregó Stitch para compararlo con
`docs/identidad-visual.md` (T05) y con el plan técnico (T04 GLB, T09 React Three Fiber).
Fecha de captura: 2026-11-28.

## 1. Tokens y sistema de diseño (CSS variables)

```css
:root {
  --primary: #4F46E5;        /* Índigo de acción / botones / acento */
  --primary-hover: #4338CA;
  --primary-light: #EEF2FF;
  --bg-page: #FAFAFD;        /* Fondo general */
  --surface: #FFFFFF;        /* Tarjetas, modales y lienzos */
  --border: #E5E7EB;
  --text-main: #111827;      /* Titulares */
  --text-muted: #6B7280;     /* Descripciones y placeholders */
  --font-family: 'Plus Jakarta Sans', sans-serif;
}
```

## 2. Componentes clave

### A. Barra superior global (Navbar.html)

```html
<header class="w-full bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
  <div class="flex items-center gap-3">
    <div class="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    </div>
    <span class="text-xl font-bold tracking-tight text-gray-900">CreateShirt</span>
  </div>

  <nav class="hidden md:flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl">
    <a href="/catalogo" class="px-4 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-lg">Catálogo</a>
    <a href="/editor" class="px-4 py-1.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg shadow-sm">Editor 3D</a>
    <a href="/mis-disenos" class="px-4 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-lg">Mis diseños</a>
  </nav>

  <div class="flex items-center gap-3">
    <button class="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-sm">
      Iniciar sesión
    </button>
  </div>
</header>
```

### B. Tarjeta de modelo de camiseta (ShirtCard.html)

```html
<div class="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col">
  <div class="relative bg-gray-50 aspect-square flex items-center justify-center p-6 overflow-hidden">
    <span class="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold bg-white/90 backdrop-blur rounded-full text-gray-700 border border-gray-200">
      DryFit Pro
    </span>
    <img src="/img/camisetas/dryfit-titular.png" alt="Camiseta Titular" class="w-full h-full object-contain group-hover:scale-105 transition duration-300">
  </div>

  <div class="p-5 flex-1 flex flex-col justify-between">
    <div>
      <h3 class="font-bold text-gray-900 text-base">Camiseta Titular Pro Dry-Fit</h3>
      <p class="text-xs text-gray-500 mt-1">Corte deportivo sublimado full HD, cuello en V reforzado</p>
    </div>

    <div class="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
      <div>
        <span class="text-xs text-gray-400 block font-medium">Precio base</span>
        <span class="text-base font-extrabold text-indigo-600">$18.990 CLP</span>
      </div>
      <a href="/editor?model=dryfit-titular" class="px-3.5 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white rounded-xl transition">
        Personalizar 3D →
      </a>
    </div>
  </div>
</div>
```

### C. Panel de capas y propiedades del editor (EditorPanel.html)

```html
<aside class="w-80 bg-white border-l border-gray-200 flex flex-col h-full">
  <!-- Pestañas de capa activa -->
  <div class="p-4 border-b border-gray-200">
    <h3 class="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Capas del uniforme</h3>
    <div class="space-y-2">
      <div class="flex items-center justify-between p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 rounded-full bg-indigo-600"></span>
          <span class="text-xs font-bold text-gray-900">Dorsal: 10 · VIDAL</span>
        </div>
        <span class="text-xs text-indigo-600 font-semibold">Editar</span>
      </div>
      <div class="flex items-center justify-between p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 rounded-full bg-gray-400"></span>
          <span class="text-xs font-medium text-gray-700">Escudo Club (Pecho)</span>
        </div>
      </div>
      <div class="flex items-center justify-between p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 rounded-full bg-gray-400"></span>
          <span class="text-xs font-medium text-gray-700">Sponsor Frontal</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Propiedades de personalización -->
  <div class="p-4 space-y-4 flex-1 overflow-y-auto">
    <div>
      <label class="block text-xs font-bold text-gray-700 mb-1.5">Tipografía deportiva</label>
      <select class="w-full text-xs font-semibold border-gray-200 rounded-xl py-2 px-3 bg-gray-50 focus:ring-2 focus:ring-indigo-500">
        <option>Oficial Fútbol 2025</option>
        <option>Bloque Deportivo Pro</option>
        <option>Clásica Calcio 90s</option>
      </select>
    </div>

    <div>
      <label class="block text-xs font-bold text-gray-700 mb-1.5">Número & Nombre</label>
      <div class="grid grid-cols-3 gap-2">
        <input type="text" value="10" maxlength="2" class="text-center font-bold text-sm border-gray-200 rounded-xl py-2 bg-gray-50" />
        <input type="text" value="VIDAL" class="col-span-2 uppercase font-bold text-sm border-gray-200 rounded-xl py-2 px-3 bg-gray-50" />
      </div>
    </div>

    <div>
      <label class="block text-xs font-bold text-gray-700 mb-1.5">Color del dorsal</label>
      <div class="flex items-center gap-2">
        <button class="w-7 h-7 rounded-full bg-white border-2 border-indigo-600 shadow-sm ring-2 ring-indigo-200"></button>
        <button class="w-7 h-7 rounded-full bg-black border border-gray-200"></button>
        <button class="w-7 h-7 rounded-full bg-yellow-400 border border-gray-200"></button>
        <button class="w-7 h-7 rounded-full bg-red-600 border border-gray-200"></button>
        <button class="w-7 h-7 rounded-full bg-indigo-600 border border-gray-200"></button>
      </div>
    </div>
  </div>
</aside>
```

## 3. Motor 3D de referencia (Three.js, geometría procedural)

Script entregado por Stitch: torso, mangas y cuello procedurales, dorsal interactivo por arrastre.

```js
import * as THREE from 'three';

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
    specular: 0x222222
  });

  const accentMat = new THREE.MeshPhongMaterial({
    color: 0x4f46e5,
    shininess: 25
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
  badge.position.set(0.32, 0.35, 0.40);
  shirtGroup.add(badge);

  scene.add(shirtGroup);

  // Controles de rotación e inercia táctil / mouse
  let isDragging = false;
  let prevX = 0;
  let targetRotY = 0.25;

  container.addEventListener('pointerdown', (e) => {
    isDragging = true;
    prevX = e.clientX;
  });
  window.addEventListener('pointerup', () => { isDragging = false; });
  window.addEventListener('pointermove', (e) => {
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

| Tema | Stitch | Decisión | Pendiente |
|---|---|---|---|
| Nombre del producto | "CreateShirt" | **CreateShirt** reemplaza a ShirtStudio (T05 a rehacer: .cl, INAPI, redes) | Verificación en curso y registro de dominio manual |
| Tipografía | Plus Jakarta Sans | **Inter** (T05, OFL verificada) | Ninguno |
| Color de texto principal | #111827 | Ambos cumplen AA; unificar en un token al implementar T08 | Elegir un valor en T08 |
| Modelo 3D | Geometría procedural | **GLB real** de camiseta cuello redondo (T04) | La procedural queda solo como placeholder si hace falta |
| Motor 3D | Three.js vanilla | Sigue el plan de T09: React Three Fiber + Drei + useGLTF | Confirmar al hacer T09 |
| Cuello | En V ("DryFit Pro") | **Cuello redondo** (T04) | Cambiar el texto del producto de ejemplo |
| Contenido de ejemplo | Dorsal "10 · VIDAL", escudo, sponsor | Solo ejemplo visual | Ninguno |

Notas:
- Las clases de Tailwind usadas (`bg-indigo-600`, `text-gray-900`, etc.) son las de Tailwind por defecto; no siguen los tokens de T05 hasta que se mapeen en T08.
- El botón "Iniciar sesión" y la navegación (Catálogo, Editor 3D, Mis diseños) cubren los mapas de pantalla de T06.
- Esta referencia no reemplaza los wireframes de T06: solo muestra la dirección visual propuesta.
