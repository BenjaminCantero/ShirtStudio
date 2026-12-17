import { describe, expect, it, vi } from "vitest";
import { ApiError, createDesignsClient } from "./designs";

const dto = {
  id: "10000000-0000-4000-8000-000000000001",
  nombre: "Titular",
  schemaVersion: 2,
  datos: {},
  miniatura: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function setup(res: Response | Error) {
  const fetch = vi.fn((_url: string, _init?: RequestInit) =>
    res instanceof Error ? Promise.reject(res) : Promise.resolve(res),
  );
  return { fetch, client: createDesignsClient({ baseUrl: "http://api.test/", fetch }) };
}

describe("cliente de diseños", () => {
  it("lista con paginación en la URL correcta", async () => {
    const { client, fetch } = setup(json({ items: [dto], page: 2, limit: 12, total: 13 }));
    const page = await client.list(2, 12);
    expect(page.total).toBe(13);
    expect(fetch.mock.calls[0]?.[0]).toBe("http://api.test/api/v1/designs?page=2&limit=12");
    expect(fetch.mock.calls[0]?.[1]?.method).toBe("GET");
  });

  it("crea enviando JSON", async () => {
    const { client, fetch } = setup(json(dto, 201));
    const out = await client.create({ nombre: "Titular", datos: { a: 1 } });
    expect(out.id).toBe(dto.id);
    const init = fetch.mock.calls[0]?.[1];
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual({ nombre: "Titular", datos: { a: 1 } });
    expect((init?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("actualiza con PATCH y borra con DELETE (204)", async () => {
    const a = setup(json(dto));
    await a.client.update(dto.id, { nombre: "Nuevo" });
    expect(a.fetch.mock.calls[0]?.[0]).toBe(`http://api.test/api/v1/designs/${dto.id}`);
    expect(a.fetch.mock.calls[0]?.[1]?.method).toBe("PATCH");
    const b = setup(new Response(null, { status: 204 }));
    await expect(b.client.remove(dto.id)).resolves.toBeUndefined();
    expect(b.fetch.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });

  it("traduce errores HTTP a ApiError con mensaje en español", async () => {
    const err = await setup(json({ message: "x" }, 404))
      .client.get(dto.id)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, message: "No se encontró el diseño." });
    const e422 = await setup(json({ message: "Diseño inválido: dorsal" }, 422))
      .client.create({ nombre: "x", datos: {} })
      .catch((e: unknown) => e);
    expect((e422 as ApiError).message).toBe("Diseño inválido: dorsal");
    const e500 = await setup(new Response("boom", { status: 500 }))
      .client.list()
      .catch((e: unknown) => e);
    expect((e500 as ApiError).status).toBe(500);
  });

  it("marca los fallos de red como sin conexión", async () => {
    const err = await setup(new TypeError("fetch failed"))
      .client.list()
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).sinConexion).toBe(true);
  });
});
