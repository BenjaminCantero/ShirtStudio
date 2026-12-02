import type { KitCuello, KitManga, KitPatron, KitPreviewProps } from "@/components/kit/KitPreview";

/**
 * Plantillas base de fútbol (fuente única para landing, /catalogo y /editor).
 * TODO (API): reemplazar por datos del backend cuando exista el endpoint de plantillas.
 */
export type TipoPlantilla = "conjunto" | "camiseta" | "short";
export type Cuello = KitCuello;
export type Manga = KitManga;

export interface KitColores {
  cuerpo: string;
  mangas: string;
  vivos: string;
  short: string;
}

export interface Plantilla {
  slug: string;
  nombre: string;
  descripcion: string;
  tipo: TipoPlantilla;
  cuello: Cuello;
  manga: Manga;
  /** Zonas editables en el editor (texto corto para specs). */
  zonas: string[];
  /** Apariencia inicial con la que se dibuja KitPreview y arranca el editor. */
  preset: {
    colores: KitColores;
    patron: KitPatron;
    numero: string;
    nombre: string;
  };
}

export const PLANTILLAS: Plantilla[] = [
  {
    slug: "conjunto-clasico",
    nombre: "Conjunto clásico",
    descripcion: "Camiseta cuello redondo y short a juego. El punto de partida más usado.",
    tipo: "conjunto",
    cuello: "redondo",
    manga: "corta",
    zonas: ["Cuerpo", "Mangas", "Cuello y vivos", "Short", "Dorsal", "Escudo", "Sponsor"],
    preset: {
      colores: { cuerpo: "#a78bfa", mangas: "#a78bfa", vivos: "#34d399", short: "#09090b" },
      patron: "solido",
      numero: "10",
      nombre: "CAPITÁN",
    },
  },
  {
    slug: "conjunto-franjas",
    nombre: "Conjunto a franjas",
    descripcion: "Franjas verticales en el cuerpo, estilo tradicional de club.",
    tipo: "conjunto",
    cuello: "redondo",
    manga: "corta",
    zonas: ["Cuerpo", "Franjas", "Mangas", "Short", "Dorsal", "Escudo", "Sponsor"],
    preset: {
      colores: { cuerpo: "#fafafa", mangas: "#09090b", vivos: "#09090b", short: "#09090b" },
      patron: "franjas",
      numero: "9",
      nombre: "GOLEADOR",
    },
  },
  {
    slug: "conjunto-bandas",
    nombre: "Conjunto con banda",
    descripcion: "Banda horizontal en el pecho y short liso. Cuello en V.",
    tipo: "conjunto",
    cuello: "v",
    manga: "corta",
    zonas: ["Cuerpo", "Banda", "Cuello y vivos", "Short", "Dorsal", "Escudo"],
    preset: {
      colores: { cuerpo: "#09090b", mangas: "#ef4444", vivos: "#fafafa", short: "#09090b" },
      patron: "bandas",
      numero: "7",
      nombre: "EXTREMO",
    },
  },
  {
    slug: "camiseta-polo-retro",
    nombre: "Camiseta cuello polo",
    descripcion: "Camiseta con cuello polo, inspirada en las equipaciones clásicas.",
    tipo: "camiseta",
    cuello: "polo",
    manga: "corta",
    zonas: ["Cuerpo", "Mangas", "Cuello", "Dorsal", "Escudo"],
    preset: {
      colores: { cuerpo: "#047857", mangas: "#047857", vivos: "#fafafa", short: "#fafafa" },
      patron: "solido",
      numero: "5",
      nombre: "LIBERO",
    },
  },
  {
    slug: "camiseta-manga-larga",
    nombre: "Camiseta manga larga",
    descripcion: "Para arquero o invierno. Patrón técnico hexagonal opcional.",
    tipo: "camiseta",
    cuello: "redondo",
    manga: "larga",
    zonas: ["Cuerpo", "Mangas", "Patrón", "Dorsal", "Escudo"],
    preset: {
      colores: { cuerpo: "#facc15", mangas: "#09090b", vivos: "#09090b", short: "#09090b" },
      patron: "hex",
      numero: "1",
      nombre: "ARQUERO",
    },
  },
  {
    slug: "camiseta-esports",
    nombre: "Camiseta esports",
    descripcion: "Jersey gamer con paneles laterales y líneas neón angulares.",
    tipo: "camiseta",
    cuello: "v",
    manga: "corta",
    zonas: ["Cuerpo", "Paneles", "Líneas neón", "Dorsal", "Escudo", "Sponsor"],
    preset: {
      colores: { cuerpo: "#111114", mangas: "#2e1065", vivos: "#a78bfa", short: "#09090b" },
      patron: "esports",
      numero: "7",
      nombre: "KITSU",
    },
  },
  {
    slug: "short-clasico",
    nombre: "Short clásico",
    descripcion: "Short de fútbol con vivo lateral y número opcional.",
    tipo: "short",
    cuello: "redondo",
    manga: "corta",
    zonas: ["Short", "Vivo lateral", "Número"],
    preset: {
      colores: { cuerpo: "#09090b", mangas: "#09090b", vivos: "#a78bfa", short: "#18181b" },
      patron: "solido",
      numero: "10",
      nombre: "",
    },
  },
];

export function plantillaPorSlug(slug: string | null | undefined): Plantilla | undefined {
  return slug ? PLANTILLAS.find((p) => p.slug === slug) : undefined;
}

export const TIPO_LABEL: Record<TipoPlantilla, string> = {
  conjunto: "Conjunto",
  camiseta: "Camiseta",
  short: "Short",
};
export const CUELLO_LABEL: Record<Cuello, string> = {
  redondo: "Cuello redondo",
  v: "Cuello en V",
  polo: "Cuello polo",
};
export const MANGA_LABEL: Record<Manga, string> = {
  corta: "Manga corta",
  larga: "Manga larga",
};

/** Props de KitPreview que dibujan una plantilla tal como parte en el editor. */
export function kitPropsDePlantilla(p: Plantilla): KitPreviewProps {
  const { colores, patron, numero, nombre } = p.preset;
  return {
    colorCuerpo: colores.cuerpo,
    colorMangas: colores.mangas,
    colorVivos: colores.vivos,
    colorShort: colores.short,
    patron,
    numero,
    nombre,
    manga: p.manga,
    cuello: p.cuello,
    mostrarShort: p.tipo === "conjunto",
    soloShort: p.tipo === "short",
  };
}
