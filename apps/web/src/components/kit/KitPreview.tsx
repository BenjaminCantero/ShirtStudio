import { useId } from "react";

export type KitPatron = "solido" | "franjas" | "bandas" | "hex" | "esports";
export type KitVista = "frente" | "espalda";
export type KitManga = "corta" | "larga";
export type KitCuello = "redondo" | "v" | "polo";

export interface KitPreviewProps {
  /** Color del cuerpo de la camiseta. */
  colorCuerpo?: string;
  /** Color de las mangas (y del dibujo de franjas/bandas). */
  colorMangas?: string;
  /** Color de cuello, puños, vivos y cinturilla. */
  colorVivos?: string;
  /** Color del short. */
  colorShort?: string;
  patron?: KitPatron;
  numero?: string | number;
  nombre?: string;
  vista?: KitVista;
  mostrarShort?: boolean;
  /** Manga de la camiseta. Por defecto "corta". */
  manga?: KitManga;
  /** Cuello de la camiseta (vista frontal). Por defecto "redondo". */
  cuello?: KitCuello;
  /** Dibuja solo el short (ignora camiseta y `mostrarShort`); `numero` va en la pierna. */
  soloShort?: boolean;
  className?: string;
  /** Etiqueta accesible; por defecto describe el kit. */
  title?: string;
}

/** Negro/blanco legible sobre un color de fondo (luminancia relativa WCAG). */
export function legible(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#fafafa";
  const hexa = m[1] ?? "000000";
  const [r = 0, g = 0, b = 0] = [0, 2, 4]
    .map((i) => parseInt(hexa.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#09090b" : "#fafafa";
}

const CONTORNO = {
  stroke: "rgba(250,250,250,0.16)",
  strokeWidth: 1.25,
  strokeLinejoin: "round" as const,
};
const COSTURA = {
  stroke: "rgba(255,255,255,0.16)",
  strokeWidth: 0.9,
  strokeDasharray: "3 2.5",
  strokeLinecap: "round" as const,
};

// Silueta atlética con caída de hombro, cintura entallada y bajo curvo.
const BODY =
  "M158 34 C178 44 222 44 242 34 L278 46 C284 78 286 106 286 122 C280 178 280 245 286 326 C244 338 156 338 114 326 C120 245 120 178 114 122 C114 106 116 78 122 46 Z";
const SLEEVE =
  "M122 46 L52 76 C40 92 34 108 30 122 L82 150 C96 138 106 128 114 122 C115 98 117 72 122 46 Z";
const CUFF = "M30 122 L82 150 L77 161 L24 133 Z";
const SLEEVE_LARGA =
  "M122 46 L54 74 C44 135 38 220 34 292 L92 304 C98 232 104 170 114 122 C115 98 117 72 122 46 Z";
const CUFF_LARGA = "M34 292 L92 304 L90 318 L31 306 Z";

const SHORT_BODY =
  "M130 356 H270 L290 480 C266 487 236 488 214 486 L200 426 L186 486 C164 488 134 487 110 480 Z";

export function KitPreview({
  colorCuerpo = "#a78bfa",
  colorMangas = "#a78bfa",
  colorVivos = "#34d399",
  colorShort = "#09090b",
  patron = "solido",
  numero = "10",
  nombre = "",
  vista = "frente",
  mostrarShort = true,
  manga = "corta",
  cuello = "redondo",
  soloShort = false,
  className,
  title,
}: KitPreviewProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n: string) => `ks-${uid}-${n}`;
  const tinta = legible(colorCuerpo);
  const frente = vista === "frente";
  const num = String(numero).slice(0, 2);
  const nom = nombre.toUpperCase().slice(0, 12);
  const conShort = soloShort || mostrarShort;
  const alto = mostrarShort ? 494 : 344;
  const viewBox = soloShort ? "50 302 300 240" : `0 10 400 ${alto}`;
  const sleeve = manga === "larga" ? SLEEVE_LARGA : SLEEVE;
  const cuff = manga === "larga" ? CUFF_LARGA : CUFF;
  const tintaShort = legible(colorShort);

  return (
    <svg
      viewBox={viewBox}
      className={`kit-svg ${className ?? ""}`}
      role="img"
      aria-label={
        title ??
        (soloShort
          ? "Short de fútbol"
          : `Vista ${frente ? "frontal" : "trasera"} de camiseta${mostrarShort ? " y short" : ""} de fútbol`)
      }
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={id("body")}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={id("short")}>
          <path d={SHORT_BODY} />
        </clipPath>
        <linearGradient id={id("light")} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.65" stopColor="#000" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </linearGradient>
        <radialGradient id={id("chest")} cx="0.44" cy="0.28" r="0.52">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="0.65" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("fold")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.1" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0" />
          <stop offset="0.82" stopColor="#000" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={id("side")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.36" />
          <stop offset="0.16" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.84" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.36" />
        </linearGradient>
        <pattern id={id("mesh")} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.6" fill="#fff" fillOpacity="0.045" />
          <circle cx="4.5" cy="4.5" r="0.6" fill="#000" fillOpacity="0.05" />
        </pattern>
        <pattern id={id("hex")} width="24" height="42" patternUnits="userSpaceOnUse">
          <path
            d="M12 0 L24 7 L24 21 L12 28 L0 21 L0 7 Z M12 28 L24 35 L24 49 L12 56 L0 49 L0 35 Z"
            stroke="#fff"
            strokeOpacity="0.18"
            strokeWidth="1.1"
          />
          <path d="M12 4 L20 9 L20 19 L12 24 L4 19 L4 9 Z" fill="#fff" fillOpacity="0.04" />
        </pattern>
        <filter id={id("shadow")} x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#000" floodOpacity="0.58" />
        </filter>
      </defs>

      <g filter={`url(#${id("shadow")})`}>
        {!soloShort && (
          <>
            {/* Mangas */}
            {[false, true].map((espejo) => (
              <g
                key={String(espejo)}
                transform={espejo ? "translate(400 0) scale(-1 1)" : undefined}
              >
                <path d={sleeve} fill={colorMangas} {...CONTORNO} />
                <path d={sleeve} fill={`url(#${id("mesh")})`} />
                <path d={sleeve} fill={`url(#${id("light")})`} />
                <path d={cuff} fill={colorVivos} />
                <path d={cuff} fill={`url(#${id("fold")})`} />
              </g>
            ))}

            {/* Cuerpo */}
            <path d={BODY} fill={colorCuerpo} {...CONTORNO} />
            <g clipPath={`url(#${id("body")})`}>
              {patron === "franjas" &&
                Array.from({ length: 6 }, (_, i) => (
                  <rect
                    key={i}
                    x={116 + i * 30}
                    y="28"
                    width="15"
                    height="320"
                    fill={colorMangas}
                  />
                ))}
              {patron === "bandas" && (
                <>
                  <rect x="100" y="148" width="200" height="38" fill={colorMangas} />
                  <rect x="100" y="143" width="200" height="4" fill={colorVivos} opacity="0.85" />
                  <rect x="100" y="190" width="200" height="7" fill={colorVivos} />
                </>
              )}
              {patron === "hex" && (
                <rect x="100" y="28" width="200" height="320" fill={`url(#${id("hex")})`} />
              )}
              {patron === "esports" && (
                <>
                  <path d="M100 96 L128 110 L138 226 L124 340 L100 340 Z" fill={colorMangas} />
                  <path d="M300 96 L272 110 L262 226 L276 340 L300 340 Z" fill={colorMangas} />
                  <g fill="none" stroke={colorVivos} strokeWidth="2.2" strokeLinejoin="round">
                    <path d="M108 92 L134 106 L144 226 L131 330" />
                    <path d="M292 92 L266 106 L256 226 L269 330" />
                    <path d="M176 40 L152 66 L120 66" />
                    <path d="M224 40 L248 66 L280 66" />
                    <path d="M100 300 L150 286 L200 302 L250 286 L300 300" />
                  </g>
                  <g fill={colorVivos}>
                    <circle cx="120" cy="66" r="2.6" />
                    <circle cx="280" cy="66" r="2.6" />
                  </g>
                </>
              )}

              {/* Micro-tejido + iluminación volumétrica */}
              <rect x="100" y="28" width="200" height="320" fill={`url(#${id("mesh")})`} />
              <rect x="100" y="28" width="200" height="320" fill={`url(#${id("fold")})`} />
              <rect x="100" y="28" width="200" height="320" fill={`url(#${id("light")})`} />
              <rect x="100" y="28" width="200" height="320" fill={`url(#${id("side")})`} />
              <rect x="100" y="28" width="200" height="320" fill={`url(#${id("chest")})`} />

              {/* Costuras de sisas y paneles laterales */}
              <path d="M124 46 C120 74 118 98 117 122" {...COSTURA} />
              <path d="M276 46 C280 74 282 98 283 122" {...COSTURA} />
              <path
                d="M123 134 C126 205 126 266 123 320"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
              />
              <path
                d="M277 134 C274 205 274 266 277 320"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
              />

              {/* Dobladillo inferior */}
              <path
                d="M110 318 Q200 328 290 318 L290 340 L110 340 Z"
                fill={colorVivos}
                opacity="0.92"
              />
              <path d="M114 316 Q200 326 286 316" {...COSTURA} />
            </g>

            {/* Cuello */}
            {frente && cuello === "v" && (
              <>
                <path d="M164 34 L200 92 L236 34 Z" fill="#09090b" fillOpacity="0.65" />
                <path d="M154 32 L200 102 L246 32 L234 30 L200 83 L166 30 Z" fill={colorVivos} />
                <path d="M154 32 L200 102 L246 32" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              </>
            )}
            {frente && cuello === "polo" && (
              <>
                <path d="M164 36 C182 62 218 62 236 36 Z" fill="#09090b" fillOpacity="0.65" />
                <path d="M157 30 L198 44 L193 76 L149 52 Z" fill={colorVivos} />
                <path d="M243 30 L202 44 L207 76 L251 52 Z" fill={colorVivos} />
                <path
                  d="M157 30 L198 44 L193 76 L149 52 Z M243 30 L202 44 L207 76 L251 52 Z"
                  fill={`url(#${id("fold")})`}
                />
                <rect
                  x="194.5"
                  y="44"
                  width="11"
                  height="60"
                  rx="2"
                  fill={colorCuerpo}
                  stroke={colorVivos}
                  strokeWidth="2"
                />
                <circle cx="200" cy="64" r="2.2" fill={colorVivos} />
                <circle cx="200" cy="83" r="2.2" fill={colorVivos} />
              </>
            )}
            {frente && cuello === "redondo" && (
              <>
                <path d="M164 35 C180 74 220 74 236 35 Z" fill="#09090b" fillOpacity="0.65" />
                <path
                  d="M157 34 C175 82 225 82 243 34 L234 31 C219 66 181 66 166 31 Z"
                  fill={colorVivos}
                />
                <path
                  d="M157 34 C175 82 225 82 243 34"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1"
                />
              </>
            )}
            {!frente && (
              <>
                <path d="M164 35 C182 54 218 54 236 35 Z" fill="#09090b" fillOpacity="0.58" />
                <path
                  d="M159 34 C179 62 221 62 241 34 L234 31 C218 50 182 50 166 31 Z"
                  fill={colorVivos}
                />
              </>
            )}

            {/* Gráficos */}
            <g
              fill={tinta}
              textAnchor="middle"
              style={{ fontFamily: "var(--font-sans), system-ui, sans-serif" }}
            >
              {frente ? (
                <>
                  {/* Escudo con detalle interior */}
                  <g>
                    <path
                      d="M141 102 h28 v18 c0 11 -8 18 -14 22 c-6 -4 -14 -11 -14 -22 z"
                      fill={colorVivos}
                      stroke={tinta}
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M146 107 h18 v12 c0 7 -5 12 -9 15 c-4 -3 -9 -8 -9 -15 z"
                      fill="none"
                      stroke={tinta}
                      strokeOpacity="0.35"
                      strokeWidth="1"
                    />
                    <path
                      d="M155 111 L157.4 116.5 L163 117 L158.6 120.7 L160 126 L155 123 L150 126 L151.4 120.7 L147 117 L152.6 116.5 Z"
                      fill={tinta}
                      fillOpacity="0.75"
                    />
                  </g>
                  {num && (
                    <text x="244" y="125" fontSize="22" fontWeight="800" letterSpacing="1">
                      {num}
                    </text>
                  )}
                </>
              ) : (
                <>
                  {nom && (
                    <text x="200" y="110" fontSize="18" fontWeight="800" letterSpacing="4">
                      {nom}
                    </text>
                  )}
                  {num && (
                    <text
                      x="200"
                      y="230"
                      fontSize="114"
                      fontWeight="900"
                      letterSpacing="-3"
                      stroke={colorVivos}
                      strokeOpacity="0.35"
                      strokeWidth="2"
                      paintOrder="stroke"
                    >
                      {num}
                    </text>
                  )}
                </>
              )}
            </g>
          </>
        )}

        {/* Short */}
        {conShort && (
          <g>
            <path d={SHORT_BODY} fill={colorShort} {...CONTORNO} />
            <g clipPath={`url(#${id("short")})`}>
              <rect x="105" y="352" width="190" height="145" fill={`url(#${id("mesh")})`} />
              <rect x="105" y="352" width="190" height="145" fill={`url(#${id("fold")})`} />
              <rect x="105" y="352" width="190" height="145" fill={`url(#${id("side")})`} />
              <path
                d="M200 426 L186 486 L110 480 L130 356 L136 356 L122 480 L184 484 Z"
                fill="#000"
                fillOpacity="0.22"
              />
              {/* Cinturilla elástica */}
              <path d="M126 354 H274 V375 H126 Z" fill={colorVivos} />
              <path d="M126 362 H274 M126 368 H274" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
              {/* Vivos laterales */}
              <path d="M130 375 L110 480 L121 482 L139 375 Z" fill={colorVivos} opacity="0.92" />
              <path d="M270 375 L290 480 L279 482 L261 375 Z" fill={colorVivos} opacity="0.92" />
            </g>
            {frente && (
              <path
                d="M192 375 q-4 14 -2 22 M208 375 q4 14 2 22"
                stroke={colorVivos}
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
            {soloShort && num && (
              <text
                x="248"
                y="458"
                fontSize="26"
                fontWeight="800"
                letterSpacing="1"
                textAnchor="middle"
                fill={tintaShort}
                style={{ fontFamily: "var(--font-sans), system-ui, sans-serif" }}
              >
                {num}
              </text>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
