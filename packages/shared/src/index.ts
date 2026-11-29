export const APP_NAME = "ShirtStudio" as const;

export type ServiceStatus = "ok" | "error";

/** Contrato de respuesta de GET /health (api). */
export interface HealthResponse {
  status: ServiceStatus;
  service: string;
  timestamp: string;
}
