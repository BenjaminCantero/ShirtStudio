import type { Patron as KitPatron } from "./zonas";

export function drawPattern(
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
export function drawEsportsTorso(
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
export function drawEsportsSleeve(ctx: CanvasRenderingContext2D, colorVivos: string) {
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
