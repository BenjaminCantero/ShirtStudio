import type {
  CreateDesignBody,
  DesignDto,
  DesignPage,
  UpdateDesignBody,
} from "@shirtstudio/shared";

/** Error tipado de la API: `status` 0 = sin conexión / red caída. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
  get sinConexion() {
    return this.status === 0;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface DesignsClientOptions {
  baseUrl?: string;
  fetch?: FetchLike;
}

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(
  /\/+$/,
  "",
);

const MENSAJES: Record<number, string> = {
  400: "La solicitud no es válida.",
  404: "No se encontró el diseño.",
  409: "El diseño ya existe.",
  429: "Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.",
  413: "El diseño es demasiado grande para guardarlo.",
  422: "El diseño no cumple el formato esperado.",
  500: "Error del servidor. Inténtalo de nuevo en unos minutos.",
};

async function mensajeDe(res: Response): Promise<string> {
  const generico = MENSAJES[res.status] ?? `Error ${res.status} del servidor.`;
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === "string" && res.status === 422) return body.message;
  } catch {
    /* cuerpo no JSON */
  }
  return generico;
}

export function createDesignsClient(options: DesignsClientOptions = {}) {
  const base = (options.baseUrl ?? API_BASE_URL).replace(/\/+$/, "");
  const doFetch: FetchLike = options.fetch ?? ((input, init) => fetch(input, init));

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await doFetch(`${base}/api/v1/designs${path}`, {
        ...init,
        headers: {
          Accept: "application/json",
          ...(init?.body ? { "Content-Type": "application/json" } : {}),
        },
        cache: "no-store",
      });
    } catch {
      throw new ApiError("No se pudo conectar con el servidor. Revisa tu conexión.", 0);
    }
    if (!res.ok) throw new ApiError(await mensajeDe(res), res.status);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  return {
    list: (page = 1, limit = 12) =>
      request<DesignPage>(`?page=${page}&limit=${limit}`, { method: "GET" }),
    get: (id: string) => request<DesignDto>(`/${encodeURIComponent(id)}`, { method: "GET" }),
    create: (body: CreateDesignBody) =>
      request<DesignDto>("", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: UpdateDesignBody) =>
      request<DesignDto>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    remove: (id: string) => request<void>(`/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };
}

export type DesignsClient = ReturnType<typeof createDesignsClient>;

/** Cliente por defecto de la app. */
export const designsApi: DesignsClient = createDesignsClient();
