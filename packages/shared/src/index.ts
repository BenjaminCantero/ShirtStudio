export const APP_NAME = "ShirtStudio" as const;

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
