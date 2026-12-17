export interface Env {
  databaseUrl: string;
  s3: {
    endpoint: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
    forcePathStyle: boolean;
  };
  apiPort: number;
  corsOrigins: string[];
  /** Tamaño máximo del cuerpo JSON (formato de body-parser, p. ej. "1mb"). */
  bodyLimit: string;
  /** Opt-in explícito (DEV_FIXED_USER=1) al usuario fijo de pruebas. Prohibido en producción. */
  devFixedUser: boolean;
  /** Límite de peticiones por IP: `rateLimit.max` cada `rateLimit.ttlMs`. */
  rateLimit: { ttlMs: number; max: number };
  /** Usuario fijo de pruebas hasta que exista autenticación real. */
  devUser: { id: string; email: string; nombre: string };
}

export const DEFAULT_DEV_USER = {
  id: "00000000-0000-4000-8000-00000000d3a1",
  email: "dev@shirtstudio.local",
  nombre: "Usuario de prueba",
} as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ENV = Symbol("ENV");

const REQUIRED = [
  "DATABASE_URL",
  "S3_ENDPOINT",
  "S3_REGION",
  "S3_BUCKET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;

/** Valida y tipa las variables de entorno. Lanza si falta alguna requerida o es inválida. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const missing = REQUIRED.filter((k) => !source[k]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno requeridas: ${missing.join(", ")}. Crea el fichero con: cp .env.example .env`,
    );
  }
  const get = (k: (typeof REQUIRED)[number]): string => source[k]!.trim();

  const apiPort = Number(source.API_PORT ?? 3001);
  if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
    throw new Error(`API_PORT inválido: ${source.API_PORT}`);
  }

  const devUserId = (source.DEV_USER_ID ?? DEFAULT_DEV_USER.id).trim();
  if (!UUID.test(devUserId))
    throw new Error(`DEV_USER_ID inválido (se espera un UUID): ${devUserId}`);
  const bodyLimit = (source.API_BODY_LIMIT ?? "1mb").trim();
  if (!/^\d+(\.\d+)?(b|kb|mb)$/i.test(bodyLimit))
    throw new Error(`API_BODY_LIMIT inválido (ej. 1mb): ${bodyLimit}`);

  const devFixedUser = source.DEV_FIXED_USER?.trim() === "1";
  if (devFixedUser && source.NODE_ENV?.trim() === "production")
    throw new Error(
      "DEV_FIXED_USER=1 está prohibido con NODE_ENV=production: el usuario fijo no tiene autenticación.",
    );
  const positiveInt = (key: string, fallback: number): number => {
    const raw = source[key]?.trim();
    if (!raw) return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1) throw new Error(`${key} inválido (entero >= 1): ${raw}`);
    return n;
  };
  const corsOrigins = (source.CORS_ORIGIN ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (corsOrigins.includes("*"))
    throw new Error("CORS_ORIGIN no admite '*': indica el origen exacto de la web.");

  return {
    bodyLimit,
    devFixedUser,
    rateLimit: {
      ttlMs: positiveInt("RATE_LIMIT_TTL_MS", 60_000),
      max: positiveInt("RATE_LIMIT_MAX", 120),
    },
    devUser: {
      id: devUserId.toLowerCase(),
      email: (source.DEV_USER_EMAIL ?? DEFAULT_DEV_USER.email).trim(),
      nombre: (source.DEV_USER_NAME ?? DEFAULT_DEV_USER.nombre).trim(),
    },
    databaseUrl: get("DATABASE_URL"),
    s3: {
      endpoint: get("S3_ENDPOINT"),
      region: get("S3_REGION"),
      bucket: get("S3_BUCKET"),
      accessKeyId: get("S3_ACCESS_KEY_ID"),
      secretAccessKey: get("S3_SECRET_ACCESS_KEY"),
      forcePathStyle: (source.S3_FORCE_PATH_STYLE ?? "true").toLowerCase() !== "false",
    },
    apiPort,
    corsOrigins,
  };
}
