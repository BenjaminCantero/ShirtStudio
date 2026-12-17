import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { ENV, type Env } from "../src/config/env";
import { PrismaService } from "../src/prisma/prisma.service";
import { validDesign } from "../src/testing/designs.fixtures";

const BASE = "/api/v1/designs";
const USER = "00000000-0000-4000-8000-0000000e2e02";
Object.assign(process.env, {
  S3_ENDPOINT: "http://localhost:9000",
  S3_REGION: "us-east-1",
  S3_BUCKET: "test",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
});

async function build(extra: Record<string, string>): Promise<INestApplication> {
  Object.assign(process.env, {
    DEV_USER_ID: USER,
    DEV_USER_EMAIL: "e2e-sec@e2e.local",
    RATE_LIMIT_MAX: "1000",
    DEV_FIXED_USER: "1",
    CORS_ORIGIN: "http://web.test",
    API_BODY_LIMIT: "64kb",
    ...extra,
  });
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ bodyParser: false });
  configureApp(app, app.get<Env>(ENV));
  await app.init();
  return app;
}

describe("Seguridad de la API (e2e)", () => {
  let app: INestApplication;
  const http = () => app.getHttpServer() as Server;

  afterEach(async () => {
    await app.get(PrismaService).design.deleteMany({ where: { userId: USER } });
    await app.close();
  });

  async function seedUser() {
    await app.get(PrismaService).user.upsert({
      where: { id: USER },
      create: { id: USER, email: "e2e-sec@e2e.local", nombre: "Sec" },
      update: {},
    });
  }

  it("sin DEV_FIXED_USER=1 todos los endpoints responden 401", async () => {
    app = await build({ DEV_FIXED_USER: "" });
    const id = randomUUID();
    await request(http()).get(BASE).expect(401);
    await request(http()).get(`${BASE}/${id}`).expect(401);
    await request(http()).post(BASE).send({ nombre: "x", datos: validDesign() }).expect(401);
    await request(http()).patch(`${BASE}/${id}`).send({ nombre: "x" }).expect(401);
    await request(http()).delete(`${BASE}/${id}`).expect(401);
  });

  it("con DEV_FIXED_USER=1 funciona", async () => {
    app = await build({});
    await seedUser();
    await request(http()).get(BASE).expect(200);
  });

  it("aplica rate limiting (429 al superar el máximo)", async () => {
    app = await build({ RATE_LIMIT_MAX: "3", RATE_LIMIT_TTL_MS: "60000" });
    await seedUser();
    for (let i = 0; i < 3; i++) await request(http()).get(BASE).expect(200);
    await request(http()).get(BASE).expect(429);
  });

  it("envía cabeceras de helmet y restringe CORS al origen configurado", async () => {
    app = await build({});
    await seedUser();
    const ok = await request(http()).get(BASE).set("Origin", "http://web.test").expect(200);
    expect(ok.headers["x-content-type-options"]).toBe("nosniff");
    expect(ok.headers["x-powered-by"]).toBeUndefined();
    expect(ok.headers["access-control-allow-origin"]).toBe("http://web.test");
    const bad = await request(http()).get(BASE).set("Origin", "http://evil.test").expect(200);
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("los errores no incluyen stack traces ni detalles internos", async () => {
    app = await build({});
    await seedUser();
    const big = await request(http())
      .post(BASE)
      .send({
        nombre: "x",
        datos: validDesign(),
        miniatura: `data:image/png;base64,${"A".repeat(70_000)}`,
      })
      .expect(413);
    const broken = await request(http())
      .post(BASE)
      .set("Content-Type", "application/json")
      .send("{roto")
      .expect(400);
    for (const res of [big, broken]) {
      expect(res.text).not.toMatch(/\n\s+at |node_modules|SyntaxError|stack/);
      expect(res.headers["content-type"]).toMatch(/json/);
    }
    const bad = await request(http()).post(BASE).send({ nombre: "x", datos: {} }).expect(422);
    expect(bad.text).not.toMatch(/\n\s+at |prisma/i);
  });

  it("dos guardados simultáneos con el mismo id no crean duplicados", async () => {
    app = await build({});
    await seedUser();
    const id = randomUUID();
    const send = () =>
      request(http()).post(BASE).send({ id, nombre: "Carrera", datos: validDesign() });
    const results = await Promise.all([send(), send(), send()]);
    const codes = results.map((r) => r.status).sort();
    expect(codes).toEqual([201, 409, 409]);
    const rows = await app.get(PrismaService).design.count({ where: { userId: USER } });
    expect(rows).toBe(1);
  });

  it("la paginación está acotada", async () => {
    app = await build({});
    await seedUser();
    await request(http()).get(`${BASE}?limit=51`).expect(400);
    await request(http()).get(`${BASE}?page=10001`).expect(400);
    await request(http()).get(`${BASE}?page=-1`).expect(400);
  });
});
