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
}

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

  return {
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
    corsOrigins: (source.CORS_ORIGIN ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  };
}
