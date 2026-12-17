import { legible, type KitCuello, type KitPatron } from "../KitPreview";

export interface KitTextureOptions {
  colorCuerpo: string;
  colorMangas: string;
  colorVivos: string;
  colorShort: string;
  patron: KitPatron;
  cuello: KitCuello;
  numero: string | number;
  nombre: string;
  soloShort?: boolean;
  escudoImg?: HTMLImageElement | null;
  sponsorImg?: HTMLImageElement | null;
  mangaImg?: HTMLImageElement | null;
}

function drawMicroMesh(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let py = y; py < y + h; py += 6) {
    for (let px = x; px < x + w; px += 6) {
      ctx.fillRect(px, py, 2, 2);
      ctx.fillRect(px + 3, py + 3, 2, 2);
    }
  }
  ctx.restore();
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  patron: KitPatron,
  colorMangas: string,
  colorVivos: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (patron === "franjas") {
    ctx.fillStyle = colorMangas;
    const stripeW = w / 11;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x + i * stripeW * 2 + stripeW * 0.2, y, stripeW, h);
    }
  } else if (patron === "bandas") {
    ctx.fillStyle = colorMangas;
    ctx.fillRect(x, y + h * 0.36, w, h * 0.14);
    ctx.fillStyle = colorVivos;
    ctx.fillRect(x, y + h * 0.34, w, h * 0.015);
    ctx.fillRect(x, y + h * 0.51, w, h * 0.024);
  } else if (patron === "hex") {
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1.6;
    const r = 22;
    const dx = r * 1.732;
    const dy = r * 1.5;
    for (let row = -1; row < h / dy + 2; row++) {
      for (let col = -1; col < w / dx + 2; col++) {
        const cx = x + col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
        const cy = y + row * dy;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k - Math.PI / 6;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/**
 * Patrón esports: paneles laterales en color de mangas + líneas angulares neón en color de vivos.
 * Coordenadas para una cara del torso de 512x512 (x0 = 0 frente, 512 espalda).
 */
function drawEsportsTorso(
  ctx: CanvasRenderingContext2D,
  x0: number,
  isBack: boolean,
  colorMangas: string,
  colorVivos: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, 0, 512, 512);
  ctx.clip();
  ctx.translate(x0, 0);

  // Paneles laterales (el borde de la cara es la costura lateral)
  ctx.fillStyle = colorMangas;
  for (const m of [1, -1]) {
    ctx.save();
    if (m === -1) {
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
    }
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.lineTo(62, 128);
    ctx.lineTo(84, 300);
    ctx.lineTo(56, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Líneas neón
  ctx.strokeStyle = colorVivos;
  ctx.fillStyle = colorVivos;
  ctx.lineJoin = "miter";
  ctx.lineCap = "square";
  ctx.shadowColor = colorVivos;
  ctx.shadowBlur = 14;

  const neon = (pts: [number, number][], width: number) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };

  for (const m of [1, -1]) {
    ctx.save();
    if (m === -1) {
      ctx.translate(512, 0);
      ctx.scale(-1, 1);
    }
    // Contorno del panel lateral, doble trazo
    neon(
      [
        [10, 92],
        [76, 124],
        [100, 300],
        [74, 476],
      ],
      6,
    );
    neon(
      [
        [0, 112],
        [58, 142],
        [78, 300],
        [54, 476],
      ],
      2.5,
    );
    // Hombro / pecho: líneas que bajan del cuello hacia la sisa
    if (!isBack) {
      neon(
        [
          [190, 40],
          [140, 104],
          [54, 104],
        ],
        5,
      );
      neon(
        [
          [210, 56],
          [160, 122],
          [106, 122],
        ],
        2.5,
      );
    } else {
      neon(
        [
          [200, 34],
          [156, 64],
          [60, 64],
        ],
        4,
      );
    }
    // Nodos tipo circuito
    ctx.beginPath();
    ctx.arc(54, isBack ? 64 : 104, 6, 0, Math.PI * 2);
    ctx.arc(106, 122, isBack ? 0 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Chevron inferior sobre el dobladillo
  neon(
    [
      [0, 440],
      [110, 418],
      [256, 448],
      [402, 418],
      [512, 440],
    ],
    5,
  );
  neon(
    [
      [40, 458],
      [130, 440],
      [256, 466],
      [382, 440],
      [472, 458],
    ],
    2,
  );

  ctx.restore();
}

/** Mangas esports: franjas neón a lo largo del borde superior de la manga (u≈0 y u≈1). */
function drawEsportsSleeve(ctx: CanvasRenderingContext2D, colorVivos: string) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 512, 512, 512);
  ctx.clip();
  ctx.strokeStyle = colorVivos;
  ctx.shadowColor = colorVivos;
  ctx.shadowBlur = 12;
  ctx.lineJoin = "miter";
  for (const [pts, w] of [
    [
      [
        [60, 512],
        [60, 700],
        [110, 790],
        [110, 934],
      ],
      5,
    ],
    [
      [
        [452, 512],
        [452, 700],
        [402, 790],
        [402, 934],
      ],
      5,
    ],
    [
      [
        [84, 512],
        [84, 690],
        [134, 780],
        [134, 934],
      ],
      2,
    ],
    [
      [
        [428, 512],
        [428, 690],
        [378, 780],
        [378, 934],
      ],
      2,
    ],
  ] as [[number, number][], number][]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }
  ctx.restore();
}

function drawShield(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  colorVivos: string,
  tinta: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.lineTo(22, -26);
  ctx.lineTo(22, 2);
  ctx.quadraticCurveTo(22, 20, 0, 29);
  ctx.quadraticCurveTo(-22, 20, -22, 2);
  ctx.closePath();
  ctx.fillStyle = colorVivos;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = tinta;
  ctx.stroke();

  // Escudo interior + estrella
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.lineTo(14, -18);
  ctx.lineTo(14, 1);
  ctx.quadraticCurveTo(14, 13, 0, 20);
  ctx.quadraticCurveTo(-14, 13, -14, 1);
  ctx.closePath();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.stroke();

  ctx.fillStyle = tinta;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 9 : 4;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad - 2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderKitTexture(canvas: HTMLCanvasElement, opts: KitTextureOptions) {
  const size = 1024;
  if (canvas.width !== size) canvas.width = size;
  if (canvas.height !== size) canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const {
    colorCuerpo,
    colorMangas,
    colorVivos,
    colorShort,
    patron,
    cuello,
    numero,
    nombre,
    soloShort,
    escudoImg,
    sponsorImg,
    mangaImg,
  } = opts;

  const tinta = legible(colorCuerpo);
  const tintaShort = legible(colorShort);
  const num = String(numero).slice(0, 2);
  const nom = nombre.toUpperCase().slice(0, 12);

  // Fondo base
  ctx.fillStyle = colorCuerpo;
  ctx.fillRect(0, 0, size, size);

  // 1. FRENTE TORSO [0..512, 0..512]
  ctx.fillStyle = colorCuerpo;
  ctx.fillRect(0, 0, 512, 512);
  drawPattern(ctx, 0, 0, 512, 512, patron, colorMangas, colorVivos);
  if (patron === "esports") drawEsportsTorso(ctx, 0, false, colorMangas, colorVivos);
  drawMicroMesh(ctx, 0, 0, 512, 512);

  // Dobladillo inferior frontal
  ctx.fillStyle = colorVivos;
  ctx.fillRect(0, 476, 512, 36);
  // Costuras laterales sutiles
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  // Tapeta polo si corresponde
  if (cuello === "polo") {
    ctx.fillStyle = colorCuerpo;
    ctx.strokeStyle = colorVivos;
    ctx.lineWidth = 4;
    ctx.fillRect(240, 28, 32, 92);
    ctx.strokeRect(240, 28, 32, 92);
    ctx.fillStyle = colorVivos;
    ctx.beginPath();
    ctx.arc(256, 62, 4.5, 0, Math.PI * 2);
    ctx.arc(256, 94, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Escudo (pecho izquierdo del jugador = lado derecho en la textura frontal? No:
  // En addTorso: tX=0 es theta=PI (x=-rx, lado izquierdo de pantalla = pecho derecho del jugador),
  // tX=1 es theta=0 (x=+rx, lado derecho de pantalla = pecho izquierdo del jugador).
  // Espera: en pantalla cuando ves al frente, el corazón/escudo va a la derecha del centro (x > 0) o izquierda?
  // En KitPreview.tsx el escudo estaba en x=141..169 (izquierda de pantalla) y número en x=244 (derecha de pantalla).
  // Mantengamos esa misma convención visual: escudo en tX ~ 0.34 (x ~ 174), número en tX ~ 0.66 (x ~ 338).
  if (escudoImg) {
    ctx.drawImage(escudoImg, 142, 118, 64, 64);
  } else {
    drawShield(ctx, 174, 150, colorVivos, tinta);
  }

  if (num) {
    ctx.fillStyle = tinta;
    ctx.font = "900 40px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(num, 338, 152);
  }

  if (sponsorImg) {
    const sw = 156;
    const sh = Math.min(80, (sponsorImg.height / Math.max(1, sponsorImg.width)) * sw);
    ctx.drawImage(sponsorImg, 256 - sw / 2, 232, sw, sh);
  }

  // 2. ESPALDA TORSO [512..1024, 0..512]
  ctx.fillStyle = colorCuerpo;
  ctx.fillRect(512, 0, 512, 512);
  drawPattern(ctx, 512, 0, 512, 512, patron, colorMangas, colorVivos);
  if (patron === "esports") drawEsportsTorso(ctx, 512, true, colorMangas, colorVivos);
  drawMicroMesh(ctx, 512, 0, 512, 512);

  // Dobladillo inferior espalda
  ctx.fillStyle = colorVivos;
  ctx.fillRect(512, 476, 512, 36);
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(512, 0, 14, 512);
  ctx.fillRect(1010, 0, 14, 512);

  if (nom) {
    ctx.fillStyle = tinta;
    ctx.font = "800 32px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(nom, 768, 116);
  }
  if (num) {
    ctx.fillStyle = tinta;
    ctx.font = "900 176px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = colorVivos;
    ctx.strokeText(num, 768, 272);
    ctx.fillText(num, 768, 272);
  }

  // 3. MANGAS [0..512, 512..1024]
  ctx.fillStyle = colorMangas;
  ctx.fillRect(0, 512, 512, 512);
  if (patron === "esports") drawEsportsSleeve(ctx, colorVivos);
  drawMicroMesh(ctx, 0, 512, 512, 512);
  // Puño en la parte inferior de la manga (v ~ 0.90..1.00 => y ~ 930..1024)
  ctx.fillStyle = colorVivos;
  ctx.fillRect(0, 956, 512, 68);
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.fillRect(0, 956, 512, 4);
  if (mangaImg) {
    ctx.drawImage(mangaImg, 216, 700, 80, 80);
  }

  // 4. SHORT [512..1024, 512..860]
  ctx.fillStyle = colorShort;
  ctx.fillRect(512, 512, 512, 348);
  drawMicroMesh(ctx, 512, 512, 512, 348);
  // Cinturilla elástica arriba (v: 0.52..0.58 => y: 512..588)
  ctx.fillStyle = colorVivos;
  ctx.fillRect(512, 512, 512, 74);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(512, 536, 512, 4);
  ctx.fillRect(512, 560, 512, 4);
  // Vivos laterales en las piernas
  ctx.fillStyle = colorVivos;
  ctx.fillRect(512, 586, 36, 274);
  ctx.fillRect(750, 586, 36, 274);

  if (soloShort && num) {
    ctx.fillStyle = tintaShort;
    ctx.font = "800 54px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(num, 680, 760);
  }

  // 5. CUELLO Y CAVIDAD INTERIOR [512..1024, 860..1024]
  ctx.fillStyle = colorVivos;
  ctx.fillRect(512, 860, 228, 164);
  ctx.fillStyle = "#09090b";
  ctx.fillRect(740, 860, 284, 164);
}
