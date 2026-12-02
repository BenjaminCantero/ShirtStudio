import { useId } from "react";

export type KitPatron = "solido" | "franjas" | "bandas" | "hex";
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
function legible(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#fafafa";
  const hexa = m[1] ?? "000000";
  const [r = 0, g = 0, b = 0] = [0, 2, 4]
    .map((i) => parseInt(hexa.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#09090b" : "#fafafa";
}

const CONTORNO = { stroke: "rgba(250,250,250,0.14)", strokeWidth: 1.25, strokeLinejoin: "round" as const };

const BODY =
  "M125 38 C160 50 240 50 275 38 L288 120 L286 330 C240 340 160 340 114 330 L112 120 Z";
const SLEEVE = "M125 38 L48 78 L30 118 L82 146 L112 118 Z";
const CUFF = "M30 118 L82 146 L77 157 L23 129 Z";
const SLEEVE_LARGA = "M125 38 L52 72 L34 290 L92 302 L108 140 L112 118 Z";
const CUFF_LARGA = "M34 290 L92 302 L90 316 L31 304 Z";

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
  const alto = mostrarShort ? 490 : 340;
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
        <linearGradient id={id("light")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={id("fold")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.12" />
          <stop offset="0.25" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={id("side")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.3" />
          <stop offset="0.18" stopColor="#000" stopOpacity="0" />
          <stop offset="0.82" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </linearGradient>
        <pattern id={id("hex")} width="24" height="42" patternUnits="userSpaceOnUse">
          <path
            d="M12 0 L24 7 L24 21 L12 28 L0 21 L0 7 Z M12 28 L24 35 L24 49 L12 56 L0 49 L0 35 Z"
            stroke="#fff"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        </pattern>
        <filter id={id("shadow")} x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>

      <g filter={`url(#${id("shadow")})`}>
        {!soloShort && (<>
        {/* Mangas */}
        {[false, true].map((espejo) => (
          <g key={String(espejo)} transform={espejo ? "translate(400 0) scale(-1 1)" : undefined}>
            <path d={sleeve} fill={colorMangas} {...CONTORNO} />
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
              <rect key={i} x={118 + i * 30} y="30" width="15" height="320" fill={colorMangas} />
            ))}
          {patron === "bandas" && (
            <>
              <rect x="100" y="150" width="200" height="34" fill={colorMangas} />
              <rect x="100" y="188" width="200" height="8" fill={colorVivos} />
            </>
          )}
          {patron === "hex" && <rect x="100" y="30" width="200" height="320" fill={`url(#${id("hex")})`} />}
          <rect x="100" y="30" width="200" height="320" fill={`url(#${id("fold")})`} />
          <rect x="100" y="30" width="200" height="320" fill={`url(#${id("light")})`} />
          <rect x="100" y="30" width="200" height="320" fill={`url(#${id("side")})`} />
          <rect x="100" y="318" width="200" height="22" fill={colorVivos} opacity="0.9" />
        </g>

        {/* Cuello */}
        {frente && cuello === "v" && (
          <>
            <path d="M166 36 L200 90 L234 36 Z" fill="#000" fillOpacity="0.55" />
            <path d="M155 34 L200 100 L245 34 L234 32 L200 82 L166 32 Z" fill={colorVivos} />
          </>
        )}
        {frente && cuello === "polo" && (
          <>
            <path d="M166 38 C182 62 218 62 234 38 Z" fill="#000" fillOpacity="0.55" />
            <path d="M158 32 L198 44 L193 74 L150 52 Z" fill={colorVivos} />
            <path d="M242 32 L202 44 L207 74 L250 52 Z" fill={colorVivos} />
            <path d="M158 32 L198 44 L193 74 L150 52 Z M242 32 L202 44 L207 74 L250 52 Z" fill={`url(#${id("fold")})`} />
            <rect x="195" y="44" width="10" height="58" fill={colorCuerpo} stroke={colorVivos} strokeWidth="2" />
            <circle cx="200" cy="64" r="2.2" fill={colorVivos} />
            <circle cx="200" cy="82" r="2.2" fill={colorVivos} />
          </>
        )}
        {frente && cuello === "redondo" && (
          <>
            <path d="M165 38 C180 74 220 74 235 38 Z" fill="#000" fillOpacity="0.55" />
            <path d="M158 36 C176 82 224 82 242 36 L233 33 C219 66 181 66 167 33 Z" fill={colorVivos} />
          </>
        )}
        {!frente && (
          <>
            <path d="M166 38 C182 54 218 54 234 38 Z" fill="#000" fillOpacity="0.5" />
            <path d="M160 36 C180 62 220 62 240 36 L233 33 C217 50 183 50 167 33 Z" fill={colorVivos} />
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
              <path
                d="M141 104 h28 v18 c0 10 -8 17 -14 20 c-6 -3 -14 -10 -14 -20 z"
                fill={colorVivos}
                stroke={tinta}
                strokeOpacity="0.5"
                strokeWidth="1.5"
              />
              {num && (
                <text x="244" y="124" fontSize="22" fontWeight="800" letterSpacing="1">
                  {num}
                </text>
              )}
            </>
          ) : (
            <>
              {nom && (
                <text x="200" y="112" fontSize="19" fontWeight="800" letterSpacing="4">
                  {nom}
                </text>
              )}
              {num && (
                <text x="200" y="228" fontSize="112" fontWeight="900" letterSpacing="-3">
                  {num}
                </text>
              )}
            </>
          )}
        </g>

        </>)}

        {/* Short */}
        {conShort && (
          <g>
            <path
              d="M130 356 H270 L288 482 L212 488 L200 428 L188 488 L112 482 Z"
              fill={colorShort}
              {...CONTORNO}
            />
            <path
              d="M130 356 H270 L288 482 L212 488 L200 428 L188 488 L112 482 Z"
              fill={`url(#${id("fold")})`}
            />
            <path d="M200 428 L188 488 L112 482 L130 356 L136 356 L122 482 L186 486 Z" fill="#000" fillOpacity="0.2" />
            <path d="M128 356 H272 V374 H128 Z" fill={colorVivos} />
            <path d="M128 356 H272 V374 H128 Z" fill={`url(#${id("fold")})`} />
            <path d="M130 374 L112 482 L122 483 L139 374 Z" fill={colorVivos} opacity="0.9" />
            <path d="M270 374 L288 482 L278 483 L261 374 Z" fill={colorVivos} opacity="0.9" />
            {frente && (
              <path
                d="M192 374 q-4 14 -2 22 M208 374 q4 14 2 22"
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
