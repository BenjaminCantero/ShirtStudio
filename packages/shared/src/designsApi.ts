/** Contrato HTTP de /api/v1/designs, compartido por la API y el cliente web. */
export interface DesignDto {
  id: string;
  nombre: string;
  schemaVersion: number;
  /** KitDesign v2 ya migrado y validado. */
  datos: unknown;
  /** Data URL PNG/JPEG/WebP opcional. */
  miniatura: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DesignPage {
  items: DesignDto[];
  page: number;
  limit: number;
  total: number;
}

export interface CreateDesignBody {
  /** UUID generado por el cliente: reintentos y dobles envíos no duplican (409 si ya existe). */
  id?: string;
  nombre: string;
  datos: unknown;
  miniatura?: string | null;
}

export type UpdateDesignBody = Partial<CreateDesignBody>;
