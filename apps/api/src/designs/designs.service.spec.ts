import { NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { SEED_TEMPLATES, type KitDesign } from "@shirtstudio/shared";
import type { PrismaService } from "../prisma/prisma.service";
import { validDesign } from "../testing/designs.fixtures";
import { DesignsService } from "./designs.service";

const USER = "00000000-0000-4000-8000-00000000d3a1";
const OTHER = "00000000-0000-4000-8000-00000000d3a2";
const ID = "10000000-0000-4000-8000-000000000001";

function row(datos: unknown, extra: Record<string, unknown> = {}) {
  return {
    id: ID,
    userId: USER,
    nombre: "Titular",
    schemaVersion: 2,
    datos,
    miniatura: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-02T00:00:00Z"),
    ...extra,
  };
}

function setup() {
  const design = {
    count: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
  };
  const prisma = {
    design,
    $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
  } as unknown as PrismaService;
  return { design, service: new DesignsService(prisma) };
}

describe("DesignsService", () => {
  it("crea guardando v2 normalizado y asociado al usuario", async () => {
    const { design, service } = setup();
    const datos = validDesign();
    design.create.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve(row(data.datos, data)),
    );
    const out = await service.create(USER, { nombre: "Titular", datos });
    expect(design.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: USER, schemaVersion: 2, miniatura: null }) as unknown,
    });
    expect(out.datos).toEqual(datos);
    expect(out.schemaVersion).toBe(2);
  });

  it("rechaza con 422 una plantilla desconocida", async () => {
    const { service } = setup();
    const datos = { ...validDesign(), template_id: "71000000-0000-4000-8000-0000000000ff" };
    await expect(service.create(USER, { nombre: "x", datos })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it("rechaza con 422 un diseño que incumple el contrato (dorsal con letras)", async () => {
    const { service } = setup();
    const datos = validDesign() as unknown as { layers: Record<string, unknown>[] };
    const bad = {
      ...datos,
      layers: datos.layers.map((l) => (l.type === "dorsal" ? { ...l, content: "AB" } : l)),
    };
    await expect(service.create(USER, { nombre: "x", datos: bad })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it("rechaza con 422 claves desconocidas (strict)", async () => {
    const { service } = setup();
    await expect(
      service.create(USER, { nombre: "x", datos: { ...validDesign(), extra: 1 } }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it("aplica la migración v1→v2 al leer", async () => {
    const { design, service } = setup();
    const camiseta = SEED_TEMPLATES[3]!.template; // sin short
    const piece = camiseta.pieces[0]!;
    const v1 = {
      schema_version: 1,
      template_id: camiseta.id,
      template_version: camiseta.version,
      layers: [
        {
          id: "73000000-0000-4000-8000-000000000001",
          schema_version: 1,
          type: "text",
          visible: true,
          layer_index: 1,
          zone: "back",
          x: 0.5,
          y: 0.3,
          scale: 0.5,
          rotation_deg: 0,
          content: "NOMBRE",
          font: "anton",
          font_size: 0.08,
          color: "#ffffff",
        },
      ],
    };
    design.findFirst.mockResolvedValue(row(v1, { schemaVersion: 1 }));
    const out = await service.get(USER, ID);
    expect(out.schemaVersion).toBe(2);
    const datos = out.datos as KitDesign;
    expect(datos.schema_version).toBe(2);
    expect(datos.layers.map((l) => l.piece_id)).toEqual([piece.id, piece.id]);
    expect(datos.layers[1]).toMatchObject({ type: "text", font_id: "anton", color: "#FFFFFF" });
  });

  it("solo busca diseños del dueño y devuelve 404 si no existen", async () => {
    const { design, service } = setup();
    design.findFirst.mockResolvedValue(null);
    await expect(service.get(OTHER, ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(design.findFirst).toHaveBeenCalledWith({ where: { id: ID, userId: OTHER } });
  });

  it("actualiza con updateMany filtrado por dueño", async () => {
    const { design, service } = setup();
    design.findFirst.mockResolvedValue(row(validDesign()));
    design.updateMany.mockResolvedValue({ count: 1 });
    await service.update(USER, ID, { nombre: "Nuevo" });
    expect(design.updateMany).toHaveBeenCalledWith({
      where: { id: ID, userId: USER },
      data: { nombre: "Nuevo" },
    });
  });

  it("no actualiza si la fila desaparece (count 0)", async () => {
    const { design, service } = setup();
    design.findFirst.mockResolvedValue(row(validDesign()));
    design.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.update(USER, ID, { nombre: "Nuevo" })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("borra solo del dueño y da 404 si no hay coincidencias", async () => {
    const { design, service } = setup();
    design.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove(OTHER, ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(design.deleteMany).toHaveBeenCalledWith({ where: { id: ID, userId: OTHER } });
  });

  it("pagina con skip/take y total", async () => {
    const { design, service } = setup();
    design.count.mockResolvedValue(45);
    design.findMany.mockResolvedValue([row(validDesign())]);
    const page = await service.list(USER, 3, 20);
    expect(design.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER }, skip: 40, take: 20 }),
    );
    expect(page).toMatchObject({ page: 3, limit: 20, total: 45 });
    expect(page.items).toHaveLength(1);
  });
});
