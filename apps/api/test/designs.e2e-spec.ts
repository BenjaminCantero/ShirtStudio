/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call -- los cuerpos de supertest son any */
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { ENV, loadEnv, type Env } from "../src/config/env";
import { PrismaService } from "../src/prisma/prisma.service";
import { validDesign } from "../src/testing/designs.fixtures";

// El e2e solo toca la API de diseños: S3 no se usa, basta con valores de relleno.
const S3_DUMMY = {
  S3_ENDPOINT: "http://localhost:9000",
  S3_REGION: "us-east-1",
  S3_BUCKET: "test",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
};
for (const [k, v] of Object.entries(S3_DUMMY)) process.env[k] ??= v;
process.env.API_BODY_LIMIT = "64kb";
process.env.DEV_FIXED_USER = "1";
process.env.RATE_LIMIT_MAX = "1000";
// Usuario propio del e2e: nunca toca los diseños del usuario de desarrollo.
process.env.DEV_USER_ID = "00000000-0000-4000-8000-0000000e2e01";
process.env.DEV_USER_EMAIL = "e2e-dev@e2e.local";

const BASE = "/api/v1/designs";
const OTHER_USER = randomUUID();

describe("API /api/v1/designs (e2e, Postgres real)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let env: Env;
  const http = () => app.getHttpServer() as Server;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) throw new Error("e2e requiere DATABASE_URL (Postgres de test)");
    env = loadEnv();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ bodyParser: false });
    configureApp(app, app.get<Env>(ENV));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.upsert({
      where: { id: env.devUser.id },
      create: { id: env.devUser.id, email: env.devUser.email, nombre: env.devUser.nombre },
      update: {},
    });
    await prisma.user.upsert({
      where: { id: OTHER_USER },
      create: { id: OTHER_USER, email: `${OTHER_USER}@e2e.local`, nombre: "Otro" },
      update: {},
    });
    await prisma.design.deleteMany({ where: { userId: { in: [env.devUser.id, OTHER_USER] } } });
  });

  afterAll(async () => {
    await prisma.design.deleteMany({ where: { userId: { in: [env.devUser.id, OTHER_USER] } } });
    await prisma.user.delete({ where: { id: OTHER_USER } });
    await app.close();
  });

  it("crea, obtiene, actualiza y borra un diseño (ciclo completo)", async () => {
    const datos = validDesign();
    const created = await request(http()).post(BASE).send({ nombre: "Titular", datos }).expect(201);
    const id = created.body.id as string;
    expect(created.body).toMatchObject({ nombre: "Titular", schemaVersion: 2, miniatura: null });
    expect(created.body).not.toHaveProperty("userId");

    const got = await request(http()).get(`${BASE}/${id}`).expect(200);
    expect(got.body.datos).toEqual(JSON.parse(JSON.stringify(datos)));

    const patched = await request(http())
      .patch(`${BASE}/${id}`)
      .send({ nombre: "Renombrado" })
      .expect(200);
    expect(patched.body.nombre).toBe("Renombrado");
    expect(patched.body.datos).toEqual(got.body.datos);

    const nuevo = validDesign({ numero: "07", nombre: "ÁLVAREZ" });
    const putDatos = await request(http())
      .patch(`${BASE}/${id}`)
      .send({ datos: nuevo })
      .expect(200);
    expect(JSON.stringify(putDatos.body.datos)).toContain('"content":"07"');

    await request(http()).delete(`${BASE}/${id}`).expect(204);
    await request(http()).get(`${BASE}/${id}`).expect(404);
    await request(http()).delete(`${BASE}/${id}`).expect(404);
  });

  it("conserva KitDesign completo y contorno sin dorsal en POST, GET y PATCH", async () => {
    const datos = {
      ...validDesign({ numero: "", nombre: "ÁLVAREZ" }),
      typography: {
        font_id: "anton",
        outline_color: "#FACC15",
        outline_width: 0.012,
      },
    };
    const created = await request(http())
      .post(BASE)
      .send({ nombre: "Sin dorsal", datos })
      .expect(201);
    const id = created.body.id as string;
    const got = await request(http()).get(`${BASE}/${id}`).expect(200);
    expect(got.body.datos).toEqual(datos);
    expect(got.body.datos.layers.some((l: { type: string }) => l.type === "dorsal")).toBe(false);
    const empty = { ...datos, layers: datos.layers.filter((l) => l.type !== "nombre") };
    await request(http()).patch(`${BASE}/${id}`).send({ datos: empty }).expect(200);
    const reloaded = await request(http()).get(`${BASE}/${id}`).expect(200);
    expect(reloaded.body.datos).toEqual(empty);
    await request(http())
      .patch(`${BASE}/${id}`)
      .send({
        datos: {
          ...empty,
          typography: {
            ...empty.typography,
            font_id: "fuente-no-permitida",
          },
        },
      })
      .expect(422);
    const unchanged = await request(http()).get(`${BASE}/${id}`).expect(200);
    expect(unchanged.body.datos).toEqual(empty);
  });

  it("lista paginado y ordenado por última modificación", async () => {
    await prisma.design.deleteMany({ where: { userId: env.devUser.id } });
    for (const n of ["A", "B", "C"])
      await request(http()).post(BASE).send({ nombre: n, datos: validDesign() }).expect(201);
    const p1 = await request(http()).get(`${BASE}?page=1&limit=2`).expect(200);
    expect(p1.body).toMatchObject({ page: 1, limit: 2, total: 3 });
    expect(p1.body.items.map((d: { nombre: string }) => d.nombre)).toEqual(["C", "B"]);
    const p2 = await request(http()).get(`${BASE}?page=2&limit=2`).expect(200);
    expect(p2.body.items.map((d: { nombre: string }) => d.nombre)).toEqual(["A"]);
    await request(http()).get(`${BASE}?limit=500`).expect(400);
    await request(http()).get(`${BASE}?page=0`).expect(400);
  });

  it("aísla por dueño: un diseño ajeno da 404 en leer, editar y borrar", async () => {
    const foreign = await prisma.design.create({
      data: {
        userId: OTHER_USER,
        nombre: "Ajeno",
        schemaVersion: 2,
        datos: validDesign(),
      },
    });
    await request(http()).get(`${BASE}/${foreign.id}`).expect(404);
    await request(http()).patch(`${BASE}/${foreign.id}`).send({ nombre: "Robado" }).expect(404);
    await request(http()).delete(`${BASE}/${foreign.id}`).expect(404);
    const list = await request(http()).get(BASE).expect(200);
    expect(list.body.items.map((d: { id: string }) => d.id)).not.toContain(foreign.id);
    const still = await prisma.design.findUniqueOrThrow({ where: { id: foreign.id } });
    expect(still.nombre).toBe("Ajeno");
  });

  it("valida la entrada: 400 forma, 422 contrato, 400 id mal formado", async () => {
    await request(http()).post(BASE).send({ datos: validDesign() }).expect(400);
    await request(http())
      .post(BASE)
      .send({ nombre: "x", datos: validDesign(), otro: 1 })
      .expect(400);
    await request(http())
      .post(BASE)
      .send({ nombre: "x", datos: validDesign(), miniatura: "http://evil" })
      .expect(400);
    await request(http()).post(BASE).send({ nombre: "x", datos: {} }).expect(422);
    await request(http())
      .post(BASE)
      .send({ nombre: "x", datos: { ...validDesign(), template_version: 99 } })
      .expect(422);
    await request(http()).get(`${BASE}/no-es-uuid`).expect(400);
    await request(http())
      .post(BASE)
      .set("Content-Type", "application/json")
      .send("{roto")
      .expect(400);
    await request(http()).patch(`${BASE}/${randomUUID()}`).send({}).expect(400);
  });

  it("limita el tamaño del cuerpo (413)", async () => {
    await request(http())
      .post(BASE)
      .send({
        nombre: "x",
        datos: validDesign(),
        miniatura: `data:image/png;base64,${"A".repeat(70_000)}`,
      })
      .expect(413);
  });

  it("acepta una miniatura PNG pequeña y la devuelve", async () => {
    const miniatura =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHjV3dQAAAABJRU5ErkJggg==";
    const res = await request(http())
      .post(BASE)
      .send({ nombre: "Con miniatura", datos: validDesign(), miniatura })
      .expect(201);
    expect(res.body.miniatura).toBe(miniatura);
  });
});
