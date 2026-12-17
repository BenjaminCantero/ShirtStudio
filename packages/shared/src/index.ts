export const APP_NAME = "CreateShirt" as const;
export * from "./kit";
export * from "./kitMigration";
export * from "./kitPreset";
export * from "./kitSeedTemplates";
export * from "./designsApi";

export type ServiceStatus = "ok" | "error";

/** Contrato de respuesta de GET /health (api). */
export interface HealthResponse {
  status: ServiceStatus;
  service: string;
  timestamp: string;
  /** Estado de Postgres (SELECT 1). */
  db: ServiceStatus;
  /** Estado del almacenamiento S3 (HeadBucket). */
  s3: ServiceStatus;
}
